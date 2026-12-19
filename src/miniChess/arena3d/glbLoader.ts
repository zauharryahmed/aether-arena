import { useEffect, useState } from 'react';
import * as THREE from 'three';
import type { HeroId, SpecialUnitId } from '../types';
import type { UnitModelOverrideMap } from './UnitMesh3D';

export type UnitModelSlotKey = HeroId | SpecialUnitId;

export interface GlbSlotConfig {
  file: string;
  targetHeight: number;
  yawOffset?: number;
  castShadow?: boolean;
}

export const DEFAULT_GLB_BASE_URL = '/models/mini-chess';
const PEDESTAL_TOP_Y = 0.095;

/**
 * Priority slots configured for lightweight .glb overrides.
 * Drop matching files into `public/models/mini-chess/` and list them in
 * `public/models/mini-chess/manifest.json` to activate them automatically.
 */
export const PRIORITY_GLB_MODEL_SLOTS: Partial<Record<UnitModelSlotKey, GlbSlotConfig>> = {
  archer_tower: { file: 'archer_tower.glb', targetHeight: 1.08, yawOffset: 0, castShadow: true },
  creep_boss: { file: 'creep_boss.glb', targetHeight: 1.2, yawOffset: 0, castShadow: true },
  gorilla: { file: 'gorilla.glb', targetHeight: 0.94, yawOffset: 0, castShadow: true },
  phoenix: { file: 'phoenix.glb', targetHeight: 0.98, yawOffset: 0, castShadow: true },
  salamander: { file: 'salamander.glb', targetHeight: 0.86, yawOffset: 0, castShadow: true },
  drake: { file: 'drake.glb', targetHeight: 0.96, yawOffset: 0, castShadow: true },
  wolf: { file: 'wolf.glb', targetHeight: 0.84, yawOffset: 0, castShadow: true },
};

interface GlbManifestPayload {
  version?: number;
  baseUrl?: string;
  models?: Partial<Record<UnitModelSlotKey, string | Partial<GlbSlotConfig>>>;
}

interface CachedGlbEntry {
  prototype: THREE.Group;
  geometries: Set<THREE.BufferGeometry>;
  materials: Set<THREE.Material>;
  textures: Set<THREE.Texture>;
}

const _box = new THREE.Box3();
const _size = new THREE.Vector3();
const _center = new THREE.Vector3();

function collectDisposableResources(root: THREE.Object3D): {
  geometries: Set<THREE.BufferGeometry>;
  materials: Set<THREE.Material>;
  textures: Set<THREE.Texture>;
} {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  root.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) geometries.add(mesh.geometry);
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of mats) {
      if (!mat) continue;
      materials.add(mat);
      const record = mat as unknown as Record<string, unknown>;
      for (const value of Object.values(record)) {
        if (value && (value as THREE.Texture).isTexture) {
          textures.add(value as THREE.Texture);
        }
      }
    }
  });

  return { geometries, materials, textures };
}

/**
 * Normalizes an arbitrary GLTF scene so:
 * - Its height matches `targetHeight` uniformly.
 * - X/Z are centered and bottom (`min.y`) rests flush on `PEDESTAL_TOP_Y`.
 * - Forward faces `+Z` (matching `getUnitFacingYaw('player'|'bot')`).
 * - Single-material meshes enable shadow casting/receiving cleanly and stay
 *   compatible with `Arena3DUnitAnimator` hit-flash/cast-pulse tint swaps.
 */
function normalizeGltfScene(
  source: THREE.Group,
  cfg: GlbSlotConfig
): THREE.Group {
  const wrapper = new THREE.Group();
  wrapper.name = `glb_proto_${cfg.file}`;

  const model = source.clone(true);
  model.updateMatrixWorld(true);
  _box.setFromObject(model);

  if (!_box.isEmpty()) {
    _box.getSize(_size);
    const refHeight = _size.y > 0.001 ? _size.y : Math.max(_size.x, _size.z, 1);
    const scale = cfg.targetHeight / refHeight;
    model.scale.multiplyScalar(scale);
    model.updateMatrixWorld(true);

    _box.setFromObject(model);
    _box.getCenter(_center);
    model.position.x -= _center.x;
    model.position.z -= _center.z;
    model.position.y += PEDESTAL_TOP_Y - _box.min.y;
  } else {
    model.position.y = PEDESTAL_TOP_Y;
  }

  if (cfg.yawOffset) {
    wrapper.rotation.y = cfg.yawOffset;
  }

  const castShadow = cfg.castShadow !== false;
  model.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    const mesh = obj as THREE.Mesh;
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;

    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of mats) {
      if (!mat) continue;
      const std = mat as THREE.MeshStandardMaterial;
      if (std.map) {
        std.map.colorSpace = THREE.SRGBColorSpace;
      }
      if (std.emissiveMap) {
        std.emissiveMap.colorSpace = THREE.SRGBColorSpace;
      }
      // Keep GLTF PBR surfaces readable under dusk twilight lighting
      if (typeof std.envMapIntensity === 'number' && std.envMapIntensity > 1) {
        std.envMapIntensity = 1;
      }
    }
  });

  wrapper.add(model);
  wrapper.userData.isGlbOverride = true;
  return wrapper;
}

