/**
 * @file js/arena.js
 * Layout arena 3 lane (3v3) & 1 lane (1v1), geometri rumput/batu/bush vektor,
 * turret & base, serta wave spawner minion (pedang & perisai) dengan batas aman.
 *
 * Imports:
 * - ARENA_MODES, ARENA_CONFIG from ./config.js
 * - gameState from ./state.js
 *
 * Named exports:
 * - setupArena
 * - spawnMinionWave
 * - getLaneWaypoints
 * - getArenaLanes
 * - getArenaBushes
 * - cleanupDeadMinions
 */

import { ARENA_MODES, ARENA_CONFIG } from './config.js';
import { gameState } from './state.js';

const MAX_MINIONS_TOTAL = 42;
let minionSeq = 1;

export function getArenaLanes(mode = gameState.mode) {
  const cfg = ARENA_CONFIG[mode] || ARENA_CONFIG[ARENA_MODES.MODE_3V3];
  const w = cfg.width;
  const h = cfg.height;

  if (mode === ARENA_MODES.MODE_3V3) {
    return [
      { id: 'top', y: 580, width: 170, startX: 250, endX: w - 250 },
      { id: 'mid', y: h / 2, width: 190, startX: 250, endX: w - 250 },
      { id: 'bot', y: h - 580, width: 170, startX: 250, endX: w - 250 }
    ];
  }

  return [
    { id: 'mid', y: h / 2, width: 210, startX: 200, endX: w - 200 }
  ];
}

export function getLaneWaypoints(lane, team, mode = gameState.mode) {
  const cfg = ARENA_CONFIG[mode] || ARENA_CONFIG[ARENA_MODES.MODE_3V3];
  const w = cfg.width;
  const h = cfg.height;
  const laneY = lane === 'top' ? 580 : lane === 'bot' ? h - 580 : h / 2;

  const blueBase = { x: mode === ARENA_MODES.MODE_3V3 ? 250 : 200, y: h / 2 };
  const redBase = { x: w - (mode === ARENA_MODES.MODE_3V3 ? 250 : 200), y: h / 2 };

  if (mode === ARENA_MODES.MODE_1V1 || lane === 'mid') {
    const midLeft = { x: w * 0.35, y: h / 2 };
    const center = { x: w * 0.5, y: h / 2 };
    const midRight = { x: w * 0.65, y: h / 2 };
    return team === 'blue'
      ? [blueBase, midLeft, center, midRight, redBase]
      : [redBase, midRight, center, midLeft, blueBase];
  }

  const pts = [
    { x: 520, y: laneY },
    { x: w * 0.5, y: laneY },
    { x: w - 520, y: laneY }
  ];

  return team === 'blue'
    ? [blueBase, ...pts, redBase]
    : [redBase, ...pts.slice().reverse(), blueBase];
}

export function getArenaBushes(mode = gameState.mode) {
  const cfg = ARENA_CONFIG[mode] || ARENA_CONFIG[ARENA_MODES.MODE_3V3];
  const w = cfg.width;
  const h = cfg.height;

  if (mode === ARENA_MODES.MODE_3V3) {
    return [
      { x: w * 0.34, y: 1020, r: 62 },
      { x: w * 0.66, y: 1020, r: 62 },
      { x: w * 0.5, y: 920, r: 58 },
      { x: w * 0.34, y: h - 1020, r: 62 },
      { x: w * 0.66, y: h - 1020, r: 62 },
      { x: w * 0.5, y: h - 920, r: 58 },
      { x: w * 0.42, y: h * 0.5 - 230, r: 48 },
      { x: w * 0.58, y: h * 0.5 + 230, r: 48 }
    ];
  }

  return [
    { x: w * 0.36, y: h / 2 - 195, r: 52 },
    { x: w * 0.64, y: h / 2 - 195, r: 52 },
    { x: w * 0.36, y: h / 2 + 195, r: 52 },
    { x: w * 0.64, y: h / 2 + 195, r: 52 }
  ];
}

function createTurret(id, team, lane, x, y, hp, range, attackPower) {
  return {
    id,
    team,
    lane,
    x,
    y,
    radius: 26,
    hp,
    maxHp: hp,
    range,
    attackPower,
    cooldown: 0,
    targetId: null
  };
}

