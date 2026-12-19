/**
 * @file js/physics.js
 * Clamping batas arena, soft separation antar-hero/minion, kolisi lunak bangunan,
 * perlindungan NaN, dan pemulihan HP (heal) di zona base tim.
 *
 * Imports:
 * - gameState from ./state.js
 *
 * Named exports:
 * - updatePhysics
 * - isInBaseHealZone
 * - clampToArena
 */

import { gameState } from './state.js';

export function clampToArena(entity, margin = 0) {
  if (!entity) return;
  const w = Number.isFinite(gameState.arenaWidth) ? gameState.arenaWidth : 2200;
  const h = Number.isFinite(gameState.arenaHeight) ? gameState.arenaHeight : 1400;
  const r = Math.max(8, (Number(entity.radius) || 18) + margin);

  if (!Number.isFinite(entity.x)) entity.x = w / 2;
  if (!Number.isFinite(entity.y)) entity.y = h / 2;

  entity.x = Math.max(r, Math.min(w - r, entity.x));
  entity.y = Math.max(r, Math.min(h - r, entity.y));
}

export function isInBaseHealZone(entity) {
  if (!entity || !Array.isArray(gameState.bases)) return null;
  for (const base of gameState.bases) {
    if (!base || base.team !== entity.team || base.hp <= 0) continue;
    const healRadius = base.healRadius || (base.radius + 55);
    const dist = Math.hypot(entity.x - base.x, entity.y - base.y);
    if (dist <= healRadius) return base;
  }
  return null;
}

function pushOutOfStructure(entity, struct) {
  if (!struct || struct.hp <= 0) return;
  const structRadius = struct.radius || 26;
  const entityRadius = entity.radius || 18;
  const minDist = structRadius + entityRadius * 0.8;

  const dx = entity.x - struct.x;
  const dy = entity.y - struct.y;
  const dist = Math.hypot(dx, dy);

  if (dist < minDist) {
    if (dist > 0.001) {
      const push = minDist - dist;
      entity.x += (dx / dist) * push;
      entity.y += (dy / dist) * push;
    } else {
      entity.x += entity.team === 'blue' ? -minDist : minDist;
    }
  }
}

export function updatePhysics(dt) {
  const safeDt = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 0.05) : 0.016;
  const entities = [];

  for (let i = 0; i < gameState.heroes.length; i++) {
    const h = gameState.heroes[i];
    if (h && h.hp > 0) entities.push(h);
  }
  for (let i = 0; i < gameState.minions.length; i++) {
    const m = gameState.minions[i];
    if (m && m.hp > 0) entities.push(m);
  }

  // Soft separation antar-unit (hindari penumpukan & NaN saat jarak == 0)
  for (let i = 0; i < entities.length; i++) {
    const e1 = entities[i];
    const r1 = e1.radius || 16;

    for (let j = i + 1; j < entities.length; j++) {
      const e2 = entities[j];
      const r2 = e2.radius || 16;
      const minDist = (r1 + r2) * 0.92;

      const dx = e2.x - e1.x;
      const dy = e2.y - e1.y;
      const distSq = dx * dx + dy * dy;

      if (distSq < minDist * minDist) {
        let nx = 1;
        let ny = 0;
        let dist = Math.sqrt(distSq);

        if (dist > 0.001) {
          nx = dx / dist;
          ny = dy / dist;
        } else {
          const angle = ((i * 7 + j * 13) % 360) * (Math.PI / 180);
          nx = Math.cos(angle);
          ny = Math.sin(angle);
          dist = 0;
        }

        const overlap = (minDist - dist) * 0.45;
        e1.x -= nx * overlap;
        e1.y -= ny * overlap;
        e2.x += nx * overlap;
        e2.y += ny * overlap;
      }
    }
  }

  // Kolisi lunak dengan turret/base, clamping batas arena, dan heal di base
  for (let i = 0; i < entities.length; i++) {
    const ent = entities[i];

    for (let t = 0; t < gameState.turrets.length; t++) {
      pushOutOfStructure(ent, gameState.turrets[t]);
    }
    for (let b = 0; b < gameState.bases.length; b++) {
      pushOutOfStructure(ent, gameState.bases[b]);
    }

    clampToArena(ent, 14);

    // Heal di zona base tim (khusus hero lebih cepat agar mundur terasa efektif)
    const ownBase = isInBaseHealZone(ent);
    if (ownBase && ent.hp < ent.maxHp) {
      const healPerSec = ent.role ? Math.max(120, ent.maxHp * 0.09) : 35;
      ent.hp = Math.min(ent.maxHp, ent.hp + healPerSec * safeDt);
    }
  }
}
