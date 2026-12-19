/**
 * @file js/ai.js
 * AI Bot sekutu & musuh (rotasi Top/Mid/Bot di 3v3, 1 lane di 1v1, prioritas target,
 * pemakaian skill 1/2/3, mundur & heal di base, anti-stuck/anti-AFK) + AI Minion.
 *
 * Imports:
 * - gameState from ./state.js
 * - getLaneWaypoints from ./arena.js
 * - executeBasicAttack, executeHeroSkill, applyDamage from ./combat.js
 *
 * Named exports:
 * - updateAI
 */

import { gameState } from './state.js';
import { getLaneWaypoints } from './arena.js';
import { executeBasicAttack, executeHeroSkill, applyDamage } from './combat.js';

const LANE_ORDER = ['mid', 'top', 'bot'];

function assignBotLane(hero, index) {
  if (hero.assignedLane) return hero.assignedLane;
  if (gameState.mode === '1v1') {
    hero.assignedLane = 'mid';
    return 'mid';
  }
  if (hero.y < gameState.arenaHeight * 0.32) hero.assignedLane = 'top';
  else if (hero.y > gameState.arenaHeight * 0.68) hero.assignedLane = 'bot';
  else hero.assignedLane = LANE_ORDER[index % LANE_ORDER.length];
  return hero.assignedLane;
}

function findBestTarget(hero) {
  let best = null;
  let bestScore = Infinity;

  const evaluate = (entity, bonus) => {
    if (!entity || entity.team === hero.team || entity.hp <= 0) return;
    const dist = Math.hypot(entity.x - hero.x, entity.y - hero.y);
    if (dist > 520) return;
    const hpRatio = entity.maxHp > 0 ? entity.hp / entity.maxHp : 1;
    const score = dist + bonus + hpRatio * 60;
    if (score < bestScore) {
      bestScore = score;
      best = { entity, dist };
    }
  };

  for (let i = 0; i < gameState.heroes.length; i++) evaluate(gameState.heroes[i], -45);
  for (let i = 0; i < gameState.minions.length; i++) evaluate(gameState.minions[i], 0);
  for (let i = 0; i < gameState.turrets.length; i++) evaluate(gameState.turrets[i], 35);
  for (let i = 0; i < gameState.bases.length; i++) evaluate(gameState.bases[i], 50);

  return best;
}

function applyAntiStuck(hero, dt) {
  if (!hero.aiLastPos) {
    hero.aiLastPos = { x: hero.x, y: hero.y, timer: 0 };
    return;
  }
  hero.aiLastPos.timer += dt;
  if (hero.aiLastPos.timer >= 1.2) {
    const moved = Math.hypot(hero.x - hero.aiLastPos.x, hero.y - hero.aiLastPos.y);
    if (moved < 18) {
      const nudgeAngle = Math.random() * Math.PI * 2;
      hero.x += Math.cos(nudgeAngle) * 16;
      hero.y += Math.sin(nudgeAngle) * 16;
    }
    hero.aiLastPos.x = hero.x;
    hero.aiLastPos.y = hero.y;
    hero.aiLastPos.timer = 0;
  }
}

