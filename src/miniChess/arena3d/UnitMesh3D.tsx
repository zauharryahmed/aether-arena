import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  getStarVisualScale,
  getUnitFacingYaw,
  gridToWorld,
} from './BoardAdapter';
import { arena3dCache, sharedUnitGeos } from './sharedResources';
import {
  drawHeroSpriteOrFallback,
  drawSpecialUnitSpriteOrFallback,
  getHeroSpriteEntry,
  registerHeroCacheResetListener,
  resolveSpriteHeroId,
  subscribeHeroSprite,
} from '../heroSpriteCache';
import type { HeroId, SpecialUnitId, StarLevel, UnitTeam } from '../types';

interface CachedUnitTextureEntry {
  heroId: HeroId;
  team: UnitTeam;
  star: StarLevel;
  specialKind?: SpecialUnitId;
  isBoss?: boolean;
  canvas: HTMLCanvasElement;
  tex: THREE.CanvasTexture;
  hasRealSprite: boolean;
  disposed: boolean;
}

type UnitTextureRefreshListener = (loadedHeroId: HeroId | null) => void;

const unitSpriteTextureCache = new Map<string, CachedUnitTextureEntry>();
const unitTextureRefreshListeners = new Set<UnitTextureRefreshListener>();
let spriteListenersRegistered = false;

function notifyUnitTextureRefresh(loadedHeroId: HeroId | null): void {
  unitTextureRefreshListeners.forEach((fn) => {
    try {
      fn(loadedHeroId);
    } catch {
      // Ignore listener errors so cache refresh never disrupts rendering
    }
  });
}

export function registerUnitTextureRefreshListener(
  listener: UnitTextureRefreshListener
): () => void {
  ensureSpriteCacheListeners();
  unitTextureRefreshListeners.add(listener);
  return () => {
    unitTextureRefreshListeners.delete(listener);
  };
}

function paintUnitTextureCanvas(entry: CachedUnitTextureEntry): void {
  if (entry.disposed) return;
  const res = entry.canvas.width;
  const ctx = entry.canvas.getContext('2d');
  if (!ctx) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, res, res);
  const scale = res / 128;
  ctx.scale(scale, scale);
  let drewRealSprite = false;
  if (entry.specialKind) {
    drewRealSprite = drawSpecialUnitSpriteOrFallback(ctx, entry.specialKind, {
      team: entry.team,
      star: entry.star,
      facing: entry.team === 'bot' ? 'left' : 'right',
      shadow: false,
    });
  } else {
    drewRealSprite = drawHeroSpriteOrFallback(ctx, entry.heroId, {
      team: entry.team,
      star: entry.star,
      facing: entry.team === 'bot' ? 'left' : 'right',
      shadow: false,
    });
  }
  entry.hasRealSprite = drewRealSprite;
  if (entry.tex.source) {
    entry.tex.source.needsUpdate = true;
  }
  entry.tex.needsUpdate = true;
}

export function clearUnitSpriteTextureCache3D(): void {
  unitSpriteTextureCache.forEach((entry) => {
    entry.disposed = true;
    entry.tex.dispose();
  });
  unitSpriteTextureCache.clear();
  notifyUnitTextureRefresh(null);
}

function ensureSpriteCacheListeners(): void {
  if (spriteListenersRegistered) return;
  spriteListenersRegistered = true;

  subscribeHeroSprite((loadedHeroId) => {
    let repaintedAny = false;
    unitSpriteTextureCache.forEach((entry) => {
      if (entry.disposed) return;
      const targetHeroId = entry.specialKind
        ? resolveSpriteHeroId(entry.specialKind)
        : entry.heroId;
      if (targetHeroId === loadedHeroId) {
        paintUnitTextureCanvas(entry);
        repaintedAny = true;
      }
    });
    if (repaintedAny) {
      notifyUnitTextureRefresh(loadedHeroId);
    }
  });

  registerHeroCacheResetListener(() => {
    clearUnitSpriteTextureCache3D();
  });
}

