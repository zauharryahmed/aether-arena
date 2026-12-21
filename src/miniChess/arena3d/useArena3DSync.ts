import { useMemo } from 'react';
import * as THREE from 'three';
import { BOARD_SIZE, HERO_BY_ID } from '../constants';
import { getHeroFactions, getHeroRoles } from '../engine';
import {
  getStarVisualScale,
  getUnitFacingYaw,
  gridToWorld,
} from './BoardAdapter';
import { arena3dCache } from './sharedResources';
import {
  createUnitMesh3D,
  getUnitBillboardTexture,
  registerUnitTextureRefreshListener,
  updateUnitMesh3D,
  type UnitMesh3DSpec,
  type UnitModelOverrideMap,
} from './UnitMesh3D';
import { resolveSpriteHeroId } from '../heroSpriteCache';
import type {
  BattleUnit,
  FactionId,
  GamePhase,
  OwnedUnit,
  RoleId,
  SpecialUnitId,
  StarLevel,
  SummonedTower,
  UnitTeam,
} from '../types';

export interface Arena3DSyncUnit extends UnitMesh3DSpec {
  hpRatio: number;
  shieldRatio: number;
  manaRatio: number;
  showBars: boolean;
  isHitFlash: boolean;
  mana: number;
  manaMax: number;
  label?: string;
  shortName: string;
  factions: FactionId[];
  roles: RoleId[];
}

export interface Arena3DProjectedUnit {
  uid: string;
  xPct: number;
  yPct: number;
  hpRatio: number;
  shieldRatio: number;
  manaRatio: number;
  showBars: boolean;
  team: UnitTeam;
  star: StarLevel;
  isBoss?: boolean;
  specialKind?: SpecialUnitId;
  isHitFlash: boolean;
  visible: boolean;
}

export interface UseArena3DSyncParams {
  phase: GamePhase;
  boardUnits: OwnedUnit[];
  placedTowers: Array<{ tower: SummonedTower; row: number; col: number }>;
  previewCreepUnits: BattleUnit[];
  previewBotUnits: Array<{ uid: string; heroId: BattleUnit['heroId']; star: StarLevel; row: number; col: number }>;
  placedBotTowers: Array<{ tower: SummonedTower; row: number; col: number }>;
  battleUnits: BattleUnit[];
}

function getUnitIdentity(
  heroId: BattleUnit['heroId'],
  specialKind?: SpecialUnitId,
  customName?: string,
  towerMeta?: { faction?: FactionId; role: RoleId }
): { shortName: string; factions: FactionId[]; roles: RoleId[] } {
  if (specialKind === 'archer_tower') {
    return {
      shortName: 'Tower',
      factions: towerMeta?.faction ? [towerMeta.faction] : [],
      roles: towerMeta ? [towerMeta.role] : [],
    };
  }
  if (specialKind) {
    const fallback =
      specialKind === 'creep_boss'
        ? 'Boss'
        : specialKind === 'creep_boar'
          ? 'Boar'
          : specialKind === 'creep_imp'
            ? 'Imp'
            : specialKind === 'summon_beetle'
              ? 'Beetle'
              : specialKind === 'summon_tadpole'
                ? 'Tadpole'
                : 'Crow';
    return {
      shortName: customName ? customName.split(' ')[0] : fallback,
      factions: [],
      roles: [],
    };
  }
  const def = HERO_BY_ID[heroId];
  return {
    shortName: def ? def.name : heroId,
    factions: def ? getHeroFactions(def) : [],
    roles: def ? getHeroRoles(def) : [],
  };
}

/**
 * Normalizes engine PREP and BATTLE state into lightweight Arena3DSyncUnit records
 * without mutating or duplicating simulation logic in engine.ts.
 */
