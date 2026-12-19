/**
 * @file physics.js
 * Clamping arena boundaries, soft separation between heroes/minions, and base heal zone.
 */

import { gameState } from './state.js';

export function updatePhysics(dt) {
  const w = gameState.arenaWidth;
  const h = gameState.arenaHeight;

  // Combine all moveable entities (heroes + minions)
  const entities = [...gameState.heroes, ...gameState.minions];

  // Boundaries & Base healing
  entities.forEach(ent => {
    // Clamp inside arena
    const radius = ent.radius || 18;
    ent.x = Math.max(radius, Math.min(w - radius, ent.x));
    ent.y = Math.max(radius, Math.min(h - radius, ent.y));

    // Base heal zone check
    gameState.bases.forEach(base => {
      if (base.team === ent.team) {
        const dx = ent.x - base.x;
        const dy = ent.y - base.y;
        const dist = Math.hypot(dx, dy);
        if (dist < base.radius + 40) {
          ent.hp = Math.min(ent.maxHp, ent.hp + 50 * dt);
        }
      }
    });
  });

  // Soft separation to prevent stacking
  for (let i = 0; i < entities.length; i++) {
    for (let j = i + 1; j < entities.length; j++) {
      const e1 = entities[i];
      const e2 = entities[j];
      const dx = e2.x - e1.x;
      const dy = e2.y - e1.y;
      const dist = Math.hypot(dx, dy);
      const minDist = 32;

      if (dist < minDist && dist > 0) {
        const overlap = (minDist - dist) * 0.5;
        const nx = dx / dist;
        const ny = dy / dist;

        e1.x -= nx * overlap;
        e1.y -= ny * overlap;
        e2.x += nx * overlap;
        e2.y += ny * overlap;
      }
    }
  }
}