class GlbModelCacheManager {
  private refCount = 0;
  private cache = new Map<string, CachedGlbEntry>();
  private missingUrls = new Set<string>();
  private inFlight = new Map<string, Promise<THREE.Group | null>>();
  private manifestCache = new Map<string, GlbManifestPayload | null>();

  acquire(): void {
    this.refCount += 1;
  }

  release(): void {
    this.refCount = Math.max(0, this.refCount - 1);
    if (this.refCount === 0) {
      this.disposeAll();
    }
  }

  async loadManifest(
    manifestUrl: string,
    signal?: AbortSignal
  ): Promise<GlbManifestPayload | null> {
    if (this.manifestCache.has(manifestUrl)) {
      return this.manifestCache.get(manifestUrl) ?? null;
    }
    try {
      const res = await fetch(manifestUrl, { signal, cache: 'no-cache' });
      if (!res.ok) {
        this.manifestCache.set(manifestUrl, null);
        return null;
      }
      const ctype = res.headers.get('content-type') || '';
      if (!ctype.includes('json')) {
        // Vite SPA fallback serves index.html with 200 OK when file is absent
        this.manifestCache.set(manifestUrl, null);
        return null;
      }
      const json = (await res.json()) as GlbManifestPayload;
      this.manifestCache.set(manifestUrl, json);
      return json;
    } catch {
      return null;
    }
  }

  async loadModel(
    url: string,
    cfg: GlbSlotConfig,
    signal?: AbortSignal
  ): Promise<THREE.Group | null> {
    if (this.missingUrls.has(url)) return null;
    const cached = this.cache.get(url);
    if (cached) return cached.prototype;

    const pending = this.inFlight.get(url);
    if (pending) return pending;

    const promise = (async (): Promise<THREE.Group | null> => {
      try {
        // Dynamic import keeps GLTFLoader out of Arena3DStage until a .glb exists
        const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
        if (signal?.aborted) return null;

        const res = await fetch(url, { signal });
        if (!res.ok) {
          this.missingUrls.add(url);
          return null;
        }
        const ctype = res.headers.get('content-type') || '';
        if (ctype.includes('text/html')) {
          this.missingUrls.add(url);
          return null;
        }
        const arrayBuffer = await res.arrayBuffer();
        if (signal?.aborted) return null;

        const loader = new GLTFLoader();
        const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
          loader.parse(arrayBuffer, '', resolve, reject);
        });
        if (signal?.aborted) {
          const trash = collectDisposableResources(gltf.scene);
          trash.textures.forEach((t) => t.dispose());
          trash.materials.forEach((m) => m.dispose());
          trash.geometries.forEach((g) => g.dispose());
          return null;
        }

        const prototype = normalizeGltfScene(gltf.scene, cfg);
        const resources = collectDisposableResources(prototype);

        // If all consumers unmounted while parsing, discard immediately
        if (this.refCount === 0) {
          resources.textures.forEach((t) => t.dispose());
          resources.materials.forEach((m) => m.dispose());
          resources.geometries.forEach((g) => g.dispose());
          return null;
        }

        this.cache.set(url, { prototype, ...resources });
        return prototype;
      } catch {
        this.missingUrls.add(url);
        return null;
      } finally {
        this.inFlight.delete(url);
      }
    })();

    this.inFlight.set(url, promise);
    return promise;
  }

  getClonedFactory(url: string): (() => THREE.Group) | null {
    const entry = this.cache.get(url);
    if (!entry) return null;
    return () => {
      const clone = entry.prototype.clone(true);
      clone.userData.isGlbOverride = true;
      return clone;
    };
  }

  disposeAll(): void {
    this.cache.forEach((entry) => {
      entry.textures.forEach((t) => t.dispose());
      entry.materials.forEach((m) => m.dispose());
      entry.geometries.forEach((g) => g.dispose());
    });
    this.cache.clear();
    this.inFlight.clear();
    this.missingUrls.clear();
    this.manifestCache.clear();
  }
}