export function useArena3DSync({
  phase,
  boardUnits,
  placedTowers,
  previewCreepUnits,
  previewBotUnits,
  placedBotTowers,
  battleUnits,
}: UseArena3DSyncParams): Arena3DSyncUnit[] {
  return useMemo(() => {
    if (phase === 'BATTLE' || phase === 'ROUND_RESULT') {
      return battleUnits
        .filter((u) => u.currentHp > 0)
        .map((u) => {
          const identity = getUnitIdentity(u.heroId, u.specialKind, u.customName);
          return {
            uid: u.uid,
            heroId: u.heroId,
            team: u.team,
            star: u.star,
            row: u.row,
            col: u.col,
            specialKind: u.specialKind,
            isBoss: u.isBoss,
            isSummonedMinion: u.isSummonedMinion,
            hpRatio: u.maxHp > 0 ? Math.max(0, Math.min(1, u.currentHp / u.maxHp)) : 0,
            shieldRatio: u.maxHp > 0 ? Math.max(0, Math.min(1, u.shield / u.maxHp)) : 0,
            manaRatio:
              !u.isSummonedMinion &&
              u.specialKind !== 'archer_tower' &&
              !u.specialKind?.startsWith('creep_') &&
              u.manaMax > 0
                ? Math.max(0, Math.min(1, u.mana / u.manaMax))
                : 0,
            showBars: true,
            isHitFlash: Boolean(u.isHitFlash),
            mana: u.mana,
            manaMax: u.manaMax,
            label: u.customName,
            ...identity,
          };
        });
    }

    const prepUnits: Arena3DSyncUnit[] = [];
    const seenPrepUids = new Set<string>();
    const isValidCell = (row: number, col: number) =>
      Number.isInteger(row) &&
      Number.isInteger(col) &&
      row >= 0 &&
      row < BOARD_SIZE &&
      col >= 0 &&
      col < BOARD_SIZE;

    for (const u of boardUnits) {
      if (!isValidCell(u.row, u.col) || seenPrepUids.has(u.uid)) continue;
      seenPrepUids.add(u.uid);
      prepUnits.push({
        uid: u.uid,
        heroId: u.heroId,
        team: 'player',
        star: u.star,
        row: u.row,
        col: u.col,
        hpRatio: 1,
        shieldRatio: 0,
        manaRatio: 0,
        showBars: false,
        isHitFlash: false,
        mana: 0,
        manaMax: 100,
        ...getUnitIdentity(u.heroId),
      });
    }

    for (const pt of placedTowers) {
      if (!isValidCell(pt.row, pt.col) || seenPrepUids.has(pt.tower.id)) continue;
      seenPrepUids.add(pt.tower.id);
      prepUnits.push({
        uid: pt.tower.id,
        heroId: 'falcon',
        team: 'player',
        star: 2,
        row: pt.row,
        col: pt.col,
        specialKind: 'archer_tower',
        hpRatio: 1,
        shieldRatio: 0,
        manaRatio: 0,
        showBars: false,
        isHitFlash: false,
        mana: 0,
        manaMax: 999,
        ...getUnitIdentity('falcon', 'archer_tower', undefined, pt.tower),
      });
    }

    if (previewCreepUnits.length > 0) {
      for (const c of previewCreepUnits) {
        if (!isValidCell(c.row, c.col) || seenPrepUids.has(c.uid)) continue;
        seenPrepUids.add(c.uid);
        prepUnits.push({
          uid: c.uid,
          heroId: c.heroId,
          team: 'bot',
          star: c.star,
          row: c.row,
          col: c.col,
          specialKind: c.specialKind,
          isBoss: c.isBoss,
          hpRatio: 1,
          shieldRatio: 0,
          manaRatio: 0,
          showBars: false,
          isHitFlash: false,
          mana: 0,
          manaMax: c.manaMax,
          label: c.customName,
          ...getUnitIdentity(c.heroId, c.specialKind, c.customName),
        });
      }
    } else {
      for (const b of previewBotUnits) {
        if (!isValidCell(b.row, b.col) || seenPrepUids.has(b.uid)) continue;
        seenPrepUids.add(b.uid);
        prepUnits.push({
          uid: b.uid,
          heroId: b.heroId,
          team: 'bot',
          star: b.star,
          row: b.row,
          col: b.col,
          hpRatio: 1,
          shieldRatio: 0,
          manaRatio: 0,
          showBars: false,
          isHitFlash: false,
          mana: 0,
          manaMax: 100,
          ...getUnitIdentity(b.heroId),
        });
      }
      for (const bt of placedBotTowers) {
        if (!isValidCell(bt.row, bt.col) || seenPrepUids.has(bt.tower.id)) continue;
        seenPrepUids.add(bt.tower.id);
        prepUnits.push({
          uid: bt.tower.id,
          heroId: 'falcon',
          team: 'bot',
          star: 2,
          row: bt.row,
          col: bt.col,
          specialKind: 'archer_tower',
          hpRatio: 1,
          shieldRatio: 0,
          manaRatio: 0,
          showBars: false,
          isHitFlash: false,
          mana: 0,
          manaMax: 999,
          ...getUnitIdentity('falcon', 'archer_tower', undefined, bt.tower),
        });
      }
    }

    return prepUnits;
  }, [
    phase,
    boardUnits,
    placedTowers,
    previewCreepUnits,
    previewBotUnits,
    placedBotTowers,
    battleUnits,
  ]);
}