export function setupArena(mode = ARENA_MODES.MODE_3V3) {
  const safeMode = mode === ARENA_MODES.MODE_1V1 ? ARENA_MODES.MODE_1V1 : ARENA_MODES.MODE_3V3;
  const config = ARENA_CONFIG[safeMode];
  gameState.mode = safeMode;
  gameState.arenaWidth = config.width;
  gameState.arenaHeight = config.height;

  gameState.turrets = [];
  gameState.bases = [];
  minionSeq = 1;

  const w = config.width;
  const h = config.height;

  if (safeMode === ARENA_MODES.MODE_3V3) {
    // Base Biru (kiri) & Merah (kanan) — bisa menyerang musuh dalam jangkauan
    gameState.bases.push({
      id: 'base_blue',
      team: 'blue',
      x: 250,
      y: h / 2,
      hp: 5000,
      maxHp: 5000,
      radius: 80,
      healRadius: 145,
      range: 420,
      attackPower: 255,
      fireInterval: 1.15,
      cooldown: 0,
      targetId: null
    });
    gameState.bases.push({
      id: 'base_red',
      team: 'red',
      x: w - 250,
      y: h / 2,
      hp: 5000,
      maxHp: 5000,
      radius: 80,
      healRadius: 145,
      range: 420,
      attackPower: 255,
      fireInterval: 1.15,
      cooldown: 0,
      targetId: null
    });

    // Turret Biru (Top, Mid Outer & Inner, Bot)
    gameState.turrets.push(createTurret('t_blue_top', 'blue', 'top', 980, 580, 2600, 340, 175));
    gameState.turrets.push(createTurret('t_blue_mid_in', 'blue', 'mid', 760, h / 2, 2800, 350, 190));
    gameState.turrets.push(createTurret('t_blue_mid', 'blue', 'mid', w / 2 - 340, h / 2, 3000, 370, 200));
    gameState.turrets.push(createTurret('t_blue_bot', 'blue', 'bot', 980, h - 580, 2600, 340, 175));

    // Turret Merah (Top, Mid Outer & Inner, Bot)
    gameState.turrets.push(createTurret('t_red_top', 'red', 'top', w - 980, 580, 2600, 340, 175));
    gameState.turrets.push(createTurret('t_red_mid_in', 'red', 'mid', w - 760, h / 2, 2800, 350, 190));
    gameState.turrets.push(createTurret('t_red_mid', 'red', 'mid', w / 2 + 340, h / 2, 3000, 370, 200));
    gameState.turrets.push(createTurret('t_red_bot', 'red', 'bot', w - 980, h - 580, 2600, 340, 175));
  } else {
    // 1v1 Mode (1 Lane Horizontal Ringkas: 1 turret + 1 base per tim)
    gameState.bases.push({
      id: 'base_blue',
      team: 'blue',
      x: 200,
      y: h / 2,
      hp: 4000,
      maxHp: 4000,
      radius: 70,
      healRadius: 130,
      range: 390,
      attackPower: 240,
      fireInterval: 1.15,
      cooldown: 0,
      targetId: null
    });
    gameState.bases.push({
      id: 'base_red',
      team: 'red',
      x: w - 200,
      y: h / 2,
      hp: 4000,
      maxHp: 4000,
      radius: 70,
      healRadius: 130,
      range: 390,
      attackPower: 240,
      fireInterval: 1.15,
      cooldown: 0,
      targetId: null
    });

    gameState.turrets.push(createTurret('t_blue_mid', 'blue', 'mid', w * 0.34, h / 2, 2600, 350, 195));
    gameState.turrets.push(createTurret('t_red_mid', 'red', 'mid', w * 0.66, h / 2, 2600, 350, 195));
  }
}

export function cleanupDeadMinions() {
  for (let i = gameState.minions.length - 1; i >= 0; i--) {
    if (!gameState.minions[i] || gameState.minions[i].hp <= 0) {
      gameState.minions.splice(i, 1);
    }
  }
}

function createMinion(team, lane, x, y, targetX, targetY, minionType) {
  const isShield = minionType === 'shield';
  const maxHp = isShield ? 760 : 520;
  return {
    id: `m_${team[0]}_${minionSeq++}`,
    team,
    lane,
    minionType,
    x,
    y,
    angle: team === 'blue' ? 0 : Math.PI,
    radius: isShield ? 14 : 12,
    hp: maxHp,
    maxHp,
    speed: isShield ? 86 : 96,
    attackPower: isShield ? 40 : 55,
    attackRange: isShield ? 64 : 74,
    attackSpeed: isShield ? 1.0 : 1.25,
    attackCooldown: 0,
    targetX,
    targetY,
    waypointIndex: 1
  };
}

export function spawnMinionWave() {
  cleanupDeadMinions();
  if (gameState.minions.length >= MAX_MINIONS_TOTAL) return;

  const is3v3 = gameState.mode === ARENA_MODES.MODE_3V3;
  const config = ARENA_CONFIG[gameState.mode] || ARENA_CONFIG[ARENA_MODES.MODE_3V3];
  const perWave = config.maxMinionsPerWave || (is3v3 ? 3 : 2);
  const w = gameState.arenaWidth;
  const h = gameState.arenaHeight;

  const lanes = is3v3 ? ['top', 'mid', 'bot'] : ['mid'];

  lanes.forEach((lane) => {
    const laneY = lane === 'top' ? 580 : lane === 'bot' ? h - 580 : h / 2;
    const blueSpawnX = is3v3 ? 370 : 300;
    const redSpawnX = w - blueSpawnX;

    for (let i = 0; i < perWave; i++) {
      if (gameState.minions.length + 2 > MAX_MINIONS_TOTAL) break;
      const minionType = i === 0 ? 'shield' : 'sword';
      const offsetY = (i - (perWave - 1) / 2) * 28;
      const offsetX = i * 24;

      gameState.minions.push(
        createMinion('blue', lane, blueSpawnX - offsetX, laneY + offsetY, w - 300, laneY, minionType)
      );
      gameState.minions.push(
        createMinion('red', lane, redSpawnX + offsetX, laneY + offsetY, 300, laneY, minionType)
      );
    }
  });
}