export function getUnitBillboardTexture(
  heroId: HeroId,
  team: UnitTeam,
  star: StarLevel,
  specialKind?: SpecialUnitId,
  isBoss?: boolean
): THREE.CanvasTexture {
  ensureSpriteCacheListeners();
  const bossFlag = Boolean(isBoss);
  const key = `${specialKind ?? heroId}:${team}:${star}:${bossFlag ? 'boss' : 'std'}`;
  const cached = unitSpriteTextureCache.get(key);
  if (cached && !cached.disposed) {
    const targetHeroId = specialKind ? resolveSpriteHeroId(specialKind) : heroId;
    if (!cached.hasRealSprite && targetHeroId) {
      const spriteEntry = getHeroSpriteEntry(targetHeroId);
      if (spriteEntry.status === 'ready') {
        paintUnitTextureCanvas(cached);
      }
    }
    return cached.tex;
  }

  const res = 256;
  const canvas = document.createElement('canvas');
  canvas.width = res;
  canvas.height = res;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;

  const entry: CachedUnitTextureEntry = {
    heroId,
    team,
    star,
    specialKind,
    isBoss: bossFlag,
    canvas,
    tex,
    hasRealSprite: false,
    disposed: false,
  };
  paintUnitTextureCanvas(entry);
  unitSpriteTextureCache.set(key, entry);
  return tex;
}

function buildVectorBillboardBody(spec: UnitMesh3DSpec): THREE.Group {
  const body = new THREE.Group();
  const tex = getUnitBillboardTexture(
    spec.heroId,
    spec.team,
    spec.star,
    spec.specialKind,
    spec.isBoss
  );
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.04,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.name = 'hero_sprite';
  const baseSize = spec.isBoss
    ? 1.38
    : spec.specialKind === 'archer_tower'
      ? 1.24
      : spec.isSummonedMinion
        ? 0.98
        : 1.18;
  sprite.scale.set(baseSize, baseSize, 1);
  sprite.center.set(0.5, 0.1);
  sprite.position.y = 0.02;
  sprite.renderOrder = 10;
  body.add(sprite);
  return body;
}

export interface UnitMesh3DSpec {
  uid: string;
  heroId: HeroId;
  team: UnitTeam;
  star: StarLevel;
  row: number;
  col: number;
  specialKind?: SpecialUnitId;
  isBoss?: boolean;
  isSummonedMinion?: boolean;
}

/**
 * Extension point for Phase 3 lightweight .glb model overrides.
 * When a model slot provides a factory returning a cloned GLTF scene group,
 * createUnitMesh3D mounts it onto the same grounded team pedestal & star rig.
 */
export type UnitModelOverrideMap = Partial<
  Record<HeroId | SpecialUnitId, () => THREE.Group>
>;

/**
 * Builds a complete bottom-center-grounded cel-shaded 3D unit group
 * (contact shadow + team pedestal + star tier crest + composite body).
 */
