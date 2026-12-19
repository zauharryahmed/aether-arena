/**
 * @file js/render/minimap.js
 * Minimap adaptif untuk mode 3v3 (3 lane + sungai) dan 1v1 (1 lane) yang menampilkan
 * jalur batu, bush, base, turret, minion, hero, dan frame posisi kamera.
 *
 * Imports:
 * - gameState from ../state.js
 * - getArenaLanes, getArenaBushes from ../arena.js
 *
 * Named exports:
 * - renderMinimap
 */

import { gameState } from '../state.js';
import { getArenaLanes, getArenaBushes } from '../arena.js';

export function renderMinimap(ctx, viewWidth = 0, viewHeight = 0) {
  if (!ctx || !ctx.canvas) return;
  const w = Math.max(1, ctx.canvas.width);
  const h = Math.max(1, ctx.canvas.height);
  const arenaW = Math.max(1, gameState.arenaWidth || 3200);
  const arenaH = Math.max(1, gameState.arenaHeight || 3200);
  const scaleX = w / arenaW;
  const scaleY = h / arenaH;

  ctx.clearRect(0, 0, w, h);

  // Latar gelap matte minimap
  ctx.fillStyle = 'rgba(15, 25, 24, 0.92)';
  ctx.fillRect(0, 0, w, h);

  // Sungai tipis (3v3)
  if (gameState.mode === '3v3') {
    ctx.fillStyle = 'rgba(43, 79, 92, 0.72)';
    ctx.fillRect(w * 0.5 - w * 0.032, 0, w * 0.064, h);
  }

  // Jalur batu adaptif dari arena.js
  const lanes = getArenaLanes(gameState.mode);
  ctx.strokeStyle = 'rgba(100, 116, 139, 0.65)';
  ctx.lineCap = 'round';
  lanes.forEach((lane) => {
    ctx.lineWidth = Math.max(4, lane.width * scaleY * 0.9);
    ctx.beginPath();
    ctx.moveTo(lane.startX * scaleX, lane.y * scaleY);
    ctx.lineTo(lane.endX * scaleX, lane.y * scaleY);
    ctx.stroke();
  });

  // Konektor sisi base untuk 3v3
  if (gameState.mode === '3v3' && lanes.length === 3) {
    ctx.lineWidth = 5;
    const topY = lanes[0].y * scaleY;
    const botY = lanes[2].y * scaleY;
    ctx.beginPath();
    ctx.moveTo(250 * scaleX, topY);
    ctx.lineTo(250 * scaleX, botY);
    ctx.moveTo((arenaW - 250) * scaleX, topY);
    ctx.lineTo((arenaW - 250) * scaleX, botY);
    ctx.stroke();
  }

  // Bush titik hijau redup
  const bushes = getArenaBushes(gameState.mode);
  ctx.fillStyle = 'rgba(16, 185, 129, 0.34)';
  for (let i = 0; i < bushes.length; i++) {
    const b = bushes[i];
    ctx.beginPath();
    ctx.arc(b.x * scaleX, b.y * scaleY, Math.max(2, (b.r || 50) * scaleX), 0, Math.PI * 2);
    ctx.fill();
  }

  // Turret
  for (let i = 0; i < gameState.turrets.length; i++) {
    const t = gameState.turrets[i];
    if (!t) continue;
    const tx = t.x * scaleX;
    const ty = t.y * scaleY;
    if (t.hp <= 0) {
      ctx.fillStyle = 'rgba(71, 85, 105, 0.5)';
      ctx.fillRect(tx - 1.5, ty - 1.5, 3, 3);
      continue;
    }
    ctx.fillStyle = t.team === 'blue' ? '#60a5fa' : '#f87171';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1;
    ctx.fillRect(tx - 2.6, ty - 2.6, 5.2, 5.2);
    ctx.strokeRect(tx - 2.6, ty - 2.6, 5.2, 5.2);
  }

  // Base
  for (let i = 0; i < gameState.bases.length; i++) {
    const b = gameState.bases[i];
    if (!b || b.hp <= 0) continue;
    ctx.fillStyle = b.team === 'blue' ? '#3b82f6' : '#ef4444';
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(b.x * scaleX, b.y * scaleY, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Minion titik kecil
  for (let i = 0; i < gameState.minions.length; i++) {
    const m = gameState.minions[i];
    if (!m || m.hp <= 0) continue;
    ctx.fillStyle = m.team === 'blue' ? 'rgba(96, 165, 250, 0.72)' : 'rgba(248, 113, 113, 0.72)';
    ctx.fillRect(m.x * scaleX - 1, m.y * scaleY - 1, 2, 2);
  }

  // Hero
  for (let i = 0; i < gameState.heroes.length; i++) {
    const hero = gameState.heroes[i];
    if (!hero || hero.hp <= 0) continue;
    const hx = hero.x * scaleX;
    const hy = hero.y * scaleY;
    ctx.fillStyle = hero.isPlayer ? '#fbbf24' : (hero.team === 'blue' ? '#3b82f6' : '#ef4444');
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(hx, hy, hero.isPlayer ? 4.4 : 3.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Kotak viewport kamera saat ini
  if (viewWidth > 0 && viewHeight > 0) {
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.48)';
    ctx.lineWidth = 1;
    ctx.strokeRect(
      gameState.camera.x * scaleX,
      gameState.camera.y * scaleY,
      Math.min(w, viewWidth * scaleX),
      Math.min(h, viewHeight * scaleY)
    );
  }

  // Border luar
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, w - 2, h - 2);
}
