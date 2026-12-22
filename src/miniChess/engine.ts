import {
  ARCHER_TOWER_STATS,
  BENCH_CAPACITY,
  BOARD_COLS,
  BOARD_ROWS,
  DEPLOY_UPGRADE_COSTS,
  ENEMY_ZONE_MAX_ROW,
  FACTIONS,
  HERO_BY_ID,
  HERO_ROSTER,
  LOVELY_MAX_GOLD_ROUND,
  MAX_DEPLOY_CAP,
  PLAYER_ZONE_MIN_ROW,
  ROLES,
} from './constants';
import type {
  ActiveSynergy,
  ArenaRoundTheme,
  ArenaThemeId,
  BattleUnit,
  CombatVisualEffect,
  CommanderId,
  CreepRoundKind,
  FactionId,
  FloatingCombatPopup,
  GoGoCardDef,
  HeroDef,
  HeroId,
  Language,
  OwnedUnit,
  ParticipantState,
  RoleId,
  ShopSlot,
  StarLevel,
  SummonedTower,
  TargetPriorityMode,
  TeamCreepBuffs,
  UnitTeam,
} from './types';
import {
  getMiniChessBgmSequencer,
  type MiniChessBgmScene,
} from './bgmEngine';

export type { MiniChessBgmScene };

export interface TeamPermanentBuffs {
  hpPct: number;
  atkPct: number;
  flatShield: number;
}

export type SfxKind =
  | 'buy'
  | 'sell'
  | 'place'
  | 'merge'
  | 'hit'
  | 'skill'
  | 'roundWin'
  | 'roundLose'
  | 'victory'
  | 'defeat'
  | 'cardPick';