export function createUnitMesh3D(
  spec: UnitMesh3DSpec,
  _castShadow = true,
  overrides?: UnitModelOverrideMap
): THREE.Group {
  const root = new THREE.Group();
  root.name = `unit_${spec.uid}`;
  root.userData = {
    uid: spec.uid,
    heroId: spec.heroId,
    team: spec.team,
    star: spec.star,
    specialKind: spec.specialKind,
    isSummonedMinion: Boolean(spec.isSummonedMinion),
    bobSeed: (spec.uid.charCodeAt(spec.uid.length - 1) || 1) * 0.7,
  };

  // Thin translucent oval contact shadow under feet (no chunky pedestal ring)
  const shadow = new THREE.Mesh(
    sharedUnitGeos.contactShadow(),
    arena3dCache.getContactShadowMaterial()
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.set(spec.isBoss ? 1.05 : 0.86, spec.isBoss ? 0.8 : 0.66, 1);
  shadow.position.y = 0.01;
  root.add(shadow);

  // Subtle flat team ring tint flush with tile (ultra-thin, readable, non-pedestal)
  const rim = new THREE.Mesh(
    sharedUnitGeos.pedestalRim(),
    arena3dCache.getBasicMaterial(
      spec.team === 'player' ? '#14b8a6' : '#ef4444',
      0.32,
      true
    )
  );
  rim.rotation.x = Math.PI / 2;
  rim.scale.set(0.92, 0.78, 0.25);
  rim.position.y = 0.013;
  root.add(rim);

  // Swappable model slot (uses override .glb factory if registered; otherwise unified Canvas 2D vector sprite)
  const overrideKey = spec.specialKind ?? spec.heroId;
  const overrideFactory = overrides?.[overrideKey];
  const body = overrideFactory
    ? overrideFactory()
    : buildVectorBillboardBody(spec);

  const starScale = getStarVisualScale(spec.star) * (spec.isSummonedMinion ? 0.78 : 1);
  body.scale.setScalar(starScale);
  body.name = 'unit_body';
  root.add(body);

  const world = gridToWorld(spec.row, spec.col);
  root.position.set(world.x, world.y, world.z);
  root.rotation.y = getUnitFacingYaw(spec.team);

  return root;
}

/**
 * Updates an existing unit mesh's grid position, facing, and star tier sprite texture.
 */
export function updateUnitMesh3D(group: THREE.Group, spec: UnitMesh3DSpec): void {
  const world = gridToWorld(spec.row, spec.col);
  group.position.set(world.x, world.y, world.z);
  group.rotation.y = getUnitFacingYaw(spec.team);
  group.userData.isSummonedMinion = Boolean(spec.isSummonedMinion);

  const body = group.getObjectByName('unit_body');
  if (body) {
    const sprite = body.getObjectByName('hero_sprite') as THREE.Sprite | undefined;
    if (sprite && sprite.material instanceof THREE.SpriteMaterial) {
      const latestTex = getUnitBillboardTexture(
        spec.heroId,
        spec.team,
        spec.star,
        spec.specialKind,
        spec.isBoss
      );
      if (sprite.material.map !== latestTex) {
        sprite.material.map = latestTex;
        sprite.material.needsUpdate = true;
      }
    }
    if (group.userData.star !== spec.star) {
      const starScale = getStarVisualScale(spec.star) * (spec.isSummonedMinion ? 0.78 : 1);
      body.scale.setScalar(starScale);
    }
  }
  group.userData.star = spec.star;
}

export interface UnitMesh3DProps {
  parentGroupRef: React.RefObject<THREE.Group | null>;
  spec: UnitMesh3DSpec;
  castShadow?: boolean;
  overrides?: UnitModelOverrideMap;
}

/**
 * Declarative React wrapper that mounts/syncs a single UnitMesh3D inside a
 * shared Three.js parent group without triggering WebGL renderer rebuilds.
 */
export const UnitMesh3D: React.FC<UnitMesh3DProps> = ({
  parentGroupRef,
  spec,
  castShadow = true,
  overrides,
}) => {
  const meshRef = useRef<THREE.Group | null>(null);

  useEffect(() => {
    const parent = parentGroupRef.current;
    if (!parent) return;
    arena3dCache.acquire();
    const group = createUnitMesh3D(spec, castShadow, overrides);
    meshRef.current = group;
    parent.add(group);
    return () => {
      parent.remove(group);
      meshRef.current = null;
      arena3dCache.release();
    };
  }, [parentGroupRef, spec.uid, spec.heroId, spec.specialKind, spec.isBoss, spec.team, castShadow, overrides]);

  useEffect(() => {
    if (meshRef.current) {
      updateUnitMesh3D(meshRef.current, spec);
    }
  }, [spec.row, spec.col, spec.star, spec.team, spec.isBoss, spec.isSummonedMinion]);

  return null;
};