export const glbModelCache = new GlbModelCacheManager();

export interface UseMiniChessGlbOverridesOptions {
  enabled?: boolean;
  baseUrl?: string;
  manifestUrl?: string;
  externalOverrides?: UnitModelOverrideMap;
}

export interface UseMiniChessGlbOverridesResult {
  overrides: UnitModelOverrideMap;
  loadedKeys: UnitModelSlotKey[];
}

/**
 * Loads optional lightweight `.glb` models registered in `manifest.json`
 * (or merges explicit `externalOverrides`). Falls back silently to procedural
 * cel-shaded primitives whenever a file is absent or fails to load.
 */
export function useMiniChessGlbOverrides({
  enabled = true,
  baseUrl = DEFAULT_GLB_BASE_URL,
  manifestUrl,
  externalOverrides,
}: UseMiniChessGlbOverridesOptions = {}): UseMiniChessGlbOverridesResult {
  const [loadedMap, setLoadedMap] = useState<UnitModelOverrideMap>({});
  const [loadedKeys, setLoadedKeys] = useState<UnitModelSlotKey[]>([]);

  useEffect(() => {
    if (!enabled || typeof fetch !== 'function') {
      setLoadedMap({});
      setLoadedKeys([]);
      return;
    }

    glbModelCache.acquire();
    const controller = new AbortController();
    let cancelled = false;
    const resolvedManifestUrl = manifestUrl ?? `${baseUrl}/manifest.json`;

    (async () => {
      const manifest = await glbModelCache.loadManifest(
        resolvedManifestUrl,
        controller.signal
      );
      if (cancelled || !manifest?.models) return;

      const root = (manifest.baseUrl || baseUrl).replace(/\/+$/, '');
      const entries = Object.entries(manifest.models) as Array<
        [UnitModelSlotKey, string | Partial<GlbSlotConfig> | undefined]
      >;
      if (entries.length === 0) return;

      const nextMap: UnitModelOverrideMap = {};
      const nextKeys: UnitModelSlotKey[] = [];

      await Promise.all(
        entries.map(async ([key, entry]) => {
          if (!entry || cancelled) return;
          const baseCfg = PRIORITY_GLB_MODEL_SLOTS[key];
          const cfg: GlbSlotConfig =
            typeof entry === 'string'
              ? {
                  file: entry,
                  targetHeight: baseCfg?.targetHeight ?? 0.92,
                  yawOffset: baseCfg?.yawOffset ?? 0,
                  castShadow: baseCfg?.castShadow ?? true,
                }
              : {
                  file: entry.file ?? baseCfg?.file ?? `${key}.glb`,
                  targetHeight: entry.targetHeight ?? baseCfg?.targetHeight ?? 0.92,
                  yawOffset: entry.yawOffset ?? baseCfg?.yawOffset ?? 0,
                  castShadow: entry.castShadow ?? baseCfg?.castShadow ?? true,
                };

          const url = cfg.file.startsWith('http') || cfg.file.startsWith('/')
            ? cfg.file
            : `${root}/${cfg.file}`;

          const proto = await glbModelCache.loadModel(url, cfg, controller.signal);
          if (!proto || cancelled) return;
          const factory = glbModelCache.getClonedFactory(url);
          if (factory) {
            nextMap[key] = factory;
            nextKeys.push(key);
          }
        })
      );

      if (!cancelled && nextKeys.length > 0) {
        setLoadedMap(nextMap);
        setLoadedKeys(nextKeys);
      }
    })();

    return () => {
      cancelled = true;
      controller.abort();
      glbModelCache.release();
    };
  }, [enabled, baseUrl, manifestUrl]);

  if (!externalOverrides) {
    return { overrides: loadedMap, loadedKeys };
  }

  return {
    overrides: { ...loadedMap, ...externalOverrides },
    loadedKeys,
  };
}