let uidSeq = 1;
export function createUnitUid(prefix = 'u'): string {
  uidSeq += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidSeq}`;
}

export function createSeededRng(seed: number): () => number {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getHeroFactions(hero: HeroDef): FactionId[] {
  return hero.extraFaction ? [hero.faction, hero.extraFaction] : [hero.faction];
}

export function getHeroRoles(hero: HeroDef): RoleId[] {
  return hero.extraRole ? [hero.role, hero.extraRole] : [hero.role];
}

export function heroHasFaction(hero: HeroDef, fid: FactionId): boolean {
  return hero.faction === fid || hero.extraFaction === fid;
}

export function heroHasRole(hero: HeroDef, rid: RoleId): boolean {
  return hero.role === rid || hero.extraRole === rid;
}

export function getCommanderEffects(commanderId: CommanderId, round = 1) {
  switch (commanderId) {
    case 'brave':
      return {
        atkPct: 0.12,
        atkSpeedPct: 0.1,
        hpPct: 0,
        flatShield: 0,
        skillDmgPct: 0,
        startingGold: 0,
        roundGoldBonus: 0,
      };
    case 'lovely':
      return {
        atkPct: 0,
        atkSpeedPct: 0,
        hpPct: 0,
        flatShield: 0,
        skillDmgPct: 0,
        startingGold: 0,
        roundGoldBonus:
          round === 1 ? 2 : round >= 2 && round <= LOVELY_MAX_GOLD_ROUND ? 1 : 0,
      };
    case 'genius':
      return {
        atkPct: 0,
        atkSpeedPct: 0,
        hpPct: 0,
        flatShield: 0,
        skillDmgPct: 0.18,
        startingGold: 4,
        roundGoldBonus: 0,
      };
    case 'hardy':
      return {
        atkPct: 0,
        atkSpeedPct: 0,
        hpPct: 0.16,
        flatShield: 90,
        skillDmgPct: 0,
        startingGold: 0,
        roundGoldBonus: 0,
      };
  }
}

export function calculateGoldInterest(currentGold: number): number {
  return Math.min(5, Math.max(0, Math.floor(currentGold / 10)));
}

export function getEffectiveDeployUpgradeCost(
  currentDeployCap: number,
  round: number
): number {
  const baseCost =
    DEPLOY_UPGRADE_COSTS[currentDeployCap] ??
    Math.ceil(Math.max(4, currentDeployCap * 8 - 20) * 1.25);
  const roundDiscount = 2 * Math.max(0, round - 1);
  return Math.max(0, baseCost - roundDiscount);
}

export function getShopCostOdds(round: number): {
  label: string;
  cost1: number;
  cost2: number;
  cost3: number;
} {
  if (round <= 2) return { label: 'Early', cost1: 72, cost2: 24, cost3: 4 };
  if (round <= 5) return { label: 'Mid', cost1: 48, cost2: 36, cost3: 16 };
  if (round <= 9) return { label: 'Late', cost1: 28, cost2: 40, cost3: 32 };
  return { label: 'Peak', cost1: 18, cost2: 34, cost3: 48 };
}

export function rollShopSlots(round: number): ShopSlot[] {
  const odds = getShopCostOdds(round);
  const c1Pool = HERO_ROSTER.filter((h) => h.cost === 1);
  const c2Pool = HERO_ROSTER.filter((h) => h.cost === 2);
  const c3Pool = HERO_ROSTER.filter((h) => h.cost === 3);

  const slots: ShopSlot[] = [];
  for (let i = 0; i < 4; i++) {
    const r = Math.random() * 100;
    const pool =
      r < odds.cost1 ? c1Pool : r < odds.cost1 + odds.cost2 ? c2Pool : c3Pool;
    const hero = pool[Math.floor(Math.random() * pool.length)] ?? HERO_ROSTER[0];
    slots.push({
      slotId: createUnitUid('slot'),
      heroId: hero.id,
      sold: false,
    });
  }
  return slots;
}

export function rollGoGoCardOptions(_excludeIds: string[] = []): GoGoCardDef[] {
  const factionIds = Object.keys(FACTIONS) as FactionId[];
  const roleIds = Object.keys(ROLES) as RoleId[];
  const randomFaction =
    factionIds[Math.floor(Math.random() * factionIds.length)] ?? 'rim_rimba';
  const randomRole =
    roleIds[Math.floor(Math.random() * roleIds.length)] ?? 'marksman';
  const factionDef = FACTIONS[randomFaction];
  const roleDef = ROLES[randomRole];

  return [
    {
      id: 'random_faction',
      title: `Faksi: ${factionDef.name} (+1)`,
      titleEn: `Faction: ${factionDef.name} (+1)`,
      desc: `Tambah +1 sinergi faksi ${factionDef.name} permanen (tampil di status buff).`,
      descEn: `Add +1 permanent ${factionDef.name} faction synergy (shown in buff status).`,
      accentHex: factionDef.colorHex,
      bonusFaction: randomFaction,
    },
    {
      id: 'extra_slot',
      title: 'Slot Tim (+1)',
      titleEn: 'Team Slot (+1)',
      desc: 'Tambah batas formasi tim +1 permanen & terima +2 Gold.',
      descEn: 'Add +1 permanent team deploy slot & gain +2 Gold.',
      accentHex: '#0F766E',
    },
    {
      id: 'archer_tower_role',
      title: `Archer Tower (${roleDef.name})`,
      titleEn: `Archer Tower (${roleDef.name})`,
      desc: `Role ${roleDef.name} · HP ${ARCHER_TOWER_STATS.maxHp} · ATK ${ARCHER_TOWER_STATS.atk} · DEF ${Math.round(ARCHER_TOWER_STATS.dmgReduction * 100)}% · Shield ${ARCHER_TOWER_STATS.shield} · Full Arena`,
      descEn: `${roleDef.name} role · HP ${ARCHER_TOWER_STATS.maxHp} · ATK ${ARCHER_TOWER_STATS.atk} · DEF ${Math.round(ARCHER_TOWER_STATS.dmgReduction * 100)}% · Shield ${ARCHER_TOWER_STATS.shield} · Full Arena`,
      accentHex: roleDef.colorHex,
      towerRole: randomRole,
    },
  ];
}

export function rollTwoCostHeroRewardChoices(count = 3): HeroDef[] {
  const pool = HERO_ROSTER.filter((h) => h.cost === 2);
  const copy = [...pool];
  const out: HeroDef[] = [];
  while (out.length < count && copy.length > 0) {
    const idx = Math.floor(Math.random() * copy.length);
    out.push(copy.splice(idx, 1)[0]);
  }
  return out;
}

export function getCreepRoundKind(round: number): CreepRoundKind | null {
  if (round === 1) return 'normal';
  if (round === 7) return 'mid_gold_hp';
  if (round === 15) return 'mid_monster';
  if (round === 20) return 'boss';
  return null;
}

export function getArenaRoundTheme(
  round: number,
  creepKind: CreepRoundKind | null,
  preferredThemeId: ArenaThemeId = 'emerald_meadow'
): ArenaRoundTheme {
  const chosen = preferredThemeId || 'emerald_meadow';

  if (chosen === 'forest_grove') {
    return {
      id: 'forest_grove',
      themeId: 'forest_grove',
      name: 'Hutan Rimba',
      nameEn: 'Forest Grove',
      patternType: 'grid',
      patternStrokeHex: '#15803D',
      stageTintClass:
        'bg-[radial-gradient(circle_at_50%_40%,#1d3319_0%,#122413_54%,#08140a_100%)]',
      boardFrameClass:
        'bg-gradient-to-b from-[#2d3a24] via-[#24301d] to-[#1c2616] border-[#4d6639]',
      topGlowClass: 'bg-lime-400/22',
      bottomGlowClass: 'bg-amber-500/20',
      badgeClass: 'bg-[#f0fdf4] border-[#16a34a] text-[#14532d]',
      enemyTileClass: 'painted-tile-forest-enemy',
      playerTileClass: 'painted-tile-forest-player',
      fogColor: '#122416',
      fogDensity: 0.026,
      hemiSkyColor: '#86efac',
      hemiGroundColor: '#362b1b',
      keyLightColor: '#fef08a',
      keyLightIntensity: 1.8,
      rimLightColor: '#4ade80',
      fillLightColor: '#fed7aa',
      tileEnemyHex: '#383226',
      tilePlayerHex: '#164e28',
      tileBevelHex: '#242e1d',
      rimHex: '#3f382a',
      bezelHex: '#84cc16',
      plinthHex: '#27331e',
      skirtHex: '#1c2615',
      terraceRingHex: '#a3e635',
      dividerHex: '#eab308',
    };
  }

  if (chosen === 'deep_ocean') {
    return {
      id: 'deep_ocean',
      themeId: 'deep_ocean',
      name: 'Palung Samudra',
      nameEn: 'Deep Ocean',
      patternType: 'waves',
      patternStrokeHex: '#0284C7',
      stageTintClass:
        'bg-[radial-gradient(circle_at_50%_40%,#132d44_0%,#0c1e30_54%,#05101a_100%)]',
      boardFrameClass:
        'bg-gradient-to-b from-[#1b3447] via-[#152a3b] to-[#10202e] border-[#2563eb]',
      topGlowClass: 'bg-cyan-400/25',
      bottomGlowClass: 'bg-blue-500/20',
      badgeClass: 'bg-[#e0f2fe] border-[#0284c7] text-[#0369a1]',
      enemyTileClass: 'painted-tile-ocean-enemy',
      playerTileClass: 'painted-tile-ocean-player',
      fogColor: '#0c1e30',
      fogDensity: 0.025,
      hemiSkyColor: '#7dd3fc',
      hemiGroundColor: '#0f2942',
      keyLightColor: '#bae6fd',
      keyLightIntensity: 1.85,
      rimLightColor: '#38bdf8',
      fillLightColor: '#67e8f9',
      tileEnemyHex: '#22384a',
      tilePlayerHex: '#0e4a68',
      tileBevelHex: '#162b3a',
      rimHex: '#1e3a5f',
      bezelHex: '#0ea5e9',
      plinthHex: '#162e44',
      skirtHex: '#0d1f30',
      terraceRingHex: '#38bdf8',
      dividerHex: '#38bdf8',
    };
  }

  // Default: emerald_meadow
  return {
    id: 'emerald_meadow',
    themeId: 'emerald_meadow',
    name: 'Lembah Zamrud',
    nameEn: 'Emerald Meadow',
    patternType: 'dots',
    patternStrokeHex: '#0F766E',
    stageTintClass:
      'bg-[radial-gradient(circle_at_50%_40%,#1e3b33_0%,#13241f_54%,#091310_100%)]',
    boardFrameClass:
      'bg-gradient-to-b from-[#3f3428] via-[#332a20] to-[#282018] border-[#6b5640]',
    topGlowClass: 'bg-teal-400/20',
    bottomGlowClass: 'bg-amber-300/20',
    badgeClass: 'bg-[#f4ede0] border-[#8b7355] text-[#3a2d21]',
    enemyTileClass: 'painted-tile-enemy',
    playerTileClass: 'painted-tile-player',
    fogColor: '#1b2a26',
    fogDensity: 0.024,
    hemiSkyColor: '#b7e4dc',
    hemiGroundColor: '#5a3f29',
    keyLightColor: '#ffe8c2',
    keyLightIntensity: 1.75,
    rimLightColor: '#4fd1c5',
    fillLightColor: '#ffd7a6',
    tileEnemyHex: '#4a3b32',
    tilePlayerHex: '#1b4d3e',
    tileBevelHex: '#3a2d21',
    rimHex: '#6b513b',
    bezelHex: '#b58d52',
    plinthHex: '#41382d',
    skirtHex: '#293630',
    terraceRingHex: '#5eead4',
    dividerHex: '#fbbf24',
  };
}

export const DEFAULT_SELL_REFUND_RATE = 1;

export function getHeroSellPrice(
  hero: { heroId: HeroId; star: number; baseCost?: number },
  refundRate: number = DEFAULT_SELL_REFUND_RATE
): number {
  const def = HERO_BY_ID[hero.heroId];
  const baseCost = hero.baseCost ?? def?.cost ?? 1;
  const star = Math.max(1, Math.floor(hero.star || 1));
  const safeRefund =
    Number.isFinite(refundRate) && refundRate >= 0
      ? refundRate
      : DEFAULT_SELL_REFUND_RATE;
  return Math.floor(baseCost * Math.pow(3, star - 1) * safeRefund);
}

export function getUnitSellValue(
  unit: OwnedUnit,
  refundRate: number = DEFAULT_SELL_REFUND_RATE
): number {
  return getHeroSellPrice(unit, refundRate);
}

export function findFreeBenchIndex(units: OwnedUnit[]): number {
  const used = new Set(
    units.filter((u) => u.location === 'bench').map((u) => u.benchIndex)
  );
  for (let i = 0; i < BENCH_CAPACITY; i++) {
    if (!used.has(i)) return i;
  }
  return -1;
}

export function normalizeBenchSlots(units: OwnedUnit[]): OwnedUnit[] {
  const used = new Set<number>();
  const out = units.map((u) => ({ ...u }));
  for (const u of out) {
    if (u.location !== 'bench') continue;
    if (
      u.benchIndex >= 0 &&
      u.benchIndex < BENCH_CAPACITY &&
      !used.has(u.benchIndex)
    ) {
      used.add(u.benchIndex);
    } else {
      let next = 0;
      while (used.has(next) && next < BENCH_CAPACITY) next++;
      u.benchIndex = next;
      used.add(next);
    }
  }
  return out;
}

export function resolveAutoMerges(inputUnits: OwnedUnit[]): {
  units: OwnedUnit[];
  highestMergedStar: StarLevel | null;
  mergedUnitUids: string[];
} {
  let units = inputUnits.map((u) => ({ ...u }));
  let highestMergedStar: StarLevel | null = null;
  const mergedUnitUids: string[] = [];

  let mergedSomething = true;
  let guard = 0;
  while (mergedSomething && guard < 12) {
    guard += 1;
    mergedSomething = false;

    const groups = new Map<string, OwnedUnit[]>();
    for (const u of units) {
      if (u.star >= 3) continue;
      const key = `${u.heroId}_${u.star}`;
      const list = groups.get(key) ?? [];
      list.push(u);
      groups.set(key, list);
    }

    for (const list of groups.values()) {
      if (list.length < 3) continue;
      list.sort((a, b) => {
        if (a.location !== b.location) return a.location === 'board' ? -1 : 1;
        return a.benchIndex - b.benchIndex;
      });
      const keeper = list[0];
      const consumedIds = new Set([list[1].uid, list[2].uid]);
      const nextStar = (keeper.star + 1) as StarLevel;

      units = units
        .filter((u) => !consumedIds.has(u.uid))
        .map((u) => (u.uid === keeper.uid ? { ...u, star: nextStar } : u));

      mergedUnitUids.push(keeper.uid);
      if (!highestMergedStar || nextStar > highestMergedStar) {
        highestMergedStar = nextStar;
      }
      mergedSomething = true;
      break;
    }
  }

  return {
    units: normalizeBenchSlots(units),
    highestMergedStar,
    mergedUnitUids,
  };
}

export function tryBuyHeroFromShop(params: {
  ownedUnits: OwnedUnit[];
  heroId: HeroId;
  gold: number;
  deferMerge?: boolean;
}):
  | {
      ok: false;
      reason: 'no_gold' | 'bench_full';
    }
  | {
      ok: true;
      units: OwnedUnit[];
      gold: number;
      boughtUid: string;
      mergedStar: StarLevel | null;
      mergedUnitUids: string[];
      pendingMergeReady: boolean;
    } {
  const hero = HERO_BY_ID[params.heroId];
  if (!hero || params.gold < hero.cost) {
    return { ok: false, reason: 'no_gold' };
  }

  const sameOneStarCount = params.ownedUnits.filter(
    (u) => u.heroId === params.heroId && u.star === 1
  ).length;
  const freeBench = findFreeBenchIndex(params.ownedUnits);

  // Allow buying if it triggers an immediate merge even when bench is full
  const canImmediateMerge = !params.deferMerge && sameOneStarCount >= 2;
  if (freeBench < 0 && !canImmediateMerge) {
    return { ok: false, reason: 'bench_full' };
  }

  const boughtUid = createUnitUid('buy');
  const draftUnits: OwnedUnit[] = [
    ...params.ownedUnits,
    {
      uid: boughtUid,
      heroId: params.heroId,
      baseCost: hero.cost,
      star: 1,
      location: 'bench',
      row: -1,
      col: -1,
      benchIndex: freeBench >= 0 ? freeBench : 0,
    },
  ];

  if (params.deferMerge) {
    return {
      ok: true,
      units: draftUnits,
      gold: params.gold - hero.cost,
      boughtUid,
      mergedStar: null,
      mergedUnitUids: [],
      pendingMergeReady: sameOneStarCount >= 2,
    };
  }

  const merged = resolveAutoMerges(draftUnits);
  return {
    ok: true,
    units: merged.units,
    gold: params.gold - hero.cost,
    boughtUid,
    mergedStar: merged.highestMergedStar,
    mergedUnitUids: merged.mergedUnitUids,
    pendingMergeReady: false,
  };
}

export function grantTwoStarHeroReward(
  ownedUnits: OwnedUnit[],
  heroId: HeroId,
  summonedTowers: SummonedTower[]
): {
  granted: boolean;
  units: OwnedUnit[];
  mergedStar: StarLevel | null;
  mergedUnitUids: string[];
  grantedUid: string | null;
  placedOnBoardTemporarily: boolean;
  fallbackGold: number;
} {
  const hero = HERO_BY_ID[heroId];
  const freeBench = findFreeBenchIndex(ownedUnits);
  const newUid = createUnitUid('rwd');

  if (freeBench >= 0) {
    const draft: OwnedUnit[] = [
      ...ownedUnits,
      {
        uid: newUid,
        heroId,
        baseCost: hero?.cost ?? 1,
        star: 2,
        location: 'bench',
        row: -1,
        col: -1,
        benchIndex: freeBench,
      },
    ];
    const merged = resolveAutoMerges(draft);
    return {
      granted: true,
      units: merged.units,
      mergedStar: merged.highestMergedStar,
      mergedUnitUids: merged.mergedUnitUids,
      grantedUid: merged.mergedUnitUids[0] ?? newUid,
      placedOnBoardTemporarily: false,
      fallbackGold: 0,
    };
  }

  // Try temporary board slot if bench is full
  const occupied = new Set(
    ownedUnits
      .filter((u) => u.location === 'board')
      .map((u) => `${u.row},${u.col}`)
  );
  for (const tw of summonedTowers) {
    occupied.add(`${tw.row},${tw.col}`);
  }
  for (let r = PLAYER_ZONE_MIN_ROW; r < BOARD_ROWS; r++) {
    for (let c = 0; c < BOARD_COLS; c++) {
      if (!occupied.has(`${r},${c}`)) {
        const draft: OwnedUnit[] = [
          ...ownedUnits,
          {
            uid: newUid,
            heroId,
            baseCost: hero?.cost ?? 1,
            star: 2,
            location: 'board',
            row: r,
            col: c,
            benchIndex: -1,
          },
        ];
        const merged = resolveAutoMerges(draft);
        return {
          granted: true,
          units: merged.units,
          mergedStar: merged.highestMergedStar,
          mergedUnitUids: merged.mergedUnitUids,
          grantedUid: merged.mergedUnitUids[0] ?? newUid,
          placedOnBoardTemporarily: true,
          fallbackGold: 0,
        };
      }
    }
  }

  return {
    granted: false,
    units: ownedUnits,
    mergedStar: null,
    mergedUnitUids: [],
    grantedUid: null,
    placedOnBoardTemporarily: false,
    fallbackGold: getHeroSellPrice({
      heroId,
      star: 2,
      baseCost: hero?.cost ?? 1,
    }),
  };
}

export function trimExcessBoardUnitsForBattle(
  units: OwnedUnit[],
  deployCap: number
): {
  units: OwnedUnit[];
  removedUnits: OwnedUnit[];
  goldGained: number;
} {
  const board = units.filter((u) => u.location === 'board');
  if (board.length <= deployCap) {
    return { units, removedUnits: [], goldGained: 0 };
  }

  const excessCount = board.length - deployCap;
  const sorted = [...board].sort((a, b) => {
    const valA = getUnitSellValue(a);
    const valB = getUnitSellValue(b);
    return valA - valB;
  });
  const removedUnits = sorted.slice(0, excessCount);
  const removedIds = new Set(removedUnits.map((u) => u.uid));
  const goldGained = removedUnits.reduce((sum, u) => sum + getUnitSellValue(u), 0);

  return {
    units: units.filter((u) => !removedIds.has(u.uid)),
    removedUnits,
    goldGained,
  };
}

export function createRandomSummonedTower(roleOverride?: RoleId): SummonedTower {
  const roleIds = Object.keys(ROLES) as RoleId[];
  const role =
    roleOverride ?? roleIds[Math.floor(Math.random() * roleIds.length)] ?? 'marksman';
  return {
    id: createUnitUid('twr'),
    role,
    row: BOARD_ROWS - 1,
    col: BOARD_COLS - 1,
  };
}

export function getTowerPositions(
  towers: SummonedTower[],
  units: Array<{ row: number; col: number }>,
  team: UnitTeam = 'player'
): Array<{ tower: SummonedTower; row: number; col: number }> {
  const occupied = new Set(units.map((u) => `${u.row},${u.col}`));
  const minRow = team === 'player' ? PLAYER_ZONE_MIN_ROW : 0;
  const maxRow = team === 'player' ? BOARD_ROWS - 1 : ENEMY_ZONE_MAX_ROW;
  const result: Array<{ tower: SummonedTower; row: number; col: number }> = [];

  for (const tw of towers) {
    const desiredRow =
      team === 'player' ? Math.min(maxRow, Math.max(minRow, tw.row)) : 0;
    const desiredCol =
      team === 'player'
        ? Math.min(BOARD_COLS - 1, Math.max(0, tw.col))
        : BOARD_COLS - 1;

    if (!occupied.has(`${desiredRow},${desiredCol}`)) {
      occupied.add(`${desiredRow},${desiredCol}`);
      result.push({ tower: tw, row: desiredRow, col: desiredCol });
      continue;
    }

    let bestCell: { row: number; col: number; dist: number } | null = null;
    for (let r = minRow; r <= maxRow; r++) {
      for (let c = 0; c < BOARD_COLS; c++) {
        if (!occupied.has(`${r},${c}`)) {
          const dist = Math.hypot(r - desiredRow, c - desiredCol);
          if (
            !bestCell ||
            dist < bestCell.dist ||
            (Math.abs(dist - bestCell.dist) < 0.001 &&
              (r > bestCell.row || (r === bestCell.row && c > bestCell.col)))
          ) {
            bestCell = { row: r, col: c, dist };
          }
        }
      }
    }
    if (bestCell) {
      occupied.add(`${bestCell.row},${bestCell.col}`);
      result.push({ tower: tw, row: bestCell.row, col: bestCell.col });
    }
  }
  return result;
}

export function getActiveCountsForUnits(
  units: Array<{ heroId: HeroId }>,
  towers: SummonedTower[] = [],
  bonusFactions: FactionId[] = []
): {
  factions: Partial<Record<FactionId, number>>;
  roles: Partial<Record<RoleId, number>>;
} {
  const uniqueHeroes = new Set<HeroId>(units.map((u) => u.heroId));
  const factions: Partial<Record<FactionId, number>> = {};
  const roles: Partial<Record<RoleId, number>> = {};

  for (const hid of uniqueHeroes) {
    const def = HERO_BY_ID[hid];
    if (!def) continue;
    for (const fid of getHeroFactions(def)) {
      factions[fid] = (factions[fid] ?? 0) + 1;
    }
    for (const rid of getHeroRoles(def)) {
      roles[rid] = (roles[rid] ?? 0) + 1;
    }
  }

  for (const tw of towers) {
    if (tw.faction) {
      factions[tw.faction] = (factions[tw.faction] ?? 0) + 1;
    }
    roles[tw.role] = (roles[tw.role] ?? 0) + 1;
  }

  for (const bf of bonusFactions) {
    factions[bf] = (factions[bf] ?? 0) + 1;
  }

  return { factions, roles };
}

export function computeSynergies(
  boardUnits: Array<{ heroId: HeroId }>,
  language: Language,
  towers: SummonedTower[] = [],
  bonusFactions: FactionId[] = []
): ActiveSynergy[] {
  const { factions, roles } = getActiveCountsForUnits(boardUnits, towers, bonusFactions);
  const list: ActiveSynergy[] = [];

  for (const fid of Object.keys(factions) as FactionId[]) {
    const count = factions[fid] ?? 0;
    if (count <= 0) continue;
    const def = FACTIONS[fid];
    const thresholds = def.thresholds;
    let tier = 0;
    for (const th of thresholds) {
      if (count >= th) tier = th;
    }
    const nextThreshold = thresholds.find((t) => count < t) ?? null;
    const activeText =
      tier >= 3 && def.desc3
        ? language === 'en'
          ? def.desc3En ?? def.desc2En
          : def.desc3
        : language === 'en'
          ? def.desc2En
          : def.desc2;

    list.push({
      id: `f_${fid}`,
      kind: 'faction',
      name: def.name,
      count,
      maxCount: def.maxThreshold,
      thresholds,
      nextThreshold,
      tier,
      activeText,
    });
  }

  for (const rid of Object.keys(roles) as RoleId[]) {
    const count = roles[rid] ?? 0;
    if (count <= 0) continue;
    const def = ROLES[rid];
    let tier = 0;
    for (const th of def.thresholds) {
      if (count >= th) tier = th;
    }
    const nextThreshold = def.thresholds.find((t) => count < t) ?? null;
    const activeText =
      tier >= 4
        ? language === 'en'
          ? def.descHighEn
          : def.descHigh
        : language === 'en'
          ? def.descLowEn
          : def.descLow;

    list.push({
      id: `r_${rid}`,
      kind: 'role',
      name: def.name,
      count,
      maxCount: def.maxThreshold,
      thresholds: def.thresholds,
      nextThreshold,
      tier,
      activeText,
    });
  }

  return list.sort((a, b) => {
    const aActive = a.tier > 0 ? 1 : 0;
    const bActive = b.tier > 0 ? 1 : 0;
    if (aActive !== bActive) return bActive - aActive;
    if (b.tier !== a.tier) return b.tier - a.tier;
    if (b.count !== a.count) return b.count - a.count;
    return a.name.localeCompare(b.name);
  });
}

function getStarMultiplier(star: StarLevel): { hp: number; atk: number } {
  if (star === 3) return { hp: 2.85, atk: 2.55 };
  if (star === 2) return { hp: 1.72, atk: 1.6 };
  return { hp: 1, atk: 1 };
}

export function previewUnitCombatStats(
  unit: OwnedUnit,
  factions: Partial<Record<FactionId, number>>,
  roles: Partial<Record<RoleId, number>>,
  buffs: TeamPermanentBuffs,
  creepBuffs: TeamCreepBuffs,
  commanderId: CommanderId
) {
  const def = HERO_BY_ID[unit.heroId];
  const starMult = getStarMultiplier(unit.star);
  const cmdFx = getCommanderEffects(commanderId);

  let flatHp = 0;
  let atkPct = buffs.atkPct + creepBuffs.atkPct + cmdFx.atkPct;
  let hpPct = buffs.hpPct + creepBuffs.hpPct + cmdFx.hpPct;
  let shield = buffs.flatShield + cmdFx.flatShield;

  const rimbaCount = factions.rim_rimba ?? 0;
  if (heroHasFaction(def, 'rim_rimba') && rimbaCount >= 2) {
    flatHp += rimbaCount >= 3 ? 320 : 160;
  }
  const baraCount = factions.bara_senja ?? 0;
  if (heroHasFaction(def, 'bara_senja') && baraCount >= 2) {
    atkPct += baraCount >= 3 ? 0.36 : 0.18;
  }
  const karangCount = factions.karang_batu ?? 0;
  if (heroHasFaction(def, 'karang_batu') && karangCount >= 2) {
    shield += karangCount >= 3 ? 320 : 150;
  }
  if ((factions.kilau_fajar ?? 0) >= 2) {
    atkPct += 0.24;
  }

  const bruiserCount = roles.bruiser ?? 0;
  if (heroHasRole(def, 'bruiser') && bruiserCount >= 2) {
    flatHp += bruiserCount >= 4 ? 320 : 140;
    atkPct += bruiserCount >= 4 ? 0.28 : 0.14;
  }
  const swordCount = roles.swordsman ?? 0;
  if (heroHasRole(def, 'swordsman') && swordCount >= 2) {
    atkPct += swordCount >= 4 ? 0.42 : 0.2;
  }
  const mmCount = roles.marksman ?? 0;
  if (heroHasRole(def, 'marksman') && mmCount >= 2) {
    atkPct += mmCount >= 4 ? 0.38 : 0.18;
  }

  const maxHp = Math.round((def.baseHp * starMult.hp + flatHp) * (1 + hpPct));
  const atk = Math.round(
    def.baseAtk * starMult.atk * (1 + atkPct) * (1 + cmdFx.skillDmgPct * 0.25)
  );

  return { maxHp, atk, shield };
}

export function createBattleUnitsFromTeam(
  units: Array<{ uid: string; heroId: HeroId; star: StarLevel; row: number; col: number }>,
  team: UnitTeam,
  buffs: TeamPermanentBuffs,
  creepBuffs?: TeamCreepBuffs,
  towers: SummonedTower[] = [],
  commanderId?: CommanderId,
  targetPriority: TargetPriorityMode = 'nearest',
  bonusFactions: FactionId[] = []
): BattleUnit[] {
  const safeCreep: TeamCreepBuffs = creepBuffs ?? {
    atkPct: 0,
    hpPct: 0,
    defPct: 0,
    atkSpeedPct: 0,
    commanderRegenPerRound: 0,
    commanderGoldPerRound: 0,
  };
  const { factions, roles } = getActiveCountsForUnits(units, towers, bonusFactions);
  const cmdFx = commanderId
    ? getCommanderEffects(commanderId)
    : {
        atkPct: 0,
        atkSpeedPct: 0,
        hpPct: 0,
        flatShield: 0,
        skillDmgPct: 0,
        startingGold: 0,
        roundGoldBonus: 0,
      };

  const result: BattleUnit[] = [];

  for (const u of units) {
    const def = HERO_BY_ID[u.heroId];
    if (!def) continue;
    const starMult = getStarMultiplier(u.star);

    let flatHp = 0;
    let atkPct = buffs.atkPct + safeCreep.atkPct + cmdFx.atkPct;
    let hpPct = buffs.hpPct + safeCreep.hpPct + cmdFx.hpPct;
    let shield = buffs.flatShield + cmdFx.flatShield;
    let range = def.range;
    let cd = def.attackCooldownTicks;
    let dodgeChance = 0;
    let dmgReduction = safeCreep.defPct;
    let critChance = 0.08;
    let lifesteal = 0;
    let bonusManaPerHit = 0;
    let healPowerPct = 0;
    let aoeSplashRatio: number | undefined;
    let skillDmgPct = 0;

    const rimbaCount = factions.rim_rimba ?? 0;
    const rimbaTier = heroHasFaction(def, 'rim_rimba')
      ? rimbaCount >= 3
        ? 3
        : rimbaCount >= 2
          ? 2
          : 0
      : 0;
    if (rimbaTier >= 2) {
      flatHp += rimbaTier >= 3 ? 320 : 160;
    }
    const baraCount = factions.bara_senja ?? 0;
    if (heroHasFaction(def, 'bara_senja') && baraCount >= 2) {
      atkPct += baraCount >= 3 ? 0.36 : 0.18;
    }
    const windCount = factions.bayu_angin ?? 0;
    if (heroHasFaction(def, 'bayu_angin') && windCount >= 2) {
      cd = Math.max(1, cd - 1);
      dodgeChance += windCount >= 3 ? 0.26 : 0.12;
    }
    const karangCount = factions.karang_batu ?? 0;
    if (heroHasFaction(def, 'karang_batu') && karangCount >= 2) {
      shield += karangCount >= 3 ? 320 : 150;
    }
    const taringCount = factions.taring_liar ?? 0;
    if (heroHasFaction(def, 'taring_liar') && taringCount >= 2) {
      critChance += taringCount >= 3 ? 0.32 : 0.15;
      lifesteal += taringCount >= 3 ? 0.22 : 0.1;
    }
    const embunCount = factions.embunnusa ?? 0;
    if (heroHasFaction(def, 'embunnusa') && embunCount >= 2) {
      bonusManaPerHit += embunCount >= 3 ? 18 : 10;
      healPowerPct += embunCount >= 3 ? 0.26 : 0.12;
    }
    if ((factions.kilau_fajar ?? 0) >= 2) {
      atkPct += 0.24;
      critChance += 0.16;
    }

    const defCount = roles.defender ?? 0;
    if (defCount >= 4) {
      dmgReduction += 0.25;
    } else if (defCount >= 2 && heroHasRole(def, 'defender')) {
      dmgReduction += 0.12;
    }

    const bruiserCount = roles.bruiser ?? 0;
    if (heroHasRole(def, 'bruiser') && bruiserCount >= 2) {
      flatHp += bruiserCount >= 4 ? 320 : 140;
      atkPct += bruiserCount >= 4 ? 0.28 : 0.14;
    }
    const swordCount = roles.swordsman ?? 0;
    if (heroHasRole(def, 'swordsman') && swordCount >= 2) {
      atkPct += swordCount >= 4 ? 0.42 : 0.2;
      if (swordCount >= 4) lifesteal += 0.14;
    }
    const mmCount = roles.marksman ?? 0;
    if (heroHasRole(def, 'marksman') && mmCount >= 2) {
      atkPct += mmCount >= 4 ? 0.38 : 0.18;
      range += 1;
      if (mmCount >= 4) critChance += 0.18;
    }
    const mageCount = roles.mage ?? 0;
    if (heroHasRole(def, 'mage') && mageCount >= 2) {
      aoeSplashRatio = mageCount >= 4 ? 0.75 : 0.45;
      if (mageCount >= 4) skillDmgPct += 0.25;
    }
    const asnCount = roles.assassin ?? 0;
    if (heroHasRole(def, 'assassin') && asnCount >= 2) {
      critChance += asnCount >= 4 ? 0.4 : 0.22;
      if (asnCount >= 4) dodgeChance += 0.16;
    }

    const summonerCount = factions.summoner ?? 0;
    const summonerTier = heroHasFaction(def, 'summoner')
      ? summonerCount >= 3
        ? 3
        : summonerCount >= 2
          ? 2
          : 0
      : 0;

    const totalSpeedBonus = safeCreep.atkSpeedPct + cmdFx.atkSpeedPct;
    const adjustedCd = Math.max(1, Math.round(cd / (1 + totalSpeedBonus)));
    const maxHp = Math.round((def.baseHp * starMult.hp + flatHp) * (1 + hpPct));
    const atk = Math.round(
      def.baseAtk * starMult.atk * (1 + atkPct) * (1 + cmdFx.skillDmgPct * 0.25)
    );

    result.push({
      uid: u.uid,
      heroId: u.heroId,
      team,
      star: u.star,
      row: u.row,
      col: u.col,
      maxHp,
      currentHp: maxHp,
      shield,
      atk,
      range,
      attackCooldownTicks: adjustedCd,
      cooldownLeft: 0,
      mana: 15,
      manaMax: def.combatKit.manaMax,
      dodgeChance: Math.min(0.48, dodgeChance),
      dmgReduction: Math.min(0.6, dmgReduction),
      critChance: Math.min(0.75, critChance),
      lifesteal: Math.min(0.45, lifesteal),
      bonusManaPerHit,
      healPowerPct,
      aoeSplashRatio,
      skillDmgPct,
      rimbaTier,
      summonerTier,
      basicAttackCounter: 0,
      targetPriority,
      customFactions: getHeroFactions(def),
      customRoles: getHeroRoles(def),
    });
  }

  // Attach Archer Tower(s) (1 Role trait, full-arena range)
  const placedTowers = getTowerPositions(towers, units, team);
  for (const pt of placedTowers) {
    result.push({
      uid: pt.tower.id,
      heroId: 'falcon',
      team,
      star: 2,
      row: pt.row,
      col: pt.col,
      maxHp: ARCHER_TOWER_STATS.maxHp,
      currentHp: ARCHER_TOWER_STATS.maxHp,
      shield: ARCHER_TOWER_STATS.shield,
      atk: ARCHER_TOWER_STATS.atk,
      range: Math.max(BOARD_ROWS, BOARD_COLS) * 2,
      attackCooldownTicks: ARCHER_TOWER_STATS.attackCooldownTicks,
      cooldownLeft: 0,
      mana: 0,
      manaMax: 100,
      dodgeChance: 0,
      dmgReduction: Math.min(0.6, ARCHER_TOWER_STATS.dmgReduction + safeCreep.defPct),
      critChance: ARCHER_TOWER_STATS.critChance,
      lifesteal: 0,
      specialKind: 'archer_tower',
      customName: 'Tower',
      customFactions: pt.tower.faction ? [pt.tower.faction] : [],
      customRoles: [pt.tower.role],
      targetPriority,
    });
  }

  return result;
}

export function generateBotArmy(
  round: number,
  botIndex: number
): Array<{ uid: string; heroId: HeroId; star: StarLevel; row: number; col: number }> {
  const count = Math.min(MAX_DEPLOY_CAP, Math.max(2, Math.floor((round + 3) / 2)));
  const starLevel: StarLevel = round >= 11 ? 3 : round >= 5 ? 2 : 1;
  const slots: Array<{ row: number; col: number }> = [
    { row: 2, col: 3 },
    { row: 2, col: 2 },
    { row: 2, col: 4 },
    { row: 1, col: 5 },
    { row: 1, col: 1 },
    { row: 0, col: 3 },
    { row: 0, col: 5 },
    { row: 0, col: 1 },
    { row: 2, col: 0 },
  ];

  const pool = HERO_ROSTER.filter((h) => (round <= 3 ? h.cost <= 2 : true));
  const army: Array<{
    uid: string;
    heroId: HeroId;
    star: StarLevel;
    row: number;
    col: number;
  }> = [];

  for (let i = 0; i < count; i++) {
    const hero = pool[(round * 3 + botIndex * 5 + i * 2) % pool.length];
    const star: StarLevel =
      i === 0 && round >= 6 ? (Math.min(3, starLevel) as StarLevel) : i <= 1 && round >= 4 ? 2 : 1;
    const pos = slots[i % slots.length];
    army.push({
      uid: `bot_${botIndex}_${round}_${i}`,
      heroId: hero.id,
      star,
      row: pos.row,
      col: pos.col,
    });
  }
  return army;
}

export function createBotVsBotBattleUnits(
  round: number,
  botAIndex: number,
  botBIndex: number,
  botATower?: SummonedTower,
  botBTower?: SummonedTower
): BattleUnit[] {
  const botScaling: TeamPermanentBuffs = {
    hpPct: Math.max(0, (round - 2) * 0.04),
    atkPct: Math.max(0, (round - 2) * 0.03),
    flatShield: 0,
  };
  const armyA = generateBotArmy(round, Math.max(0, botAIndex)).map((u) => ({
    uid: `simA_${u.uid}`,
    heroId: u.heroId,
    star: u.star,
    row: BOARD_ROWS - 1 - u.row,
    col: BOARD_COLS - 1 - u.col,
  }));
  const armyB = generateBotArmy(round, Math.max(0, botBIndex)).map((u) => ({
    uid: `simB_${u.uid}`,
    heroId: u.heroId,
    star: u.star,
    row: u.row,
    col: u.col,
  }));
  const towersA: SummonedTower[] =
    round >= 10 && botATower
      ? [
          {
            ...botATower,
            id: `simA_${botATower.id}`,
            row: BOARD_ROWS - 1 - botATower.row,
            col: BOARD_COLS - 1 - botATower.col,
          },
        ]
      : [];
  const towersB: SummonedTower[] =
    round >= 10 && botBTower
      ? [
          {
            ...botBTower,
            id: `simB_${botBTower.id}`,
          },
        ]
      : [];

  const unitsA = createBattleUnitsFromTeam(
    armyA,
    'player',
    botScaling,
    undefined,
    towersA
  );
  const unitsB = createBattleUnitsFromTeam(
    armyB,
    'bot',
    botScaling,
    undefined,
    towersB
  );
  return [...unitsA, ...unitsB];
}

export function computeBattleDamageFromUnits(
  finalUnits: BattleUnit[],
  winnerTeam: UnitTeam
): number {
  const survivingValue = finalUnits
    .filter((u) => u.team === winnerTeam && u.currentHp > 0 && !u.isSummonedMinion)
    .reduce((sum, u) => sum + (HERO_BY_ID[u.heroId]?.cost ?? 1) * u.star, 0);
  return Math.max(3, survivingValue);
}

export function generateCreepWave(
  kind: CreepRoundKind,
  round: number,
  language: Language
): BattleUnit[] {
  const scale = 1 + Math.max(0, round - 1) * 0.14;
  if (kind === 'boss') {
    return [
      {
        uid: `boss_${round}`,
        heroId: 'golem',
        team: 'bot',
        star: 3,
        row: 1,
        col: 3,
        maxHp: 2650,
        currentHp: 2650,
        shield: 420,
        atk: 128,
        range: 2,
        attackCooldownTicks: 3,
        cooldownLeft: 0,
        mana: 0,
        manaMax: 999,
        dodgeChance: 0.05,
        dmgReduction: 0.18,
        critChance: 0.2,
        lifesteal: 0,
        specialKind: 'creep_boss',
        customName: language === 'en' ? 'Great Monster' : 'Monster Besar',
        isBoss: true,
      },
      {
        uid: `boss_twr_${round}`,
        heroId: 'falcon',
        team: 'bot',
        star: 2,
        row: 0,
        col: 5,
        maxHp: 1150,
        currentHp: 1150,
        shield: 150,
        atk: 88,
        range: Math.max(BOARD_ROWS, BOARD_COLS) * 2,
        attackCooldownTicks: 3,
        cooldownLeft: 0,
        mana: 0,
        manaMax: 999,
        dodgeChance: 0,
        dmgReduction: 0.12,
        critChance: 0.15,
        lifesteal: 0,
        specialKind: 'archer_tower',
        customName: 'Tower',
      },
    ];
  }
  if (kind === 'mid_monster') {
    return [
      {
        uid: `mid_mon_${round}`,
        heroId: 'golem',
        team: 'bot',
        star: 2,
        row: 1,
        col: 3,
        maxHp: 1650,
        currentHp: 1650,
        shield: 220,
        atk: 92,
        range: 2,
        attackCooldownTicks: 3,
        cooldownLeft: 0,
        mana: 0,
        manaMax: 999,
        dodgeChance: 0.05,
        dmgReduction: 0.14,
        critChance: 0.12,
        lifesteal: 0,
        specialKind: 'creep_boar',
        customName: language === 'en' ? 'Medium Monster' : 'Monster Sedang',
        isBoss: true,
      },
      {
        uid: `mid_mon_guard_${round}`,
        heroId: 'turtle',
        team: 'bot',
        star: 2,
        row: 2,
        col: 5,
        maxHp: 820,
        currentHp: 820,
        shield: 120,
        atk: 64,
        range: 1,
        attackCooldownTicks: 3,
        cooldownLeft: 0,
        mana: 0,
        manaMax: 999,
        dodgeChance: 0,
        dmgReduction: 0.1,
        critChance: 0.08,
        lifesteal: 0,
        specialKind: 'creep_imp',
        customName: language === 'en' ? 'Warden' : 'Penjaga',
      },
    ];
  }
  if (kind === 'mid_gold_hp') {
    return [
      {
        uid: `mid_1_${round}`,
        heroId: 'badger',
        team: 'bot',
        star: 1,
        row: 2,
        col: 2,
        maxHp: Math.round(460 * scale),
        currentHp: Math.round(460 * scale),
        shield: 0,
        atk: Math.round(34 * scale),
        range: 1,
        attackCooldownTicks: 3,
        cooldownLeft: 0,
        mana: 0,
        manaMax: 999,
        dodgeChance: 0,
        dmgReduction: 0,
        critChance: 0.05,
        lifesteal: 0,
        specialKind: 'creep_boar',
        customName: language === 'en' ? 'Boar' : 'Penjaga',
      },
      {
        uid: `mid_2_${round}`,
        heroId: 'gorilla',
        team: 'bot',
        star: 1,
        row: 2,
        col: 4,
        maxHp: Math.round(460 * scale),
        currentHp: Math.round(460 * scale),
        shield: 0,
        atk: Math.round(34 * scale),
        range: 1,
        attackCooldownTicks: 3,
        cooldownLeft: 0,
        mana: 0,
        manaMax: 999,
        dodgeChance: 0,
        dmgReduction: 0,
        critChance: 0.05,
        lifesteal: 0,
        specialKind: 'creep_imp',
        customName: 'Imp',
      },
    ];
  }

  return [
    {
      uid: `imp_1_${round}`,
      heroId: 'badger',
      team: 'bot',
      star: 1,
      row: 2,
      col: 2,
      maxHp: Math.round(280 * scale),
      currentHp: Math.round(280 * scale),
      shield: 0,
      atk: Math.round(24 * scale),
      range: 1,
      attackCooldownTicks: 3,
      cooldownLeft: 0,
      mana: 0,
      manaMax: 999,
      dodgeChance: 0,
      dmgReduction: 0,
      critChance: 0,
      lifesteal: 0,
      specialKind: 'creep_imp',
      customName: 'Imp',
    },
    {
      uid: `imp_2_${round}`,
      heroId: 'badger',
      team: 'bot',
      star: 1,
      row: 2,
      col: 4,
      maxHp: Math.round(280 * scale),
      currentHp: Math.round(280 * scale),
      shield: 0,
      atk: Math.round(24 * scale),
      range: 1,
      attackCooldownTicks: 3,
      cooldownLeft: 0,
      mana: 0,
      manaMax: 999,
      dodgeChance: 0,
      dmgReduction: 0,
      critChance: 0,
      lifesteal: 0,
      specialKind: 'creep_imp',
      customName: 'Imp',
    },
  ];
}

function manhattan(a: { row: number; col: number }, b: { row: number; col: number }) {
  return Math.abs(a.row - b.row) + Math.abs(a.col - b.col);
}

const MOVE_DIRS: ReadonlyArray<readonly [number, number]> = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
];

function findEmptySpawnCell(
  allUnits: BattleUnit[],
  origin: { row: number; col: number }
): { row: number; col: number } | null {
  const occupied = new Set(
    allUnits.filter((u) => u.currentHp > 0).map((u) => `${u.row},${u.col}`)
  );
  const visited = new Set<string>([`${origin.row},${origin.col}`]);
  const queue: Array<{ row: number; col: number }> = [
    { row: origin.row, col: origin.col },
  ];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const [dr, dc] of MOVE_DIRS) {
      const nr = cur.row + dr;
      const nc = cur.col + dc;
      if (nr < 0 || nr >= BOARD_ROWS || nc < 0 || nc >= BOARD_COLS) continue;
      const key = `${nr},${nc}`;
      if (visited.has(key)) continue;
      visited.add(key);
      if (!occupied.has(key)) {
        return { row: nr, col: nc };
      }
      queue.push({ row: nr, col: nc });
    }
  }
  return null;
}

function findNextStepToward(
  unit: BattleUnit,
  target: BattleUnit,
  enemies: BattleUnit[],
  allUnits: BattleUnit[],
  effectiveRange: number
): { row: number; col: number } | null {
  const occupied = new Set(
    allUnits
      .filter((o) => o.currentHp > 0 && o.uid !== unit.uid)
      .map((o) => `${o.row},${o.col}`)
  );

  // BFS for the shortest unobstructed path to any tile within range of the preferred target
  // (or any living enemy if the preferred target is completely surrounded).
  const isGoal = (r: number, c: number, goalEnemies: BattleUnit[]) =>
    goalEnemies.some((e) => Math.abs(r - e.row) + Math.abs(c - e.col) <= effectiveRange);

  const runBfs = (goalEnemies: BattleUnit[]): { row: number; col: number } | null => {
    const startKey = `${unit.row},${unit.col}`;
    const visited = new Set<string>([startKey]);
    const queue: Array<{
      row: number;
      col: number;
      firstStep: { row: number; col: number } | null;
    }> = [{ row: unit.row, col: unit.col, firstStep: null }];

    while (queue.length > 0) {
      const cur = queue.shift()!;
      if (cur.firstStep && isGoal(cur.row, cur.col, goalEnemies)) {
        return cur.firstStep;
      }
      for (const [dr, dc] of MOVE_DIRS) {
        const nr = cur.row + dr;
        const nc = cur.col + dc;
        if (nr < 0 || nr >= BOARD_ROWS || nc < 0 || nc >= BOARD_COLS) continue;
        const key = `${nr},${nc}`;
        if (visited.has(key) || occupied.has(key)) continue;
        visited.add(key);
        queue.push({
          row: nr,
          col: nc,
          firstStep: cur.firstStep ?? { row: nr, col: nc },
        });
      }
    }
    return null;
  };

  const preferredStep = runBfs([target]);
  if (preferredStep) return preferredStep;

  const anyEnemyStep = runBfs(enemies);
  if (anyEnemyStep) return anyEnemyStep;

  // Final fallback: pick any open neighboring tile that reduces distance to the closest living enemy
  let bestCell: { row: number; col: number } | null = null;
  let bestDist = Infinity;
  for (const [dr, dc] of MOVE_DIRS) {
    const nr = unit.row + dr;
    const nc = unit.col + dc;
    if (nr < 0 || nr >= BOARD_ROWS || nc < 0 || nc >= BOARD_COLS) continue;
    if (occupied.has(`${nr},${nc}`)) continue;
    const d = Math.min(...enemies.map((e) => Math.abs(nr - e.row) + Math.abs(nc - e.col)));
    if (d < bestDist) {
      bestDist = d;
      bestCell = { row: nr, col: nc };
    }
  }
  return bestCell;
}

export function stepBattleTick(
  prevUnits: BattleUnit[],
  tickNum: number,
  language: Language,
  rng: () => number = Math.random
): {
  units: BattleUnit[];
  popups: FloatingCombatPopup[];
  effects: CombatVisualEffect[];
  sfxEvents: SfxKind[];
  winner: UnitTeam | null;
} {
  const units: BattleUnit[] = prevUnits.map((u) => ({
    ...u,
    isHitFlash: false,
  }));
  const spawnedUnits: BattleUnit[] = [];
  const popups: FloatingCombatPopup[] = [];
  const effects: CombatVisualEffect[] = [];
  const sfxEvents: SfxKind[] = [];

  const applyDamage = (target: BattleUnit, rawDmg: number, isCrit: boolean, isSkill: boolean) => {
    if (target.currentHp <= 0) return 0;
    if (!isSkill && rng() < target.dodgeChance) {
      popups.push({
        id: `pop_${tickNum}_${createUnitUid('d')}`,
        row: target.row,
        col: target.col,
        text: language === 'en' ? 'MISS' : 'HINDAR',
        tone: 'dodge',
      });
      return 0;
    }

    let dmg = Math.max(8, Math.round(rawDmg * (1 - target.dmgReduction)));
    if (target.shield > 0) {
      const absorbed = Math.min(target.shield, dmg);
      target.shield -= absorbed;
      dmg -= absorbed;
    }
    target.currentHp = Math.max(0, target.currentHp - dmg);
    target.isHitFlash = true;

    popups.push({
      id: `pop_${tickNum}_${createUnitUid('h')}`,
      row: target.row,
      col: target.col,
      text: isCrit ? `${Math.round(rawDmg)}!` : `-${Math.max(1, Math.round(rawDmg * (1 - target.dmgReduction)))}`,
      tone: isCrit ? 'crit' : isSkill ? 'arcane' : 'damage',
    });
    return Math.round(rawDmg * (1 - target.dmgReduction));
  };

  for (const unit of units) {
    if (unit.currentHp <= 0) continue;

    // Summoned minions strictly depend on their parent unit; purge immediately if parent is KO
    if (unit.isSummonedMinion) {
      const parentAlive =
        Boolean(unit.parentUid) &&
        units.some(
          (p) => p.uid === unit.parentUid && p.currentHp > 0 && !p.isSummonedMinion
        );
      if (!parentAlive) {
        unit.currentHp = 0;
        continue;
      }
    }

    // Gentle Rimba regen every 3 ticks (18 at 2/3, 32 at 3/3; never applies to summoned minions)
    const canRimbaRegen =
      typeof unit.rimbaTier === 'number'
        ? unit.rimbaTier >= 2
        : Boolean(unit.customFactions?.includes('rim_rimba'));
    if (
      tickNum % 3 === 0 &&
      !unit.isSummonedMinion &&
      canRimbaRegen &&
      unit.currentHp < unit.maxHp
    ) {
      const heal = (unit.rimbaTier ?? 0) >= 3 ? 32 : 18;
      unit.currentHp = Math.min(unit.maxHp, unit.currentHp + heal);
      popups.push({
        id: `pop_${tickNum}_${createUnitUid('r')}`,
        row: unit.row,
        col: unit.col,
        text: `+${heal}`,
        tone: 'heal',
      });
    }

    if (unit.cooldownLeft > 0) {
      unit.cooldownLeft -= 1;
      continue;
    }

    const activeAll = [...units, ...spawnedUnits];
    const enemies = activeAll.filter((e) => e.team !== unit.team && e.currentHp > 0);
    if (enemies.length === 0) break;

    const isTower = unit.specialKind === 'archer_tower';
    const effectiveRange = isTower ? Math.max(BOARD_ROWS, BOARD_COLS) * 2 : Math.max(1, unit.range);

    const pickPreferred = (pool: BattleUnit[]): BattleUnit => {
      if (unit.targetPriority === 'lowest_hp') {
        return [...pool].sort(
          (a, b) => a.currentHp - b.currentHp || manhattan(unit, a) - manhattan(unit, b)
        )[0];
      }
      return [...pool].sort(
        (a, b) => manhattan(unit, a) - manhattan(unit, b) || a.currentHp - b.currentHp
      )[0];
    };

    let target = pickPreferred(enemies);
    const inRangeEnemies = isTower
      ? enemies
      : enemies.filter((e) => manhattan(unit, e) <= effectiveRange);

    if (manhattan(unit, target) > effectiveRange && inRangeEnemies.length > 0) {
      // Attack an enemy already inside range instead of idling/walking past them
      target = pickPreferred(inRangeEnemies);
    }

    if (!isTower && manhattan(unit, target) > effectiveRange) {
      const nextStep = findNextStepToward(unit, target, enemies, activeAll, effectiveRange);
      if (nextStep) {
        unit.row = nextStep.row;
        unit.col = nextStep.col;
      }
      // Ready to step again or strike immediately on the very next tick once in range
      unit.cooldownLeft = 0;
      continue;
    }

    const def = HERO_BY_ID[unit.heroId];
    const castSkill =
      !unit.isSummonedMinion &&
      unit.specialKind !== 'archer_tower' &&
      !unit.specialKind?.startsWith('creep_') &&
      unit.mana >= unit.manaMax;

    if (castSkill && def) {
      unit.mana = 0;
      const kit = def.combatKit;
      const skillDmg = unit.atk * kit.skillMultiplier * (1 + (unit.skillDmgPct ?? 0));
      sfxEvents.push('skill');

      if (kit.effectKind === 'shield_self') {
        const gain = Math.round(145 * (unit.star === 3 ? 1.8 : unit.star === 2 ? 1.35 : 1));
        unit.shield += gain;
        popups.push({
          id: `pop_${tickNum}_${createUnitUid('s')}`,
          row: unit.row,
          col: unit.col,
          text: `+${gain}`,
          tone: 'shield',
        });
      } else if (kit.effectKind === 'heal_self') {
        const heal = Math.round(
          130 *
            (unit.star === 3 ? 1.7 : unit.star === 2 ? 1.3 : 1) *
            (1 + (unit.healPowerPct ?? 0))
        );
        unit.currentHp = Math.min(unit.maxHp, unit.currentHp + heal);
        popups.push({
          id: `pop_${tickNum}_${createUnitUid('hl')}`,
          row: unit.row,
          col: unit.col,
          text: `+${heal}`,
          tone: 'heal',
        });
      }

      const isAoe = Boolean(kit.isAoe || kit.effectKind === 'aoe');
      if (isAoe) {
        effects.push({
          id: `fx_${tickNum}_${createUnitUid('aoe')}`,
          kind: 'aoe_splash',
          fromRow: unit.row,
          fromCol: unit.col,
          toRow: target.row,
          toCol: target.col,
          accentHex: def.accentHex,
        });
        applyDamage(target, skillDmg, false, true);
        for (const other of enemies) {
          if (other.uid !== target.uid && manhattan(other, target) <= 1) {
            applyDamage(other, skillDmg * (unit.aoeSplashRatio ?? 0.55), false, true);
          }
        }
      } else {
        const isCritSkill = kit.effectKind === 'crit_strike';
        effects.push({
          id: `fx_${tickNum}_${createUnitUid('sk')}`,
          kind: 'skill',
          fromRow: unit.row,
          fromCol: unit.col,
          toRow: target.row,
          toCol: target.col,
          accentHex: def.accentHex,
        });
        applyDamage(target, skillDmg, isCritSkill, true);
      }
    } else {
      const isCrit = rng() < unit.critChance;
      const dmg = unit.atk * (isCrit ? 1.55 : 1);
      const dealt = applyDamage(target, dmg, isCrit, false);
      sfxEvents.push('hit');

      if (dealt > 0 && unit.lifesteal > 0 && unit.currentHp < unit.maxHp) {
        unit.currentHp = Math.min(unit.maxHp, unit.currentHp + Math.round(dealt * unit.lifesteal));
      }

      unit.mana = Math.min(unit.manaMax, unit.mana + 18 + (unit.bonusManaPerHit ?? 0));
      effects.push({
        id: `fx_${tickNum}_${createUnitUid('ba')}`,
        kind: 'basic',
        fromRow: unit.row,
        fromCol: unit.col,
        toRow: target.row,
        toCol: target.col,
        accentHex:
          unit.specialKind === 'archer_tower'
            ? '#F59E0B'
            : unit.team === 'player'
              ? '#10B981'
              : '#EF4444',
      });

      // Summoner trigger: every 4 basic attacks when 2/3 or 3/3 Summoner synergy is active.
      // 2/3 = 20% parent stats (2★ = 40%); 3/3 = 25% parent stats (2★ = 50%).
      // Summoned minions inherit strictly from their parent unit only (zero global/team/tower/creep modifiers).
      if (
        !unit.isSummonedMinion &&
        def?.combatKit.effectKind === 'summon' &&
        def.combatKit.summonKind &&
        (unit.summonerTier ?? 0) >= 2
      ) {
        const nextHits = (unit.basicAttackCounter ?? 0) + 1;
        if (nextHits >= 4) {
          unit.basicAttackCounter = 0;
          const summonKind = def.combatKit.summonKind;
          const inheritRatio = (unit.summonerTier ?? 0) >= 3 ? 0.25 : 0.2;
          const inheritedHp1 = Math.max(1, Math.round(unit.maxHp * inheritRatio));
          const inheritedAtk1 = Math.max(1, Math.round(unit.atk * inheritRatio));

          const sameOneStar = [...units, ...spawnedUnits].filter(
            (m) =>
              m.team === unit.team &&
              m.isSummonedMinion &&
              m.parentUid === unit.uid &&
              m.specialKind === summonKind &&
              m.star === 1 &&
              m.currentHp > 0
          );

          if (sameOneStar.length >= 2) {
            // 3rd identical 1-star small monster triggered: auto-merge into 1× 2-star minion (double inherited stats)
            const keeper = sameOneStar[0];
            const sacrifice = sameOneStar[1];

            sacrifice.currentHp = 0;
            const spIdx = spawnedUnits.findIndex((m) => m.uid === sacrifice.uid);
            if (spIdx >= 0) {
              spawnedUnits.splice(spIdx, 1);
            }

            keeper.star = 2;
            keeper.maxHp = Math.max(1, inheritedHp1 * 2);
            keeper.currentHp = keeper.maxHp;
            keeper.atk = Math.max(1, inheritedAtk1 * 2);
            keeper.isHitFlash = true;

            sfxEvents.push('merge');
            effects.push({
              id: `fx_${tickNum}_${createUnitUid('mg')}`,
              kind: 'skill',
              fromRow: unit.row,
              fromCol: unit.col,
              toRow: keeper.row,
              toCol: keeper.col,
              accentHex: def.accentHex,
            });
            popups.push({
              id: `pop_${tickNum}_${createUnitUid('mg')}`,
              row: keeper.row,
              col: keeper.col,
              text: '★★ MERGE!',
              tone: 'arcane',
            });
          } else {
            const spot = findEmptySpawnCell([...units, ...spawnedUnits], unit);
            if (spot) {
              spawnedUnits.push({
                uid: createUnitUid('sum'),
                heroId: unit.heroId,
                parentUid: unit.uid,
                team: unit.team,
                star: 1,
                row: spot.row,
                col: spot.col,
                maxHp: inheritedHp1,
                currentHp: inheritedHp1,
                shield: 0,
                atk: inheritedAtk1,
                range: summonKind === 'summon_beetle' ? 1 : 2,
                attackCooldownTicks: 2,
                cooldownLeft: 0,
                mana: 0,
                manaMax: 999,
                dodgeChance: 0,
                dmgReduction: 0,
                critChance: 0,
                lifesteal: 0,
                bonusManaPerHit: 0,
                healPowerPct: 0,
                aoeSplashRatio: undefined,
                skillDmgPct: 0,
                rimbaTier: 0,
                summonerTier: 0,
                specialKind: summonKind,
                customFactions: [],
                customRoles: [],
                isSummonedMinion: true,
                targetPriority: unit.targetPriority ?? 'nearest',
              });
              sfxEvents.push('skill');
              effects.push({
                id: `fx_${tickNum}_${createUnitUid('sm')}`,
                kind: 'skill',
                fromRow: unit.row,
                fromCol: unit.col,
                toRow: spot.row,
                toCol: spot.col,
                accentHex: def.accentHex,
              });
              popups.push({
                id: `pop_${tickNum}_${createUnitUid('smn')}`,
                row: spot.row,
                col: spot.col,
                text: '+SUMMON ★',
                tone: 'arcane',
              });
            }
          }
        } else {
          unit.basicAttackCounter = nextHits;
        }
      }
    }

    unit.cooldownLeft = unit.attackCooldownTicks;
  }

  if (spawnedUnits.length > 0) {
    units.push(...spawnedUnits);
  }

  // Purge any summoned minion whose parent was KO'd this tick
  for (const u of units) {
    if (u.isSummonedMinion) {
      const parentAlive =
        Boolean(u.parentUid) &&
        units.some(
          (p) => p.uid === u.parentUid && p.currentHp > 0 && !p.isSummonedMinion
        );
      if (!parentAlive) {
        u.currentHp = 0;
      }
    }
  }

  // Winner determination completely excludes summoned minions
  const playerAlive = units.some(
    (u) => u.team === 'player' && u.currentHp > 0 && !u.isSummonedMinion
  );
  const botAlive = units.some(
    (u) => u.team === 'bot' && u.currentHp > 0 && !u.isSummonedMinion
  );
  const winner: UnitTeam | null = !botAlive
    ? 'player'
    : !playerAlive
      ? 'bot'
      : null;

  // Strip dead minions during battle, and purge ALL minions once a winner is decided
  const cleanedUnits = units.filter((u) =>
    winner ? !u.isSummonedMinion : !u.isSummonedMinion || u.currentHp > 0
  );

  return { units: cleanedUnits, popups, effects, sfxEvents, winner };
}

export function resolveBotMirrorPairing(
  participants: ParticipantState[],
  round: number,
  playerOpponentId: string,
  language: Language
): string[] {
  const others = participants.filter(
    (p) => !p.isPlayer && !p.eliminated && p.hp > 0 && p.id !== playerOpponentId
  );
  const updates: string[] = [];
  if (others.length < 2) return updates;

  const a = others[0];
  const b = others[1];
  const aWins = (round + a.name.length) % 2 === 0;
  const dmg = Math.min(18, 4 + Math.floor(round * 0.9));

  if (aWins) {
    a.wins += 1;
    b.losses += 1;
    b.hp = Math.max(0, b.hp - dmg);
    if (b.hp === 0) {
      b.eliminated = true;
      b.eliminatedRound = round;
    }
    updates.push(
      language === 'en' ? `${a.name} beat ${b.name}` : `${a.name} mengalahkan ${b.name}`
    );
  } else {
    b.wins += 1;
    a.losses += 1;
    a.hp = Math.max(0, a.hp - dmg);
    if (a.hp === 0) {
      a.eliminated = true;
      a.eliminatedRound = round;
    }
    updates.push(
      language === 'en' ? `${b.name} beat ${a.name}` : `${b.name} mengalahkan ${a.name}`
    );
  }

  return updates;
}

/* ==========================================
   Web Audio Synthesizer (SFX + Cozy Tabletop BGM)
   ========================================== */
let audioCtx: AudioContext | null = null;
let sfxVolume = 0.85;

function clampUnitVolume(vol: number): number {
  if (!Number.isFinite(vol)) return 0.85;
  return Math.max(0, Math.min(1, vol));
}

export function setMiniChessBgmVolume(vol: number) {
  getMiniChessBgmSequencer(ensureAudioContext).setVolume(clampUnitVolume(vol));
}

export function getMiniChessBgmVolume(): number {
  return getMiniChessBgmSequencer(ensureAudioContext).getVolume();
}

export function setMiniChessSfxVolume(vol: number) {
  sfxVolume = clampUnitVolume(vol);
}

export function getMiniChessSfxVolume(): number {
  return sfxVolume;
}

function ensureAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return null;
    if (!audioCtx) {
      audioCtx = new AudioCtor();
    }
    return audioCtx;
  } catch {
    return null;
  }
}

export function unlockMiniChessAudio() {
  const ctx = ensureAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    ctx
      .resume()
      .then(() => {
        getMiniChessBgmSequencer(ensureAudioContext).notifyUnlocked();
      })
      .catch(() => {});
  } else if (ctx.state === 'running') {
    getMiniChessBgmSequencer(ensureAudioContext).notifyUnlocked();
  }
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'triangle',
  gainValue = 0.06,
  slideTo?: number
) {
  const scaledGain = gainValue * sfxVolume;
  if (scaledGain <= 0.001) return;
  const ctx = ensureAudioContext();
  if (!ctx || ctx.state !== 'running') return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }
    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime(Math.max(0.001, scaledGain), now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // Ignore audio errors
  }
}

export function playMiniChessSfx(kind: SfxKind, enabled: boolean) {
  if (!enabled || sfxVolume <= 0.001) return;
  switch (kind) {
    case 'buy':
      playTone(520, 0.09, 'triangle', 0.06, 740);
      break;
    case 'sell':
      playTone(680, 0.09, 'sine', 0.05, 880);
      break;
    case 'place':
      playTone(280, 0.07, 'triangle', 0.05, 360);
      break;
    case 'merge':
      playTone(523, 0.12, 'triangle', 0.07, 659);
      window.setTimeout(() => playTone(784, 0.18, 'sine', 0.07, 1046), 70);
      break;
    case 'hit':
      playTone(190, 0.06, 'square', 0.025, 95);
      break;
    case 'skill':
      playTone(440, 0.14, 'sawtooth', 0.035, 820);
      break;
    case 'cardPick':
      playTone(587, 0.14, 'triangle', 0.065, 880);
      break;
    case 'roundWin':
    case 'victory':
      playTone(523, 0.14, 'triangle', 0.07);
      window.setTimeout(() => playTone(659, 0.14, 'triangle', 0.07), 100);
      window.setTimeout(() => playTone(784, 0.24, 'triangle', 0.08), 210);
      break;
    case 'roundLose':
    case 'defeat':
      playTone(349, 0.16, 'sawtooth', 0.04, 240);
      window.setTimeout(() => playTone(261, 0.24, 'sawtooth', 0.04, 180), 140);
      break;
  }
}

export function startMiniChessBgmScene(enabled: boolean, scene: MiniChessBgmScene) {
  getMiniChessBgmSequencer(ensureAudioContext).setScene(enabled, scene);
}

export function startMiniChessBgm(enabled: boolean, isBattle: boolean) {
  startMiniChessBgmScene(enabled, isBattle ? 'arena_battle' : 'arena_prep');
}

export function stopMiniChessBgm() {
  getMiniChessBgmSequencer(ensureAudioContext).stop();
}
