import { useMemo } from 'react';
import * as THREE from 'three';
import { BOARD_COLS, BOARD_ROWS, HERO_BY_ID } from '../constants';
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
      row < BOARD_ROWS &&
      col >= 0 &&
      col < BOARD_COLS;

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
  lungeTimer: number;
  lungeDuration: number;
  lungeDirX: number;
  lungeDirZ: number;
  lungeAmp: number;
  lungeKind: 'basic' | 'skill';
  recoilTimer: number;
  recoilDirX: number;
  recoilDirZ: number;
  squashTimer: number;
  squashDuration: number;
  squashIntensity: number;
  spawnDropTimer: number;
}

const FLASH_DURATION = 0.16;
const CAST_DURATION = 0.34;
const KO_DURATION = 0.42;
const LUNGE_BASIC_DURATION = 0.22;
const LUNGE_SKILL_DURATION = 0.34;
const RECOIL_DURATION = 0.22;
const SPAWN_SQUASH_DURATION = 0.32;
const LAND_SQUASH_DURATION = 0.20;

/**
 * Zero-GC imperative animation controller for 3D board units.
 * Handles smooth move/dash lerp, attack/skill lunge, hit recoil, landing
 * squash-and-stretch, idle bob, hit flash tint, cast pulse, and KO sink/shrink.
 */
export class Arena3DUnitAnimator {
  private entries = new Map<string, UnitAnimEntry>();
  private seenEffectIds = new Set<string>();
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

  private findClosestActiveAtCell(row: number, col: number): UnitAnimEntry | undefined {
    let best: UnitAnimEntry | undefined;
    let bestDist = 0.85;
    this.entries.forEach((entry) => {
      if (entry.isKo) return;
      const d = Math.hypot(entry.spec.row - row, entry.spec.col - col);
      if (d < bestDist) {
        bestDist = d;
        best = entry;
      }
    });
    return best;
  }