interface UnitAnimEntry {
  group: THREE.Group;
  spec: Arena3DSyncUnit;
  targetX: number;
  targetZ: number;
  curX: number;
  curZ: number;
  hitFlashTimer: number;
  castPulseTimer: number;
  koTimer: number;
  isKo: boolean;
  lastMana: number;
  lastRow: number;
  lastCol: number;
  dashTilt: number;
  baseBodyScale: number;
  bobSeed: number;
  currentFxState: 'none' | 'flash' | 'cast';
  hasOverride: boolean;
  originalMats: Map<THREE.Mesh, THREE.Material>;
}

const FLASH_DURATION = 0.16;
const CAST_DURATION = 0.34;
const KO_DURATION = 0.42;

/**
 * Zero-GC imperative animation controller for 3D board units.
 * Handles smooth move/dash lerp, idle bob, hit flash tint, cast pulse,
 * and KO sink/shrink without allocating geometries or materials per frame.
 */
export class Arena3DUnitAnimator {
  private entries = new Map<string, UnitAnimEntry>();
  private parent: THREE.Group;
  private flashMat: THREE.MeshBasicMaterial | null = null;
  private castMat: THREE.MeshBasicMaterial | null = null;
  private unsubTexRefresh: (() => void) | null = null;

  constructor(parent: THREE.Group) {
    this.parent = parent;
    this.unsubTexRefresh = registerUnitTextureRefreshListener((loadedHeroId) => {
      this.rebindSpriteTextures(loadedHeroId);
    });
  }

  private rebindSpriteTextures(loadedHeroId: string | null): void {
    this.entries.forEach((entry) => {
      const targetHeroId = entry.spec.specialKind
        ? resolveSpriteHeroId(entry.spec.specialKind)
        : entry.spec.heroId;
      if (loadedHeroId !== null && targetHeroId !== loadedHeroId) return;
      const sprite = entry.group.getObjectByName('hero_sprite') as THREE.Sprite | undefined;
      if (sprite && sprite.material instanceof THREE.SpriteMaterial) {
        sprite.material.map = getUnitBillboardTexture(
          entry.spec.heroId,
          entry.spec.team,
          entry.spec.star,
          entry.spec.specialKind,
          entry.spec.isBoss
        );
        sprite.material.needsUpdate = true;
      }
    });
  }

  dispose(): void {
    this.reset();
    if (this.unsubTexRefresh) {
      this.unsubTexRefresh();
      this.unsubTexRefresh = null;
    }
  }

  private ensureFxMats() {
    if (!this.flashMat) {
      this.flashMat = arena3dCache.getBasicMaterial('#fff7ed', 1, false);
    }
    if (!this.castMat) {
      this.castMat = arena3dCache.getBasicMaterial('#fde047', 1, false);
    }
  }

