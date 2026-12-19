/**
 * @file js/vfx.js
 * Proyektil, slash effect, shockwave ring, partikel terukur (additive glow 'lighter' terkontrol),
 * dan floating text (damage / CRIT / +Gold / heal) dengan batas maksimum & cleanup.
 *
 * Imports:
 * - gameState from ./state.js
 * - PERF_CONFIG from ./config.js
 *
 * Named exports:
 * - spawnProjectile
 * - addSlashEffect
 * - addRingEffect
 * - addVFXParticle
 * - addFloatingText
 * - updateVFX
 * - renderProjectiles
 * - renderVFX
 * - renderFloatingTexts
 */

import { gameState } from './state.js';
import { PERF_CONFIG } from './config.js';

export function spawnProjectile(opts = {}) {
  if (gameState.projectiles.length >= PERF_CONFIG.maxProjectiles) {
    gameState.projectiles.shift();
  }

  const speed = Math.hypot(opts.vx || 0, opts.vy || 0) || 450;
  const maxRange = Number.isFinite(opts.range) && opts.range > 0 ? opts.range : 320;
  const life = Number.isFinite(opts.life) && opts.life > 0
    ? opts.life
    : Math.max(0.25, Math.min(1.6, maxRange / speed));

  const proj = {
    x: Number.isFinite(opts.x) ? opts.x : 0,
    y: Number.isFinite(opts.y) ? opts.y : 0,
    vx: Number.isFinite(opts.vx) ? opts.vx : 0,
    vy: Number.isFinite(opts.vy) ? opts.vy : 0,
    angle: Math.atan2(opts.vy || 0, opts.vx || 1),
    radius: Number.isFinite(opts.radius) ? opts.radius : 7,
    damage: Number.isFinite(opts.damage) ? opts.damage : 100,
    team: opts.team || 'blue',
    owner: opts.owner || null,
    color: opts.color || (opts.team === 'red' ? '#f87171' : '#60a5fa'),
    kind: opts.kind || 'orb', // 'orb' | 'arrow' | 'bolt' | 'turret'
    pierce: Boolean(opts.pierce),
    hitIds: new Set(),
    life,
    maxLife: life
  };

  gameState.projectiles.push(proj);
  return proj;
}

export function addFloatingText(x, y, text, type = 'damage') {
  if (gameState.floatingTexts.length >= PERF_CONFIG.maxFloatingTexts) {
    gameState.floatingTexts.shift();
  }
  const jitterX = (Math.random() - 0.5) * 18;
  gameState.floatingTexts.push({
    x: (Number.isFinite(x) ? x : 0) + jitterX,
    y: Number.isFinite(y) ? y : 0,
    text: String(text),
    type,
    life: type === 'crit' ? 0.95 : 0.78,
    maxLife: type === 'crit' ? 0.95 : 0.78
  });
}

export function addVFXParticle(x, y, color = '#3b82f6', count = 1, speed = 135) {
  const safeCount = Math.max(1, Math.min(8, Math.round(count)));
  for (let i = 0; i < safeCount; i++) {
    if (gameState.vfxParticles.length >= PERF_CONFIG.maxParticles) {
      gameState.vfxParticles.shift();
    }
    const a = Math.random() * Math.PI * 2;
    const s = (0.4 + Math.random() * 0.75) * speed;
    const life = 0.28 + Math.random() * 0.22;
    gameState.vfxParticles.push({
      kind: 'spark',
      x: Number.isFinite(x) ? x : 0,
      y: Number.isFinite(y) ? y : 0,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      size: 2.5 + Math.random() * 3,
      color,
      life,
      maxLife: life
    });
  }
}

export function addSlashEffect(x, y, angle = 0, radius = 64, color = '#fbbf24', life = 0.22) {
  if (gameState.vfxParticles.length >= PERF_CONFIG.maxParticles) {
    gameState.vfxParticles.shift();
  }
  gameState.vfxParticles.push({
    kind: 'slash',
    x: Number.isFinite(x) ? x : 0,
    y: Number.isFinite(y) ? y : 0,
    angle: Number.isFinite(angle) ? angle : 0,
    radius,
    color,
    life,
    maxLife: life
  });
}

export function addRingEffect(x, y, maxRadius = 90, color = '#60a5fa', life = 0.36) {
  if (gameState.vfxParticles.length >= PERF_CONFIG.maxParticles) {
    gameState.vfxParticles.shift();
  }
  gameState.vfxParticles.push({
    kind: 'ring',
    x: Number.isFinite(x) ? x : 0,
    y: Number.isFinite(y) ? y : 0,
    maxRadius,
    color,
    life,
    maxLife: life
  });
}

