import {
  BOARD_COLS,
  BOARD_ROWS,
  ENEMY_ZONE_MAX_ROW,
  FACTIONS,
  HERO_BY_ID,
  PLAYER_ZONE_MIN_ROW,
  ROLES,
} from '../constants';
import type {
  ArenaThemeId,
  FactionId,
  HeroId,
  RoleId,
  SpecialUnitId,
  StarLevel,
  UnitTeam,
} from '../types';

export const TILE_SIZE = 1.0;
export const TILE_GAP = 0.06;
export const TILE_HEIGHT = 0.16;
export const BOARD_SPAN_X = BOARD_COLS * TILE_SIZE;
export const BOARD_SPAN_Z = BOARD_ROWS * TILE_SIZE;
export const BOARD_HALF_SPAN_X = BOARD_SPAN_X / 2;
export const BOARD_HALF_SPAN_Z = BOARD_SPAN_Z / 2;
export const BOARD_SPAN = Math.max(BOARD_SPAN_X, BOARD_SPAN_Z);
export const BOARD_HALF_SPAN = BOARD_SPAN / 2;
export const TILE_TOP_Y = 0;

export interface WorldPoint3D {
  x: number;
  y: number;
  z: number;
}

export interface GridCoord {
  row: number;
  col: number;
}

export interface UnitPalette3D {
  primaryHex: string;
  secondaryHex: string;
  accentHex: string;
  pedestalHex: string;
  pedestalRimHex: string;
  roleHex: string;
  role: RoleId | 'special';
  faction?: FactionId;
}

export const TEAM_PALETTE_3D: Record<
  UnitTeam,
  { pedestal: string; rim: string; tileEven: string; tileOdd: string }
> = {
  player: {
    pedestal: '#0d9488',
    rim: '#67e8f9',
    tileEven: '#c8e8d4',
    tileOdd: '#9fd1b5',
  },
  bot: {
    pedestal: '#b91c1c',
    rim: '#fda4af',
    tileEven: '#e8c4b8',
    tileOdd: '#cfa194',
  },
};

export const THEME_TILE_PALETTE_3D: Record<
  ArenaThemeId,
  {
    playerEven: string;
    playerOdd: string;
    neutralEven: string;
    neutralOdd: string;
    botEven: string;
    botOdd: string;
    playerEdge: string;
    playerEdgeEmissive: string;
    botEdge: string;
    botEdgeEmissive: string;
    zonePlate: string;
  }
> = {
  emerald_meadow: {
    playerEven: '#c8e8d4',
    playerOdd: '#9fd1b5',
    neutralEven: '#ddd3b8',
    neutralOdd: '#cfc2a0',
    botEven: '#e8c4b8',
    botOdd: '#cfa194',
    playerEdge: '#14b8a6',
    playerEdgeEmissive: '#0d9488',
    botEdge: '#f87171',
    botEdgeEmissive: '#b91c1c',
    zonePlate: '#10b981',
  },
  forest_grove: {
    playerEven: '#c3e2b2',
    playerOdd: '#95c182',
    neutralEven: '#dcd3b2',
    neutralOdd: '#cabd95',
    botEven: '#e5d4b7',
    botOdd: '#cbb38e',
    playerEdge: '#4ade80',
    playerEdgeEmissive: '#15803d',
    botEdge: '#f59e0b',
    botEdgeEmissive: '#b45309',
    zonePlate: '#22c55e',
  },
  deep_ocean: {
    playerEven: '#b4e4f5',
    playerOdd: '#82c6e0',
    neutralEven: '#cbd9e8',
    neutralOdd: '#b4c7dc',
    botEven: '#d0dced',
    botOdd: '#a8bdd9',
    playerEdge: '#22d3ee',
    playerEdgeEmissive: '#0284c7',
    botEdge: '#818cf8',
    botEdgeEmissive: '#4338ca',
    zonePlate: '#0ea5e9',
  },
};

export const SPECIAL_UNIT_PALETTE_3D: Record<
  SpecialUnitId,
  { primary: string; secondary: string; accent: string }
> = {
  creep_imp: { primary: '#581c87', secondary: '#3b0764', accent: '#f97316' },
  creep_boar: { primary: '#78350f', secondary: '#451a03', accent: '#fde68a' },
  creep_boss: { primary: '#7f1d1d', secondary: '#271412', accent: '#f59e0b' },
  archer_tower: { primary: '#9a7b58', secondary: '#5c4635', accent: '#fbbf24' },
  summon_beetle: { primary: '#166534', secondary: '#14532d', accent: '#86efac' },
  summon_tadpole: { primary: '#0e7490', secondary: '#155e75', accent: '#67e8f9' },
  summon_crow: { primary: '#334155', secondary: '#0f172a', accent: '#a78bfa' },
};