  private captureOriginalMaterials(body: THREE.Object3D): Map<THREE.Mesh, THREE.Material> {
    const map = new Map<THREE.Mesh, THREE.Material>();
    body.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        if (!Array.isArray(mesh.material)) {
          map.set(mesh, mesh.material);
        }
      }
    });
    return map;
  }

  private restoreMaterials(entry: UnitAnimEntry) {
    entry.originalMats.forEach((mat, mesh) => {
      mesh.material = mat;
    });
    const sprite = entry.group.getObjectByName('hero_sprite') as THREE.Sprite | undefined;
    if (sprite && sprite.material instanceof THREE.SpriteMaterial) {
      sprite.material.color.set('#ffffff');
    }
  }

  private tintBody(entry: UnitAnimEntry, mat: THREE.Material) {
    entry.originalMats.forEach((_, mesh) => {
      mesh.material = mat;
    });
    const sprite = entry.group.getObjectByName('hero_sprite') as THREE.Sprite | undefined;
    if (sprite && sprite.material instanceof THREE.SpriteMaterial) {
      sprite.material.color.set(mat === this.castMat ? '#fef08a' : '#ffc4c4');
    }
  }

  private disposeEntrySpriteMaterial(entry: UnitAnimEntry) {
    const sprite = entry.group.getObjectByName('hero_sprite') as THREE.Sprite | undefined;
    if (sprite && sprite.material instanceof THREE.SpriteMaterial) {
      sprite.material.dispose();
    }
  }

  sync(
    units: Arena3DSyncUnit[],
    isBattlePhase: boolean,
    castShadow: boolean,
    overrides?: UnitModelOverrideMap
  ): void {
    this.ensureFxMats();
    const activeIds = new Set<string>();

    for (const spec of units) {
      activeIds.add(spec.uid);
      const world = gridToWorld(spec.row, spec.col);
      const existing = this.entries.get(spec.uid);
      const overrideKey = spec.specialKind ?? spec.heroId;
      const hasOverride = Boolean(overrides?.[overrideKey]);

      if (
        existing &&
        !existing.isKo &&
        existing.spec.heroId === spec.heroId &&
        existing.spec.specialKind === spec.specialKind &&
        Boolean(existing.spec.isBoss) === Boolean(spec.isBoss) &&
        existing.spec.team === spec.team &&
        existing.hasOverride === hasOverride
      ) {
        const moved = existing.lastRow !== spec.row || existing.lastCol !== spec.col;
        existing.targetX = world.x;
        existing.targetZ = world.z;
        existing.lastRow = spec.row;
        existing.lastCol = spec.col;
        existing.group.rotation.y = getUnitFacingYaw(spec.team);

        if (moved && isBattlePhase) {
          existing.dashTilt = 0.22;
        }

        if (spec.isHitFlash) {
          existing.hitFlashTimer = FLASH_DURATION;
        }

        // Detect skill cast: mana dropped significantly from high threshold
        if (
          isBattlePhase &&
          existing.lastMana >= spec.manaMax * 0.65 &&
          spec.mana < existing.lastMana * 0.35
        ) {
          existing.castPulseTimer = CAST_DURATION;
        }
        existing.lastMana = spec.mana;

        if (existing.spec.star !== spec.star) {
          updateUnitMesh3D(existing.group, spec);
          // Re-anchor current animated position after updateUnitMesh3D snaps position
          existing.group.position.set(existing.curX, 0, existing.curZ);
          const body = existing.group.getObjectByName('unit_body');
          existing.baseBodyScale =
            getStarVisualScale(spec.star) * (spec.isSummonedMinion ? 0.76 : 1);
          if (body) {
            existing.originalMats = this.captureOriginalMaterials(body);
          }
        }
        existing.spec = spec;
      } else {
        const preservePos = existing && !existing.isKo;
        const startX = preservePos ? existing.curX : world.x;
        const startZ = preservePos ? existing.curZ : world.z;
        const prevMana = preservePos ? existing.lastMana : spec.mana;
        const prevFlash = preservePos ? existing.hitFlashTimer : spec.isHitFlash ? FLASH_DURATION : 0;
        const prevCast = preservePos ? existing.castPulseTimer : 0;
        if (existing) {
          this.restoreMaterials(existing);
          this.disposeEntrySpriteMaterial(existing);
          this.parent.remove(existing.group);
          this.entries.delete(spec.uid);
        }
        const group = createUnitMesh3D(spec, castShadow, overrides);
        group.position.set(startX, 0, startZ);
        const body = group.getObjectByName('unit_body');
        if (body && body.userData.isGlbOverride) {
          body.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
              (obj as THREE.Mesh).castShadow = castShadow;
            }
          });
        }
        const baseBodyScale =
          getStarVisualScale(spec.star) * (spec.isSummonedMinion ? 0.76 : 1);
        const entry: UnitAnimEntry = {
          group,
          spec,
          targetX: world.x,
          targetZ: world.z,
          curX: startX,
          curZ: startZ,
          hitFlashTimer: spec.isHitFlash ? FLASH_DURATION : prevFlash,
          castPulseTimer: prevCast,
          koTimer: 0,
          isKo: false,
          lastMana: prevMana,
          lastRow: spec.row,
          lastCol: spec.col,
          dashTilt: 0,
          baseBodyScale,
          bobSeed: Number(group.userData.bobSeed || 0),
          currentFxState: 'none',
          hasOverride,
          originalMats: body ? this.captureOriginalMaterials(body) : new Map(),
        };
        this.entries.set(spec.uid, entry);
        this.parent.add(group);
      }
    }

    // Remove or start KO fade/sink for units no longer active
    this.entries.forEach((entry, uid) => {
      if (!activeIds.has(uid)) {
        if (isBattlePhase && !entry.isKo) {
          entry.isKo = true;
          entry.koTimer = KO_DURATION;
          entry.hitFlashTimer = 0.08;
        } else if (!isBattlePhase) {
          this.restoreMaterials(entry);
          this.disposeEntrySpriteMaterial(entry);
          this.parent.remove(entry.group);
          this.entries.delete(uid);
        }
      }
    });
  }

  /**
   * Advances all unit animations by delta seconds (zero GC allocations).
   */
  step(deltaSec: number, elapsedSec: number): void {
    const dt = Math.min(0.05, Math.max(0.001, deltaSec));
    const lerpAlpha = 1 - Math.exp(-10 * dt);
    const tiltDamp = Math.exp(-8 * dt);
    const toRemove: string[] = [];

    this.entries.forEach((entry, uid) => {
      const body = entry.group.getObjectByName('unit_body');

      // Smooth XZ dash/move interpolation
      entry.curX += (entry.targetX - entry.curX) * lerpAlpha;
      entry.curZ += (entry.targetZ - entry.curZ) * lerpAlpha;

      if (entry.isKo) {
        entry.koTimer -= dt;
        const t = 1 - Math.max(0, entry.koTimer) / KO_DURATION;
        const ease = t * t;
        entry.group.position.set(entry.curX, -0.34 * ease, entry.curZ);
        const s = Math.max(0.01, 1 - ease);
        entry.group.scale.setScalar(s);
        if (body) {
          body.rotation.x = ease * 0.7;
        }
        if (entry.koTimer <= 0) {
          toRemove.push(uid);
        }
        return;
      }

      entry.group.position.set(entry.curX, 0, entry.curZ);
      entry.group.scale.setScalar(1);

      if (body) {
        // Gentle idle bob
        let yOffset = Math.sin(elapsedSec * 2.5 + entry.bobSeed) * 0.024;
        let scaleMult = 1;

        entry.dashTilt *= tiltDamp;
        body.rotation.x = entry.dashTilt;

        // Cast pulse bounce
        if (entry.castPulseTimer > 0) {
          entry.castPulseTimer = Math.max(0, entry.castPulseTimer - dt);
          const p = Math.sin((entry.castPulseTimer / CAST_DURATION) * Math.PI);
          yOffset += p * 0.14;
          scaleMult += p * 0.16;
        }

        // Hit flash recoil & material swap (only reassign on state change)
        let nextFxState: 'none' | 'flash' | 'cast' = 'none';
        if (entry.hitFlashTimer > 0) {
          entry.hitFlashTimer = Math.max(0, entry.hitFlashTimer - dt);
          scaleMult += 0.07;
          if (this.flashMat) nextFxState = 'flash';
        } else if (entry.castPulseTimer > CAST_DURATION * 0.55 && this.castMat) {
          nextFxState = 'cast';
        }

        if (nextFxState !== entry.currentFxState) {
          entry.currentFxState = nextFxState;
          if (nextFxState === 'flash' && this.flashMat) {
            this.tintBody(entry, this.flashMat);
          } else if (nextFxState === 'cast' && this.castMat) {
            this.tintBody(entry, this.castMat);
          } else {
            this.restoreMaterials(entry);
          }
        }

        body.position.y = yOffset;
        body.scale.setScalar(entry.baseBodyScale * scaleMult);
      }
    });

    for (let i = 0; i < toRemove.length; i++) {
      const uid = toRemove[i];
      const entry = this.entries.get(uid);
      if (entry) {
        this.restoreMaterials(entry);
        this.disposeEntrySpriteMaterial(entry);
        this.parent.remove(entry.group);
        this.entries.delete(uid);
      }
    }
  }

  getUnitGroup(uid: string): THREE.Group | undefined {
    return this.entries.get(uid)?.group;
  }

  getUnitCell(uid: string): { row: number; col: number } | null {
    const entry = this.entries.get(uid);
    if (!entry || entry.isKo) return null;
    return { row: entry.spec.row, col: entry.spec.col };
  }

  forEachActive(cb: (entry: UnitAnimEntry) => void): void {
    this.entries.forEach((entry) => {
      if (!entry.isKo) cb(entry);
    });
  }

  reset(): void {
    this.entries.forEach((entry) => {
      this.restoreMaterials(entry);
      this.disposeEntrySpriteMaterial(entry);
      this.parent.remove(entry.group);
    });
    this.entries.clear();
  }
}
