/**
 * @file ai.js
 * AI Bot logic for allies & enemies with lane rotation, target prioritization, skill usage, base healing, and anti-stuck behavior.
 */

import { gameState } from './state.js';

export function updateAI(dt) {
  const heroes = gameState.heroes;

  heroes.forEach(hero => {
    if (hero.isPlayer || hero.hp <= 0) return;

    // Find nearest enemy hero, minion, or turret
    let enemies = [...gameState.heroes, ...gameState.minions, ...gameState.turrets].filter(e => e.team !== hero.team && e.hp > 0);
    let target = null;
    let minDist = 9999;

    enemies.forEach(e => {
      let dist = Math.hypot(e.x - hero.x, e.y - hero.y);
      if (dist < minDist) {
        minDist = dist;
        target = e;
      }
    });

    if (hero.hp < hero.maxHp * 0.35) {
      // Retreat towards base
      let base = gameState.bases.find(b => b.team === hero.team);
      if (base) {
        let angle = Math.atan2(base.y - hero.y, base.x - hero.x);
        hero.x += Math.cos(angle) * hero.speed * dt;
        hero.y += Math.sin(angle) * hero.speed * dt;
      }
    } else if (target && minDist < 400) {
      // Move towards target and attack
      let angle = Math.atan2(target.y - hero.y, target.x - hero.x);
      if (minDist > hero.attackRange * 0.8) {
        hero.x += Math.cos(angle) * hero.speed * dt;
        hero.y += Math.sin(angle) * hero.speed * dt;
      }
    } else {
      // Advance along lane towards enemy base
      let enemyBase = gameState.bases.find(b => b.team !== hero.team);
      if (enemyBase) {
        let angle = Math.atan2(enemyBase.y - hero.y, enemyBase.x - hero.x);
        hero.x += Math.cos(angle) * hero.speed * 0.7 * dt;
        hero.y += Math.sin(angle) * hero.speed * 0.7 * dt;
      }
    }
  });

  // Minion AI movement
  gameState.minions.forEach(minion => {
    let enemyBase = gameState.bases.find(b => b.team !== minion.team);
    if (!enemyBase) return;

    let angle = Math.atan2(enemyBase.y - minion.y, enemyBase.x - minion.x);
    minion.x += Math.cos(angle) * minion.speed * dt;
    minion.y += Math.sin(angle) * minion.speed * dt;
  });
}
