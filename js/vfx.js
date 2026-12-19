/**
 * @file vfx.js
 * Projectiles, slash effects, particles, and floating text with performance limits and cleanup.
 */

import { gameState } from './state.js';
import { PERF_CONFIG } from './config.js';

export function addFloatingText(x, y, text, type = 'damage') {
  if (gameState.floatingTexts.length >= PERF_CONFIG.maxFloatingTexts) {
    gameState.floatingTexts.shift();
  }
  gameState.floatingTexts.push({
    x, y, text, type, life: 0.8
  });
}

export function addVFXParticle(x, y, color = '#3b82f6') {
  if (gameState.vfxParticles.length >= PERF_CONFIG.maxParticles) {
    gameState.vfxParticles.shift();
  }
  gameState.vfxParticles.push({
    x, y,
    vx: (Math.random() - 0.5) * 120,
    vy: (Math.random() - 0.5) * 120,
    color,
    life: 0.4,
    maxLife: 0.4
  });
}

export function updateVFX(dt) {
  for (let i = gameState.floatingTexts.length - 1; i >= 0; i--) {
    let ft = gameState.floatingTexts[i];
    ft.life -= dt;
    ft.y -= 25 * dt;
    if (ft.life <= 0) {
      gameState.floatingTexts.splice(i, 1);
    }
  }

  for (let i = gameState.vfxParticles.length - 1; i >= 0; i--) {
    let p = gameState.vfxParticles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) {
      gameState.vfxParticles.splice(i, 1);
    }
  }
}

export function renderVFX(ctx) {
  // Particles
  gameState.vfxParticles.forEach(p => {
    ctx.save();
    ctx.globalAlpha = p.life / p.maxLife;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}
