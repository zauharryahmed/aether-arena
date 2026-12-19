/**
 * @file minimap.js
 * Adaptive minimap for 3v3 and 1v1 arenas.
 */

import { gameState } from '../state.js';

export function renderMinimap(ctx) {
  const canvas = ctx.canvas;
  const w = canvas.width;
  const h = canvas.height;

  ctx.clearRect(0, 0, w, h);

  // Background
  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.fillRect(0, 0, w, h);

  const scaleX = w / gameState.arenaWidth;
  const scaleY = h / gameState.arenaHeight;

  // Draw Bases
  gameState.bases.forEach(base => {
    ctx.fillStyle = base.team === 'blue' ? '#3b82f6' : '#ef4444';
    ctx.beginPath();
    ctx.arc(base.x * scaleX, base.y * scaleY, 6, 0, Math.PI * 2);
    ctx.fill();
  });

  // Draw Turrets
  gameState.turrets.forEach(turret => {
    if (turret.hp <= 0) return;
    ctx.fillStyle = turret.team === 'blue' ? '#60a5fa' : '#f87171';
    ctx.fillRect(turret.x * scaleX - 2, turret.y * scaleY - 2, 4, 4);
  });

  // Draw Heroes
  gameState.heroes.forEach(hero => {
    if (hero.hp <= 0) return;
    ctx.fillStyle = hero.isPlayer ? '#fbbf24' : (hero.team === 'blue' ? '#3b82f6' : '#ef4444');
    ctx.beginPath();
    ctx.arc(hero.x * scaleX, hero.y * scaleY, hero.isPlayer ? 5 : 3, 0, Math.PI * 2);
    ctx.fill();
  });
}