export const STAR_RIM_HEX: Record<StarLevel, string> = {
  1: '#b45309',
  2: '#cbd5e1',
  3: '#facc15',
};

/**
 * Converts a 6x7 board cell (row, col) into centered Three.js world space.
 * row 0 = far (-Z) enemy side, row 5 = near (+Z) player side.
 */
export function gridToWorld(row: number, col: number, yOffset = 0): WorldPoint3D {
  const x = (col - (BOARD_COLS - 1) / 2) * TILE_SIZE;
  const z = (row - (BOARD_ROWS - 1) / 2) * TILE_SIZE;
  return { x, y: TILE_TOP_Y + yOffset, z };
}

/**
 * Inverse helper converting a Three.js ground point (x, z) back to grid coords.
 * Returns null if outside the 6x7 playable board.
 */
export function worldToGrid(x: number, z: number): GridCoord | null {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
  const col = Math.floor((x + BOARD_HALF_SPAN_X) / TILE_SIZE);
  const row = Math.floor((z + BOARD_HALF_SPAN_Z) / TILE_SIZE);
  if (row < 0 || row >= BOARD_ROWS || col < 0 || col >= BOARD_COLS) {
    return null;
  }
  return { row, col };
}

export function isPlayerZoneRow(row: number): boolean {
  return Number.isInteger(row) && row >= PLAYER_ZONE_MIN_ROW && row < BOARD_ROWS;
}

export function isEnemyZoneRow(row: number): boolean {
  return Number.isInteger(row) && row >= 0 && row <= ENEMY_ZONE_MAX_ROW;
}

export function isNeutralZoneRow(row: number): boolean {
  return (
    Number.isInteger(row) &&
    row > ENEMY_ZONE_MAX_ROW &&
    row < PLAYER_ZONE_MIN_ROW
  );
}

/**
 * Facing angle around Y-axis so player units look toward -Z (enemy side)
 * and bot units look toward +Z (player side).
 */
export function getUnitFacingYaw(team: UnitTeam): number {
  return team === 'player' ? Math.PI : 0;
}

export function getTileColorHex(row: number, col: number): string {
  const isEven = (row + col) % 2 === 0;
  if (isNeutralZoneRow(row)) {
    return isEven ? '#ddd3b8' : '#cfc2a0';
  }
  const isPlayer = isPlayerZoneRow(row);
  const side = isPlayer ? TEAM_PALETTE_3D.player : TEAM_PALETTE_3D.bot;
  return isEven ? side.tileEven : side.tileOdd;
}

export function getThemeTileColorHex(
  row: number,
  col: number,
  themeId: ArenaThemeId = 'emerald_meadow'
): string {
  const pal = THEME_TILE_PALETTE_3D[themeId] ?? THEME_TILE_PALETTE_3D.emerald_meadow;
  const isEven = (row + col) % 2 === 0;
  if (isNeutralZoneRow(row)) {
    return isEven ? pal.neutralEven : pal.neutralOdd;
  }
  if (isPlayerZoneRow(row)) {
    return isEven ? pal.playerEven : pal.playerOdd;
  }
  return isEven ? pal.botEven : pal.botOdd;
}

export function getStarVisualScale(star: StarLevel): number {
  if (star === 3) return 1.18;
  if (star === 2) return 1.07;
  return 0.96;
}

/**
 * Resolves a unit's 3D cel-shaded palette from constants.ts (same source of
 * truth used by assets.tsx vector icons).
 */
export function getUnitPalette3D(
  heroId: HeroId,
  team: UnitTeam,
  specialKind?: SpecialUnitId
): UnitPalette3D {
  const teamPal = TEAM_PALETTE_3D[team];

  if (specialKind) {
    const sp = SPECIAL_UNIT_PALETTE_3D[specialKind];
    return {
      primaryHex: sp.primary,
      secondaryHex: sp.secondary,
      accentHex: sp.accent,
      pedestalHex: teamPal.pedestal,
      pedestalRimHex: teamPal.rim,
      roleHex: sp.accent,
      role: 'special',
    };
  }

  const hero = HERO_BY_ID[heroId];
  if (!hero) {
    return {
      primaryHex: teamPal.pedestal,
      secondaryHex: '#27221b',
      accentHex: '#f59e0b',
      pedestalHex: teamPal.pedestal,
      pedestalRimHex: teamPal.rim,
      roleHex: '#f59e0b',
      role: 'defender',
    };
  }

  const faction = FACTIONS[hero.faction];
  const role = ROLES[hero.role];

  return {
    primaryHex: hero.accentHex || faction.colorHex,
    secondaryHex: faction.colorHex,
    accentHex: role.colorHex,
    pedestalHex: teamPal.pedestal,
    pedestalRimHex: teamPal.rim,
    roleHex: role.colorHex,
    role: hero.role,
    faction: hero.faction,
  };
}
