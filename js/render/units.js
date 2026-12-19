/**
 * @file js/render/units.js
 * Renderer unit dengan kontras tim jelas (ring kaki Biru vs Merah), ambient occlusion,
 * siluet minion pedang & perisai, wrapper renderer hero 2.5D, shield bar, health bar,
 * badge level, dan name tag.
 *
 * Named exports:
 * - renderMinion
 * - renderHeroUnit
 */

const INK = '#0f172a';

function drawRoundedBox(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

export function renderMinion(ctx, minion, animFrame = 0) {
  if (!minion || minion.hp <= 0) return;
  const isBlue = minion.team === 'blue';
  const isShield = minion.minionType === 'shield';
  const teamColor = isBlue ? '#3b82f6' : '#ef4444';
  const teamDark = isBlue ? '#1d4ed8' : '#b91c1c';
  const teamLight = isBlue ? '#93c5fd' : '#fca5a5';
  const bob = Math.sin((animFrame || 0) * 0.14 + (minion.x || 0) * 0.05) * 1.1;
  const r = minion.radius || (isShield ? 14 : 12);

  ctx.save();
  ctx.translate(minion.x, minion.y);

  // Ring kontras tim di kaki
  ctx.strokeStyle = teamColor;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 7, r * 1.12, r * 0.65, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Ambient occlusion & bayangan matahari
  ctx.fillStyle = 'rgba(2, 6, 23, 0.38)';
  ctx.beginPath();
  ctx.ellipse(3, 10, r * 0.98, r * 0.56, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(0, bob);
  ctx.rotate(minion.angle || (isBlue ? 0 : Math.PI));

  if (isShield) {
    // Minion Perisai: lebih kekar dengan perisai lengkung di depan
    ctx.fillStyle = teamDark;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    drawRoundedBox(ctx, -r * 0.8, -r * 0.78, r * 1.45, r * 1.56, 6);
    ctx.fill();
    ctx.stroke();

    // Helm baja atas
    ctx.fillStyle = teamColor;
    ctx.beginPath();
    ctx.arc(-1, 0, r * 0.66, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Crest helm
    ctx.fillStyle = teamLight;
    ctx.beginPath();
    ctx.ellipse(-3, 0, r * 0.42, r * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Perisai depan lengkung cel-shaded
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.moveTo(r * 0.45, -r * 0.95);
    ctx.quadraticCurveTo(r * 1.25, 0, r * 0.45, r * 0.95);
    ctx.lineTo(r * 0.18, r * 0.7);
    ctx.quadraticCurveTo(r * 0.75, 0, r * 0.18, -r * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Rim cahaya perisai
    ctx.strokeStyle = teamLight;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(r * 0.56, -r * 0.62);
    ctx.quadraticCurveTo(r * 0.98, 0, r * 0.56, r * 0.62);
    ctx.stroke();
  } else {
    // Minion Pedang: ramping dengan bilah pedang baja
    // Bilah pedang kanan
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(r * 0.1, r * 0.45);
    ctx.lineTo(r * 1.45, r * 0.72);
    ctx.lineTo(r * 0.45, r * 0.16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Tubuh berjubah
    ctx.fillStyle = teamDark;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Bahu/armor atas
    ctx.fillStyle = teamColor;
    ctx.beginPath();
    ctx.arc(1, 0, r * 0.66, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rim highlight helm
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.beginPath();
    ctx.arc(-2, -3, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  // Health bar ringkas
  const barW = isShield ? 40 : 34;
  const barH = 4;
  const ratio = Math.max(0, Math.min(1, minion.maxHp > 0 ? minion.hp / minion.maxHp : 0));
  ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
  ctx.fillRect(-barW / 2 - 1, -r - 11, barW + 2, barH + 2);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(-barW / 2, -r - 10, barW, barH);
  ctx.fillStyle = isBlue ? '#60a5fa' : '#f87171';
  ctx.fillRect(-barW / 2, -r - 10, barW * ratio, barH);

  ctx.restore();
}

export function renderHeroUnit(ctx, hero, animFrame = 0) {
  if (!hero || hero.hp <= 0) return;

  const isBlue = hero.team === 'blue';
  const teamColor = isBlue ? '#3b82f6' : '#ef4444';
  const teamLight = isBlue ? '#93c5fd' : '#fca5a5';
  const r = hero.radius || 20;
  const hpRatio = Math.max(0, Math.min(1, hero.maxHp > 0 ? hero.hp / hero.maxHp : 0));
  const shieldVal = Math.max(0, hero.shield || 0);
  const shieldRatio = Math.min(1, hero.maxHp > 0 ? shieldVal / hero.maxHp : 0);

  ctx.save();

  // Halo emas tipis untuk hero pemain agar mudah dilacak saat teamfight ramai
  if (hero.isPlayer) {
    ctx.save();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(hero.x, hero.y, r + 9, animFrame * 0.02, animFrame * 0.02 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Ring kontras tim di kaki hero (terpisah total dari aksen warna hero)
  ctx.fillStyle = isBlue ? 'rgba(59, 130, 246, 0.14)' : 'rgba(239, 68, 68, 0.14)';
  ctx.beginPath();
  ctx.arc(hero.x, hero.y, r + 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = teamColor;
  ctx.lineWidth = hero.isPlayer ? 3.2 : 2.6;
  ctx.beginPath();
  ctx.arc(hero.x, hero.y, r + 4, 0, Math.PI * 2);
  ctx.stroke();

  // Aura perisai aktif jika memiliki shield
  if (shieldVal > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(hero.x, hero.y, r + 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Delegasi ke renderer vektor 2.5D khas masing-masing hero
  if (typeof hero.render === 'function') {
    hero.render(ctx, hero.x, hero.y, hero.angle || 0, teamColor, animFrame);
  } else {
    ctx.fillStyle = hero.accentColor || teamColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(hero.x, hero.y, r * 0.85, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Bar HP + Shield + Badge Level di atas kepala hero
  const barW = 58;
  const barH = 7;
  const barX = hero.x - barW / 2 + 4;
  const barY = hero.y - r - 20;

  // Background bar
  ctx.fillStyle = 'rgba(2, 6, 23, 0.9)';
  ctx.fillRect(barX - 1, barY - 1, barW + 2, barH + 2);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(barX, barY, barW, barH);

  // Fill HP
  ctx.fillStyle = hero.isPlayer ? '#22c55e' : teamColor;
  ctx.fillRect(barX, barY, barW * hpRatio, barH);

  // Fill Shield overlay di ujung bar HP
  if (shieldRatio > 0) {
    const sw = Math.min(barW, barW * shieldRatio);
    ctx.fillStyle = 'rgba(186, 230, 253, 0.92)';
    ctx.fillRect(barX, barY, sw, barH * 0.55);
  }

  // Segment ticks agar mudah membaca jumlah HP
  ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
  for (let i = 1; i < 4; i++) {
    ctx.fillRect(barX + (barW * i) / 4, barY, 1, barH);
  }

  // Rim highlight atas HP bar
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.fillRect(barX, barY, barW * hpRatio, 2);

  // Badge Level
  const lvl = hero.level || 1;
  ctx.fillStyle = '#0f172a';
  ctx.strokeStyle = hero.isPlayer ? '#fbbf24' : teamLight;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(barX - 8, barY + barH * 0.5, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 9px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(lvl), barX - 8, barY + barH * 0.5 + 0.5);
  ctx.textBaseline = 'alphabetic';

  // Name tag dengan outline tipis agar terbaca di rumput maupun stone lane
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(2, 6, 23, 0.92)';
  ctx.strokeText(hero.name || 'Hero', hero.x + 2, barY - 5);
  ctx.fillStyle = hero.isPlayer ? '#fde68a' : '#f8fafc';
  ctx.fillText(hero.name || 'Hero', hero.x + 2, barY - 5);

  ctx.restore();
}