export function updateVFX(dt) {
  const safeDt = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 0.05) : 0.016;

  for (let i = gameState.floatingTexts.length - 1; i >= 0; i--) {
    const ft = gameState.floatingTexts[i];
    ft.life -= safeDt;
    ft.y -= (ft.type === 'crit' ? 38 : 28) * safeDt;
    if (ft.life <= 0) {
      gameState.floatingTexts.splice(i, 1);
    }
  }

  for (let i = gameState.vfxParticles.length - 1; i >= 0; i--) {
    const p = gameState.vfxParticles[i];
    p.life -= safeDt;
    if (p.kind === 'spark') {
      p.x += p.vx * safeDt;
      p.y += p.vy * safeDt;
      p.vx *= 0.94;
      p.vy *= 0.94;
    }
    if (p.life <= 0) {
      gameState.vfxParticles.splice(i, 1);
    }
  }
}

export function renderProjectiles(ctx) {
  for (let i = 0; i < gameState.projectiles.length; i++) {
    const p = gameState.projectiles[i];
    const angle = Number.isFinite(p.angle) ? p.angle : Math.atan2(p.vy || 0, p.vx || 1);
    const radius = p.radius || 7;
    const teamColor = p.team === 'red' ? '#ef4444' : '#3b82f6';
    const coreColor = p.color || (p.team === 'red' ? '#fca5a5' : '#93c5fd');

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(angle);

    // Glow terukur agar teamfight tidak memutih
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = teamColor;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (p.kind === 'arrow' || p.kind === 'bolt') {
      // Ekor panah/bolt tajam
      ctx.strokeStyle = coreColor;
      ctx.lineWidth = p.kind === 'bolt' ? 3 : 2.2;
      ctx.beginPath();
      ctx.moveTo(-14, 0);
      ctx.lineTo(8, 0);
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.lineTo(4, -4);
      ctx.lineTo(4, 4);
      ctx.closePath();
      ctx.fill();
    } else if (p.kind === 'turret') {
      ctx.fillStyle = teamColor;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 1.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.55, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Orb / skill projectile dengan ekor gradasi tipis
      ctx.fillStyle = teamColor;
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.ellipse(-8, 0, radius * 1.7, radius * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      ctx.fillStyle = coreColor;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.beginPath();
      ctx.arc(-radius * 0.25, -radius * 0.25, radius * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

export function renderVFX(ctx) {
  for (let i = 0; i < gameState.vfxParticles.length; i++) {
    const p = gameState.vfxParticles[i];
    const ratio = Math.max(0, Math.min(1, p.life / (p.maxLife || 1)));

    ctx.save();
    if (p.kind === 'slash') {
      ctx.globalCompositeOperation = 'lighter';
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle || 0);
      ctx.globalAlpha = ratio * 0.72;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 10 * ratio + 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, p.radius || 64, -Math.PI * 0.42, Math.PI * 0.42);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3 * ratio;
      ctx.beginPath();
      ctx.arc(0, 0, (p.radius || 64) - 2, -Math.PI * 0.34, Math.PI * 0.34);
      ctx.stroke();
    } else if (p.kind === 'ring') {
      ctx.globalCompositeOperation = 'lighter';
      const r = (p.maxRadius || 90) * (1 - ratio * 0.75);
      ctx.globalAlpha = ratio * 0.65;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 4 * ratio + 1.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = ratio * 0.85;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, (p.size || 3.5) * (0.5 + ratio * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function renderFloatingTexts(ctx) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let i = 0; i < gameState.floatingTexts.length; i++) {
    const ft = gameState.floatingTexts[i];
    const ratio = Math.max(0, Math.min(1, ft.life / (ft.maxLife || 1)));
    ctx.globalAlpha = Math.min(1, ratio * 1.4);

    if (ft.type === 'crit') {
      ctx.font = '900 16px system-ui, sans-serif';
      ctx.fillStyle = '#fbbf24';
    } else if (ft.type === 'gold') {
      ctx.font = '800 13px system-ui, sans-serif';
      ctx.fillStyle = '#fde047';
    } else if (ft.type === 'heal') {
      ctx.font = '800 12px system-ui, sans-serif';
      ctx.fillStyle = '#34d399';
    } else {
      ctx.font = '800 12px system-ui, sans-serif';
      ctx.fillStyle = '#fca5a5';
    }

    ctx.strokeStyle = 'rgba(2, 6, 23, 0.9)';
    ctx.lineWidth = 3;
    ctx.strokeText(ft.text, ft.x, ft.y);
    ctx.fillText(ft.text, ft.x, ft.y);
  }

  ctx.restore();
}