  /**
   * Drives directional attacker lunge & target hit recoil from CombatVisualEffect vectors.
   */
  ingestEffects(effects: ReadonlyArray<{ id: string; kind: 'basic' | 'skill' | 'aoe_splash'; fromRow: number; fromCol: number; toRow: number; toCol: number }>): void {
    if (!effects.length) return;
    for (let i = effects.length - 1; i >= 0; i--) {
      const fx = effects[i];
      if (this.seenEffectIds.has(fx.id)) continue;
      this.seenEffectIds.add(fx.id);

      const fromW = gridToWorld(fx.fromRow, fx.fromCol);
      const toW = gridToWorld(fx.toRow, fx.toCol);
      let dx = toW.x - fromW.x;
      let dz = toW.z - fromW.z;
      const len = Math.hypot(dx, dz);

      const attacker = this.findClosestActiveAtCell(fx.fromRow, fx.fromCol);
      const target = this.findClosestActiveAtCell(fx.toRow, fx.toCol);

      if (len > 0.05) {
        dx /= len;
        dz /= len;
      } else {
        dx = 0;
        dz = attacker?.spec.team === 'bot' ? 1 : -1;
      }

      if (attacker && fx.kind !== 'aoe_splash') {
        const isSkill = fx.kind === 'skill';
        const isStronger =
          attacker.lungeTimer <= 0 || (isSkill && attacker.lungeKind !== 'skill');
        if (isStronger) {
          attacker.lungeKind = isSkill ? 'skill' : 'basic';
          attacker.lungeDuration = isSkill ? LUNGE_SKILL_DURATION : LUNGE_BASIC_DURATION;
          attacker.lungeTimer = attacker.lungeDuration;
          attacker.lungeDirX = dx;
          attacker.lungeDirZ = dz;
          attacker.lungeAmp = isSkill ? 0.44 : 0.28;
        }
        if (isSkill) {
          attacker.castPulseTimer = Math.max(attacker.castPulseTimer, CAST_DURATION);
        }
      }

      if (target && target !== attacker) {
        target.recoilDirX = dx;
        target.recoilDirZ = dz;
        target.recoilTimer = RECOIL_DURATION;
        target.hitFlashTimer = Math.max(target.hitFlashTimer, FLASH_DURATION);
      }
    }

    if (this.seenEffectIds.size > 160) {
      this.seenEffectIds.clear();
      for (let i = 0; i < effects.length; i++) {
        this.seenEffectIds.add(effects[i].id);
      }
    }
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
          if (existing.recoilTimer <= 0.04) {
            existing.recoilDirX = 0;
            existing.recoilDirZ = spec.team === 'bot' ? -1 : 1;
            existing.recoilTimer = RECOIL_DURATION * 0.85;
          }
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
          lungeTimer: 0,
          lungeDuration: LUNGE_BASIC_DURATION,
          lungeDirX: 0,
          lungeDirZ: spec.team === 'bot' ? 1 : -1,
          lungeAmp: 0,
          lungeKind: 'basic',
          recoilTimer: spec.isHitFlash ? RECOIL_DURATION * 0.85 : 0,
          recoilDirX: 0,
          recoilDirZ: spec.team === 'bot' ? -1 : 1,
          squashTimer: preservePos ? 0 : SPAWN_SQUASH_DURATION,
          squashDuration: SPAWN_SQUASH_DURATION,
          squashIntensity: spec.isBoss ? 0.25 : 0.2,
          spawnDropTimer: preservePos ? 0 : isBattlePhase ? 0.2 : 0.14,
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
        const sprite = body.getObjectByName('hero_sprite') as THREE.Sprite | undefined;
        // Gentle idle bob
        let yOffset = Math.sin(elapsedSec * 2.5 + entry.bobSeed) * 0.024;
        let scaleMult = 1;
        let offsetX = 0;
        let offsetZ = 0;
        let tiltZ = 0;

        entry.dashTilt *= tiltDamp;
        body.rotation.x = entry.dashTilt;

        // Spawn drop-in offset
        if (entry.spawnDropTimer > 0) {
          entry.spawnDropTimer = Math.max(0, entry.spawnDropTimer - dt);
          const sp = entry.spawnDropTimer / 0.2;
          yOffset += sp * sp * 0.22;
        }

        // Attack / Skill lunge toward target vector then back, triggering landing squash
        if (entry.lungeTimer > 0) {
          const prevT = entry.lungeTimer;
          entry.lungeTimer = Math.max(0, entry.lungeTimer - dt);
          const p = 1 - entry.lungeTimer / Math.max(0.001, entry.lungeDuration);
          // Fast thrust out (first 34%), smooth springy recovery
          const lungeCurve =
            p < 0.34
              ? Math.sin((p / 0.34) * (Math.PI / 2))
              : Math.cos(((p - 0.34) / 0.66) * (Math.PI / 2));
          offsetX += entry.lungeDirX * entry.lungeAmp * lungeCurve;
          offsetZ += entry.lungeDirZ * entry.lungeAmp * lungeCurve;
          yOffset += (entry.lungeKind === 'skill' ? 0.14 : 0.07) * lungeCurve;
          tiltZ -= Math.sign(entry.lungeDirX || (entry.spec.team === 'bot' ? -1 : 1)) * (entry.lungeKind === 'skill' ? 0.14 : 0.09) * lungeCurve;
          if (entry.lungeTimer === 0 && prevT > 0) {
            entry.squashDuration = LAND_SQUASH_DURATION;
            entry.squashTimer = LAND_SQUASH_DURATION;
            entry.squashIntensity = entry.lungeKind === 'skill' ? 0.18 : 0.11;
          }
        }

        // Hit recoil push away from attacker + subtle shake & tilt
        if (entry.recoilTimer > 0) {
          entry.recoilTimer = Math.max(0, entry.recoilTimer - dt);
          const rp = entry.recoilTimer / RECOIL_DURATION;
          const shake = Math.sin(elapsedSec * 58 + entry.bobSeed) * 0.045 * rp;
          offsetX += entry.recoilDirX * 0.19 * rp + shake;
          offsetZ += entry.recoilDirZ * 0.19 * rp;
          tiltZ += Math.sign(entry.recoilDirX || (entry.spec.team === 'bot' ? 1 : -1)) * 0.15 * rp;
        }

        // Cast pulse bounce
        if (entry.castPulseTimer > 0) {
          entry.castPulseTimer = Math.max(0, entry.castPulseTimer - dt);
          const p = Math.sin((entry.castPulseTimer / CAST_DURATION) * Math.PI);
          yOffset += p * 0.12;
          scaleMult += p * 0.12;
        }

        // Hit flash material swap (only reassign on state change)
        let nextFxState: 'none' | 'flash' | 'cast' = 'none';
        if (entry.hitFlashTimer > 0) {
          entry.hitFlashTimer = Math.max(0, entry.hitFlashTimer - dt);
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

        // Landing / spawn squash & stretch preserving baseBodyScale
        let sqXZ = 1;
        let sqY = 1;
        if (entry.squashTimer > 0) {
          entry.squashTimer = Math.max(0, entry.squashTimer - dt);
          const sp = 1 - entry.squashTimer / Math.max(0.001, entry.squashDuration);
          // Damped bounce: wide-flat on impact (sp=0.2), slight tall rebound (sp=0.65), settle (sp=1)
          const wave = Math.sin(sp * Math.PI * 1.65) * (1 - sp);
          const k = entry.squashIntensity * wave;
          sqXZ = 1 + k * 0.85;
          sqY = Math.max(0.72, 1 - k * 0.78);
        }

        entry.group.position.set(entry.curX + offsetX, 0, entry.curZ + offsetZ);
        body.position.y = yOffset;
        body.scale.set(
          entry.baseBodyScale * scaleMult * sqXZ,
          entry.baseBodyScale * scaleMult * sqY,
          entry.baseBodyScale * scaleMult * sqXZ
        );
        if (sprite && sprite.material instanceof THREE.SpriteMaterial) {
          sprite.material.rotation = tiltZ;
        }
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
    this.seenEffectIds.clear();
    this.entries.forEach((entry) => {
      const sprite = entry.group.getObjectByName('hero_sprite') as THREE.Sprite | undefined;
      if (sprite && sprite.material instanceof THREE.SpriteMaterial) {
        sprite.material.rotation = 0;
      }
      this.restoreMaterials(entry);
      this.disposeEntrySpriteMaterial(entry);
      this.parent.remove(entry.group);
    });
    this.entries.clear();
  }
}
