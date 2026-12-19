/**
 * @file js/render/structures.js
 * Renderer struktur 2.5D Cel-Shaded untuk Base Citadel, Turret batu bertingkat,
 * kristal melayang, heal fountain ring, dan garis lock-on targeting turret.
 *
 * Imports:
 * - gameState from ../state.js
 *
 * Named exports:
 * - renderStructures
 * - renderHealFountain
 * - renderBase
 * - renderTurret
 */

import { gameState } from '../state.js';

const INK = '#0f172a';

function getEntityKey(entity) {
  return entity.id || `${entity.role || 'unit'}_${entity.name || ''}_${entity.team}`;
}

function findTargetByKey(targetId) {
  if (!targetId) return null;
  for (let i = 0; i < gameState.minions.length; i++) {
    const m = gameState.minions[i];
    if (m && m.hp > 0 && getEntityKey(m) === targetId) return m;
  }
  for (let i = 0; i < gameState.heroes.length; i++) {
    const h = gameState.heroes[i];
    if (h && h.hp > 0 && getEntityKey(h) === targetId) return h;
  }
  return null;
}

function drawPolygon(ctx, sides, radius, offsetAngle = 0) {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = offsetAngle + (Math.PI * 2 * i) / sides;
    const px = Math.cos(a) * radius;
    const py = Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawHealthBar(ctx, y, w, h, ratio, fillColor) {
  const safeRatio = Math.max(0, Math.min(1, Number.isFinite(ratio) ? ratio : 0));
  ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
  ctx.fillRect(-w / 2 - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(-w / 2, y, w, h);
  ctx.fillStyle = fillColor;
  ctx.fillRect(-w / 2, y, w * safeRatio, h);
  // Highlight tipis atas bar
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.fillRect(-w / 2, y, w * safeRatio, Math.max(1, h * 0.35));
}

export function renderHealFountain(ctx, base, animFrame = 0) {
  if (!base || base.hp <= 0) return;
  const r = base.healRadius || 135;
  const isBlue = base.team === 'blue';
  const pulse = 0.5 + 0.5 * Math.sin(animFrame * 0.06);

  ctx.save();
  ctx.translate(base.x, base.y);

  // Aura lembut penyembuhan
  const grad = ctx.createRadialGradient(0, 0, base.radius * 0.65, 0, 0, r);
  grad.addColorStop(0, isBlue ? 'rgba(56, 189, 248, 0.18)' : 'rgba(248, 113, 113, 0.16)');
  grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  // Cincin rune berputar
  ctx.save();
  ctx.rotate(animFrame * 0.008 * (isBlue ? 1 : -1));
  ctx.strokeStyle = isBlue ? 'rgba(96, 165, 250, 0.32)' : 'rgba(248, 113, 113, 0.30)';
  ctx.lineWidth = 2;
  ctx.setLineDash([14, 16]);
  ctx.beginPath();
  ctx.arc(0, 0, r * (0.94 + pulse * 0.03), 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  ctx.restore();
}

export function renderBase(ctx, base, animFrame = 0) {
  if (!base) return;
  const isBlue = base.team === 'blue';
  const teamColor = isBlue ? '#3b82f6' : '#ef4444';
  const teamLight = isBlue ? '#93c5fd' : '#fca5a5';
  const teamDark = isBlue ? '#1d4ed8' : '#b91c1c';
  const r = base.radius || 75;
  const bob = Math.sin(animFrame * 0.07) * 4;
  const hpRatio = base.maxHp > 0 ? base.hp / base.maxHp : 0;

  ctx.save();
  ctx.translate(base.x, base.y);

  // Base hancur -> kawah puing
  if (base.hp <= 0) {
    ctx.fillStyle = 'rgba(2, 6, 23, 0.65)';
    ctx.beginPath();
    ctx.ellipse(0, 4, r * 0.95, r * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#334155';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.32, 14 + (i % 2) * 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // Ambient occlusion & bayangan matahari
  ctx.fillStyle = 'rgba(2, 6, 23, 0.46)';
  ctx.beginPath();
  ctx.ellipse(12, 18, r * 1.05, r * 0.76, -0.1, 0, Math.PI * 2);
  ctx.fill();

  // Extrusion bawah platform (2.5D)
  ctx.save();
  ctx.translate(0, 14);
  drawPolygon(ctx, 8, r, Math.PI / 8);
  ctx.fillStyle = '#1e293b';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.restore();

  // Tier 1: alas batu oktagonal utama
  drawPolygon(ctx, 8, r, Math.PI / 8);
  const baseGrad = ctx.createLinearGradient(-r, -r, r, r);
  baseGrad.addColorStop(0, '#64748b');
  baseGrad.addColorStop(0.55, '#475569');
  baseGrad.addColorStop(1, '#334155');
  ctx.fillStyle = baseGrad;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // Trim warna tim
  drawPolygon(ctx, 8, r * 0.84, Math.PI / 8);
  ctx.strokeStyle = teamColor;
  ctx.lineWidth = 5;
  ctx.stroke();

  // Tier 2: pilar batu bagian dalam
  ctx.save();
  ctx.translate(0, -6);
  drawPolygon(ctx, 6, r * 0.58, Math.PI / 6);
  ctx.fillStyle = '#334155';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.stroke();

  drawPolygon(ctx, 6, r * 0.42, Math.PI / 6);
  ctx.fillStyle = '#1e293b';
  ctx.fill();
  ctx.restore();

  // Retakan saat HP kritis
  if (hpRatio < 0.5) {
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-r * 0.5, -r * 0.15);
    ctx.lineTo(-r * 0.25, 0);
    ctx.lineTo(-r * 0.36, r * 0.28);
    ctx.moveTo(r * 0.45, -r * 0.25);
    ctx.lineTo(r * 0.22, -r * 0.05);
    ctx.stroke();
  }

  // Aura glow kristal (terukur)
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const glowGrad = ctx.createRadialGradient(0, -24 + bob, 4, 0, -24 + bob, r * 0.72);
  glowGrad.addColorStop(0, isBlue ? 'rgba(96, 165, 250, 0.52)' : 'rgba(248, 113, 113, 0.52)');
  glowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glowGrad;
  ctx.beginPath();
  ctx.arc(0, -24 + bob, r * 0.72, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Kristal puncak Aether 2.5D multi-facet
  ctx.save();
  ctx.translate(0, -24 + bob);
  const cw = r * 0.30;
  const ch = r * 0.56;

  // Sisi kiri (terang)
  ctx.fillStyle = teamLight;
  ctx.beginPath();
  ctx.moveTo(0, -ch);
  ctx.lineTo(-cw, -ch * 0.12);
  ctx.lineTo(0, ch * 0.55);
  ctx.closePath();
  ctx.fill();

  // Sisi kanan (bayangan)
  ctx.fillStyle = teamDark;
  ctx.beginPath();
  ctx.moveTo(0, -ch);
  ctx.lineTo(cw, -ch * 0.12);
  ctx.lineTo(0, ch * 0.55);
  ctx.closePath();
  ctx.fill();

  // Sisi tengah atas
  ctx.fillStyle = teamColor;
  ctx.beginPath();
  ctx.moveTo(0, -ch);
  ctx.lineTo(-cw * 0.42, -ch * 0.08);
  ctx.lineTo(cw * 0.42, -ch * 0.08);
  ctx.closePath();
  ctx.fill();

  // Outline kristal
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(0, -ch);
  ctx.lineTo(cw, -ch * 0.12);
  ctx.lineTo(0, ch * 0.55);
  ctx.lineTo(-cw, -ch * 0.12);
  ctx.closePath();
  ctx.stroke();

  // Rim highlight tajam
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-cw * 0.72, -ch * 0.14);
  ctx.lineTo(0, -ch * 0.85);
  ctx.stroke();
  ctx.restore();

  // Garis laser lock-on dari kristal Base ke target yang sedang diserang
  const target = findTargetByKey(base.targetId);
  if (target) {
    const targetingPlayer = gameState.player && target === gameState.player;
    if (targetingPlayer) {
      ctx.save();
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.5)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([12, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, base.range || 420, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = targetingPlayer
      ? 'rgba(248, 113, 113, 0.85)'
      : isBlue
        ? 'rgba(96, 165, 250, 0.6)'
        : 'rgba(248, 113, 113, 0.6)';
    ctx.lineWidth = targetingPlayer ? 3.5 : 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -24 + bob);
    ctx.lineTo(target.x - base.x, target.y - base.y);
    ctx.stroke();
    ctx.restore();
  }

  // Health bar base
  const barW = 112;
  drawHealthBar(ctx, -r - 30, barW, 10, hpRatio, teamColor);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${Math.ceil(base.hp)} / ${base.maxHp}`, 0, -r - 35);

  ctx.restore();
}

export function renderTurret(ctx, turret, animFrame = 0) {
  if (!turret) return;
  const isBlue = turret.team === 'blue';
  const teamColor = isBlue ? '#3b82f6' : '#ef4444';
  const teamLight = isBlue ? '#93c5fd' : '#fca5a5';
  const r = turret.radius || 26;
  const hpRatio = turret.maxHp > 0 ? turret.hp / turret.maxHp : 0;

  ctx.save();
  ctx.translate(turret.x, turret.y);

  // Turret hancur -> puing batu
  if (turret.hp <= 0) {
    ctx.fillStyle = 'rgba(2, 6, 23, 0.55)';
    ctx.beginPath();
    ctx.ellipse(2, 4, r * 1.1, r * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const a = i * 1.6 + 0.3;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 10, Math.sin(a) * 7, 8 - i * 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // Cari target lock-on (sinkron dengan combat.js)
  const target = findTargetByKey(turret.targetId);

  // Cincin jangkauan halus saat mengunci player atau hero musuh
  if (target) {
    const targetingPlayer = gameState.player && target === gameState.player;
    if (targetingPlayer) {
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.48)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, turret.range || 350, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Garis laser lock-on dari kristal turret ke target
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = targetingPlayer
      ? 'rgba(248, 113, 113, 0.78)'
      : isBlue
        ? 'rgba(96, 165, 250, 0.52)'
        : 'rgba(248, 113, 113, 0.52)';
    ctx.lineWidth = targetingPlayer ? 3 : 2;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(target.x - turret.x, target.y - turret.y);
    ctx.stroke();
    ctx.restore();
  }

  // Bayangan matahari & AO
  ctx.fillStyle = 'rgba(2, 6, 23, 0.42)';
  ctx.beginPath();
  ctx.ellipse(8, 14, r * 1.15, r * 0.68, -0.1, 0, Math.PI * 2);
  ctx.fill();

  // Extrusion bawah menara batu
  ctx.save();
  ctx.translate(0, 10);
  drawPolygon(ctx, 6, r, Math.PI / 6);
  ctx.fillStyle = '#1e293b';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();

  // Tubuh heksagonal menara batu
  drawPolygon(ctx, 6, r, Math.PI / 6);
  const tGrad = ctx.createLinearGradient(-r, -r, r, r);
  tGrad.addColorStop(0, '#64748b');
  tGrad.addColorStop(0.6, '#475569');
  tGrad.addColorStop(1, '#334155');
  ctx.fillStyle = tGrad;
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Cincin aksen tim
  drawPolygon(ctx, 6, r * 0.78, Math.PI / 6);
  ctx.strokeStyle = teamColor;
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // Kepala turret berputar mengarah ke target
  const aimAngle = target
    ? Math.atan2(target.y - turret.y, target.x - turret.x)
    : isBlue
      ? 0
      : Math.PI;

  ctx.save();
  ctx.translate(0, -10);
  ctx.rotate(aimAngle);

  // Laras / fokus kristal
  ctx.fillStyle = '#94a3b8';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.fillRect(6, -5, 19, 10);
  ctx.strokeRect(6, -5, 19, 10);

  // Ujung glow laras
  ctx.fillStyle = teamLight;
  ctx.beginPath();
  ctx.arc(25, 0, 4, 0, Math.PI * 2);
  ctx.fill();

  // Kubah kepala
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.arc(0, 0, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.restore();

  // Permata puncak melayang
  const gemBob = Math.sin(animFrame * 0.1 + turret.x * 0.01) * 2.2;
  ctx.save();
  ctx.translate(0, -20 + gemBob);
  ctx.fillStyle = teamColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.lineTo(7, 0);
  ctx.lineTo(0, 8);
  ctx.lineTo(-7, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.beginPath();
  ctx.moveTo(0, -7);
  ctx.lineTo(-3.5, 0);
  ctx.lineTo(0, -1);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Health bar turret
  drawHealthBar(ctx, -r - 22, 64, 6, hpRatio, teamColor);

  ctx.restore();
}

export function renderStructures(ctx, animFrame = 0) {
  for (let i = 0; i < gameState.bases.length; i++) {
    renderHealFountain(ctx, gameState.bases[i], animFrame);
  }
  for (let i = 0; i < gameState.bases.length; i++) {
    renderBase(ctx, gameState.bases[i], animFrame);
  }
  for (let i = 0; i < gameState.turrets.length; i++) {
    renderTurret(ctx, gameState.turrets[i], animFrame);
  }
}
