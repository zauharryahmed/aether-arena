/**
 * @file arena.js
 * Arena layout generator for 3v3 (3 lanes) and 1v1 (1 lane), bases, turrets, and minion spawning.
 */

import { ARENA_MODES, ARENA_CONFIG } from './config.js';
import { gameState } from './state.js';

export function setupArena(mode) {
  const config = ARENA_CONFIG[mode];
  gameState.arenaWidth = config.width;
  gameState.arenaHeight = config.height;

  gameState.turrets = [];
  gameState.bases = [];

  const w = config.width;
  const h = config.height;

  if (mode === ARENA_MODES.MODE_3V3) {
    // Blue Base (Left) & Red Base (Right)
    gameState.bases.push({ id: 'base_blue', team: 'blue', x: 250, y: h / 2, hp: 5000, maxHp: 5000, radius: 80 });
    gameState.bases.push({ id: 'base_red', team: 'red', x: w - 250, y: h / 2, hp: 5000, maxHp: 5000, radius: 80 });

    // Turrets for 3 lanes (Top, Mid, Bot)
    // Blue Turrets
    gameState.turrets.push({ id: 't_blue_top', team: 'blue', x: 800, y: 700, hp: 2500, maxHp: 2500, range: 350, attackPower: 180, cooldown: 0 });
    gameState.turrets.push({ id: 't_blue_mid', team: 'blue', x: w / 2 - 300, y: h / 2, hp: 3000, maxHp: 3000, range: 380, attackPower: 200, cooldown: 0 });
    gameState.turrets.push({ id: 't_blue_bot', team: 'blue', x: 800, y: h - 700, hp: 2500, maxHp: 2500, range: 350, attackPower: 180, cooldown: 0 });

    // Red Turrets
    gameState.turrets.push({ id: 't_red_top', team: 'red', x: w - 800, y: 700, hp: 2500, maxHp: 2500, range: 350, attackPower: 180, cooldown: 0 });
    gameState.turrets.push({ id: 't_red_mid', team: 'red', x: w / 2 + 300, y: h / 2, hp: 3000, maxHp: 3000, range: 380, attackPower: 200, cooldown: 0 });
    gameState.turrets.push({ id: 't_red_bot', team: 'red', x: w - 800, y: h - 700, hp: 2500, maxHp: 2500, range: 350, attackPower: 180, cooldown: 0 });

  } else {
    // 1v1 Mode (Single Mid Lane)
    gameState.bases.push({ id: 'base_blue', team: 'blue', x: 200, y: h / 2, hp: 4000, maxHp: 4000, radius: 70 });
    gameState.bases.push({ id: 'base_red', team: 'red', x: w - 200, y: h / 2, hp: 4000, maxHp: 4000, radius: 70 });

    gameState.turrets.push({ id: 't_blue_mid', team: 'blue', x: w * 0.35, y: h / 2, hp: 2500, maxHp: 2500, range: 350, attackPower: 200, cooldown: 0 });
    gameState.turrets.push({ id: 't_red_mid', team: 'red', x: w * 0.65, y: h / 2, hp: 2500, maxHp: 2500, range: 350, attackPower: 200, cooldown: 0 });
  }
}

export function spawnMinionWave() {
  const config = ARENA_CONFIG[gameState.mode];
  const w = gameState.arenaWidth;
  const h = gameState.arenaHeight;

  const lanes = gameState.mode === ARENA_MODES.MODE_3V3 ? ['top', 'mid', 'bot'] : ['mid'];

  lanes.forEach(lane => {
    let startX = 320;
    let startY = h / 2;
    if (lane === 'top') startY = 600;
    if (lane === 'bot') startY = h - 600;

    // Blue Minion
    gameState.minions.push({
      id: 'minion_b_' + Math.random(),
      team: 'blue',
      lane,
      x: startX,
      y: startY,
      hp: 600,
      maxHp: 600,
      speed: 90,
      attackPower: 45,
      attackRange: 70,
      attackSpeed: 1.2,
      targetX: w - 300,
      targetY: startY
    });

    // Red Minion
    gameState.minions.push({
      id: 'minion_r_' + Math.random(),
      team: 'red',
      lane,
      x: w - startX,
      y: startY,
      hp: 600,
      maxHp: 600,
      speed: 90,
      attackPower: 45,
      attackRange: 70,
      attackSpeed: 1.2,
      targetX: 300,
      targetY: startY
    });
  });
}