function updateHeroBots(dt) {
  const heroes = gameState.heroes;

  for (let i = 0; i < heroes.length; i++) {
    const hero = heroes[i];
    if (!hero || hero.isPlayer || hero.hp <= 0) continue;

    const lane = assignBotLane(hero, i);
    const ownBase = gameState.bases.find((b) => b.team === hero.team);
    const hpRatio = hero.maxHp > 0 ? hero.hp / hero.maxHp : 1;

    // Mode mundur & heal di base
    if (hpRatio < 0.32) hero.aiRetreating = true;
    else if (hpRatio > 0.78) hero.aiRetreating = false;

    if (hero.aiRetreating && ownBase) {
      const dx = ownBase.x - hero.x;
      const dy = ownBase.y - hero.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 70) {
        const a = Math.atan2(dy, dx);
        hero.x += Math.cos(a) * hero.speed * dt;
        hero.y += Math.sin(a) * hero.speed * dt;
        hero.angle = a;
      }
      continue;
    }

    const found = findBestTarget(hero);
    const range = hero.attackRange || 140;

    if (found) {
      const { entity: target, dist } = found;
      const dx = target.x - hero.x;
      const dy = target.y - hero.y;
      const len = Math.max(0.001, Math.hypot(dx, dy));
      const nx = dx / len;
      const ny = dy / len;
      hero.angle = Math.atan2(ny, nx);

      // Jaga jarak untuk Archer/Mage, dekati untuk Tank
      const desiredDist = hero.role === 'tank' ? range * 0.72 : range * 0.85;
      if (dist > desiredDist) {
        hero.x += nx * hero.speed * dt;
        hero.y += ny * hero.speed * dt;
      } else if (hero.role !== 'tank' && dist < range * 0.48 && target.role) {
        hero.x -= nx * hero.speed * 0.55 * dt;
        hero.y -= ny * hero.speed * 0.55 * dt;
      }

      // Gunakan skill 3/2/1 jika cooldown siap & target masuk jangkauan
      if (Array.isArray(hero.skills)) {
        for (let s = 2; s >= 0; s--) {
          const sk = hero.skills[s];
          if (!sk || (sk.remainingCd && sk.remainingCd > 0)) continue;
          const skRange = sk.type === 'buff' ? range : (sk.range || range);
          if (sk.type === 'buff' && hpRatio < 0.75) {
            executeHeroSkill(hero, s, nx, ny);
            break;
          } else if (dist <= skRange * 0.95) {
            executeHeroSkill(hero, s, nx, ny);
            break;
          }
        }
      }

      if (dist <= range + (target.radius || 18) + 12) {
        executeBasicAttack(hero, nx, ny);
      }
    } else {
      // Maju menyusuri waypoint lane menuju base musuh
      const waypoints = getLaneWaypoints(lane, hero.team, gameState.mode);
      if (hero.waypointIndex === undefined) hero.waypointIndex = 1;
      const wp = waypoints[Math.min(hero.waypointIndex, waypoints.length - 1)];
      if (wp) {
        const dx = wp.x - hero.x;
        const dy = wp.y - hero.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 85 && hero.waypointIndex < waypoints.length - 1) {
          hero.waypointIndex += 1;
        } else if (dist > 4) {
          const a = Math.atan2(dy, dx);
          hero.x += Math.cos(a) * hero.speed * 0.8 * dt;
          hero.y += Math.sin(a) * hero.speed * 0.8 * dt;
          hero.angle = a;
        }
      }
    }

    applyAntiStuck(hero, dt);
  }
}

function updateMinions(dt) {
  for (let i = 0; i < gameState.minions.length; i++) {
    const minion = gameState.minions[i];
    if (!minion || minion.hp <= 0) continue;

    if (minion.attackCooldown > 0) {
      minion.attackCooldown = Math.max(0, minion.attackCooldown - dt);
    }

    // Cari musuh terdekat dalam radius aggro
    let target = null;
    let minDist = 260;

    const check = (e) => {
      if (!e || e.team === minion.team || e.hp <= 0) return;
      const d = Math.hypot(e.x - minion.x, e.y - minion.y);
      if (d < minDist) {
        minDist = d;
        target = e;
      }
    };

    for (let m = 0; m < gameState.minions.length; m++) check(gameState.minions[m]);
    for (let h = 0; h < gameState.heroes.length; h++) check(gameState.heroes[h]);
    for (let t = 0; t < gameState.turrets.length; t++) check(gameState.turrets[t]);
    for (let b = 0; b < gameState.bases.length; b++) check(gameState.bases[b]);

    if (target) {
      const dx = target.x - minion.x;
      const dy = target.y - minion.y;
      const dist = Math.hypot(dx, dy) || 1;
      minion.angle = Math.atan2(dy, dx);
      const reach = (minion.attackRange || 68) + (target.radius || 18);

      if (dist > reach) {
        minion.x += (dx / dist) * minion.speed * dt;
        minion.y += (dy / dist) * minion.speed * dt;
      } else if (minion.attackCooldown <= 0) {
        applyDamage(target, minion.attackPower || 42, minion);
        minion.attackCooldown = 1 / Math.max(0.5, minion.attackSpeed || 1.1);
      }
    } else {
      const waypoints = getLaneWaypoints(minion.lane || 'mid', minion.team, gameState.mode);
      if (minion.waypointIndex === undefined) minion.waypointIndex = 1;
      const wp = waypoints[Math.min(minion.waypointIndex, waypoints.length - 1)];
      if (wp) {
        const dx = wp.x - minion.x;
        const dy = wp.y - minion.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 75 && minion.waypointIndex < waypoints.length - 1) {
          minion.waypointIndex += 1;
        } else if (dist > 2) {
          const a = Math.atan2(dy, dx);
          minion.x += Math.cos(a) * minion.speed * dt;
          minion.y += Math.sin(a) * minion.speed * dt;
          minion.angle = a;
        }
      }
    }
  }
}

export function updateAI(dt) {
  const safeDt = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 0.05) : 0.016;
  updateHeroBots(safeDt);
  updateMinions(safeDt);
}
