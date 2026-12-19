/**
 * @file js/render/world.js
 * Renderer lantai arena Hand-Painted 2.5D Stylized Vector dengan offscreen canvas
 * procedural cache sekali per mode (rumput matte desaturated, stone lane bertekstur,
 * river crossing, base sanctuary, semak/bush berlapis, dan dinding batu luar).
 *
 * Imports:
 * - THEME_COLORS from ../config.js
 * - gameState from ../state.js
 * - getArenaLanes, getArenaBushes from ../arena.js
 *
 * Named exports:
 * - invalidateWorldCache
 * - renderWorld
 */

import { THEME_COLORS } from '../config.js';
import { gameState } from '../state.js';
import { getArenaLanes, getArenaBushes } from '../arena.js';

let cachedCanvas = null;
let cachedKey = '';

function createSeededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function drawRoundedRect(ctx, x, y, w, h, r) {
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

function drawGrassBase(ctx, w, h, rng) {
  // Palet rumput matte & desaturated agar siluet hero dan VFX selalu menonjol
  const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.1, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
  bgGrad.addColorStop(0, '#2a3a31');
  bgGrad.addColorStop(0.55, '#21302a');
  bgGrad.addColorStop(1, '#16211e');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  // Bercak tonal painterly (glade cahaya lembut & area lembab)
  const patchCount = Math.min(90, Math.floor((w * h) / 110000));
  for (let i = 0; i < patchCount; i++) {
    const px = rng() * w;
    const py = rng() * h;
    const rx = 70 + rng() * 170;
    const ry = rx * (0.55 + rng() * 0.35);
    const isWarm = rng() > 0.45;
    ctx.fillStyle = isWarm ? 'rgba(74, 102, 74, 0.08)' : 'rgba(15, 25, 24, 0.13)';
    ctx.beginPath();
    ctx.ellipse(px, py, rx, ry, rng() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Noise prosedural halus berupa helai rumput & kerikil mikro
  const tuftCount = Math.min(1400, Math.floor((w * h) / 6800));
  ctx.lineCap = 'round';
  for (let i = 0; i < tuftCount; i++) {
    const tx = 36 + rng() * (w - 72);
    const ty = 36 + rng() * (h - 72);
    if (rng() > 0.16) {
      const len = 5 + rng() * 7;
      ctx.strokeStyle = rng() > 0.5 ? 'rgba(94, 128, 92, 0.20)' : 'rgba(18, 28, 24, 0.25)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(tx - 2 + rng() * 4, ty - len);
      ctx.stroke();
    } else {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(148, 163, 184, 0.14)' : 'rgba(15, 23, 42, 0.20)';
      ctx.beginPath();
      ctx.ellipse(tx, ty, 2 + rng() * 3.5, 1.4 + rng() * 2, rng() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawRiver(ctx, w, h, rng) {
  const rx = w * 0.5;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(rx - 95, 0);
  ctx.bezierCurveTo(rx - 40, h * 0.26, rx - 135, h * 0.65, rx - 80, h);
  ctx.lineTo(rx + 80, h);
  ctx.bezierCurveTo(rx + 135, h * 0.65, rx + 40, h * 0.26, rx + 95, 0);
  ctx.closePath();

  // Tepi lumpur/batu sungai
  ctx.fillStyle = 'rgba(26, 38, 38, 0.85)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(120, 145, 140, 0.22)';
  ctx.lineWidth = 10;
  ctx.stroke();

  // Aliran air desaturated teal-slate
  ctx.save();
  ctx.clip();
  const riverGrad = ctx.createLinearGradient(rx - 100, 0, rx + 100, 0);
  riverGrad.addColorStop(0, '#223842');
  riverGrad.addColorStop(0.5, '#2b4f5c');
  riverGrad.addColorStop(1, '#223842');
  ctx.fillStyle = riverGrad;
  ctx.fillRect(rx - 160, 0, 320, h);

  // Garis arus lembut
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.10)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 42; i++) {
    const sx = rx - 65 + rng() * 130;
    const sy = rng() * h;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(sx + (rng() - 0.5) * 18, sy + 28, sx + (rng() - 0.5) * 10, sy + 56);
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
}

function drawFlagstoneStrip(ctx, x, y, w, h, rng) {
  ctx.save();
  // Tepi tanah / bevel luar jalur batu
  drawRoundedRect(ctx, x - 12, y - 12, w + 24, h + 24, 42);
  ctx.fillStyle = 'rgba(15, 22, 20, 0.52)';
  ctx.fill();

  drawRoundedRect(ctx, x - 5, y - 5, w + 10, h + 10, 36);
  ctx.fillStyle = '#333d42';
  ctx.fill();

  // Permukaan batu matte
  drawRoundedRect(ctx, x, y, w, h, 32);
  const stoneGrad = ctx.createLinearGradient(x, y, x, y + h);
  stoneGrad.addColorStop(0, '#4f5a60');
  stoneGrad.addColorStop(0.5, '#465159');
  stoneGrad.addColorStop(1, '#39434b');
  ctx.fillStyle = stoneGrad;
  ctx.fill();

  ctx.clip();

  // Grid paving hand-painted
  const stepX = 68;
  const stepY = 56;
  ctx.lineWidth = 1.5;
  for (let gy = y - stepY; gy < y + h + stepY; gy += stepY) {
    const rowShift = ((Math.floor(gy / stepY) % 2) * stepX) * 0.5;
    for (let gx = x - stepX; gx < x + w + stepX; gx += stepX) {
      const bx = gx + rowShift + (rng() - 0.5) * 5;
      const by = gy + (rng() - 0.5) * 4;
      const bw = stepX - 6;
      const bh = stepY - 6;
      const shade = 0.03 + rng() * 0.06;
      ctx.fillStyle = rng() > 0.45 ? `rgba(226, 232, 240, ${shade})` : `rgba(15, 23, 42, ${shade * 1.4})`;
      drawRoundedRect(ctx, bx, by, bw, bh, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
      ctx.stroke();
    }
  }

  // Rim cahaya tipis sisi atas jalur
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + 20, y + 3);
  ctx.lineTo(x + w - 20, y + 3);
  ctx.stroke();
  ctx.restore();
}

function drawSanctuaryPlatform(ctx, cx, cy, radius, teamColor) {
  ctx.save();
  ctx.translate(cx, cy);

  // AO luar
  ctx.fillStyle = 'rgba(2, 6, 23, 0.42)';
  ctx.beginPath();
  ctx.arc(4, 6, radius + 16, 0, Math.PI * 2);
  ctx.fill();

  // Pelataran oktagonal batu
  const sides = 8;
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = (Math.PI * 2 * i) / sides + Math.PI / 8;
    const px = Math.cos(a) * radius;
    const py = Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();

  const pGrad = ctx.createRadialGradient(-radius * 0.2, -radius * 0.2, 10, 0, 0, radius);
  pGrad.addColorStop(0, '#5a6670');
  pGrad.addColorStop(0.7, '#414c56');
  pGrad.addColorStop(1, '#2c353e');
  ctx.fillStyle = pGrad;
  ctx.fill();
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 5;
  ctx.stroke();

  // Inlay rune tim
  ctx.strokeStyle = teamColor;
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.78, 0, Math.PI * 2);
  ctx.stroke();

  ctx.setLineDash([12, 10]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.restore();
}

function drawBushCluster(ctx, x, y, r, rng) {
  ctx.save();
  ctx.translate(x, y);

  // Bayangan bawah arah matahari
  ctx.fillStyle = 'rgba(2, 6, 23, 0.38)';
  ctx.beginPath();
  ctx.ellipse(7, 10, r * 1.05, r * 0.82, 0, 0, Math.PI * 2);
  ctx.fill();

  const blobs = [];
  const count = 6;
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + rng() * 0.45;
    const dist = r * (0.28 + rng() * 0.22);
    blobs.push({
      x: Math.cos(angle) * dist,
      y: Math.sin(angle) * dist,
      rad: r * (0.42 + rng() * 0.16)
    });
  }
  blobs.push({ x: 0, y: -r * 0.06, rad: r * 0.54 });

  // Outline tinta gelap luar
  ctx.fillStyle = '#071c16';
  for (let i = 0; i < blobs.length; i++) {
    const b = blobs[i];
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.rad + 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Layer gelap bawah (extrusion 2.5D)
  ctx.fillStyle = '#064e3b';
  for (let i = 0; i < blobs.length; i++) {
    const b = blobs[i];
    ctx.beginPath();
    ctx.arc(b.x, b.y + 3, b.rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Layer daun utama matte
  ctx.fillStyle = THEME_COLORS.bushColor || '#0f5c45';
  for (let i = 0; i < blobs.length; i++) {
    const b = blobs[i];
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.rad * 0.94, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cel-shaded rim highlight kiri-atas
  ctx.fillStyle = 'rgba(110, 231, 183, 0.24)';
  for (let i = 0; i < blobs.length; i++) {
    const b = blobs[i];
    ctx.beginPath();
    ctx.arc(b.x - b.rad * 0.22, b.y - b.rad * 0.24, b.rad * 0.44, 0, Math.PI * 2);
    ctx.fill();
  }

  // Aksen daun tajam kecil
  ctx.strokeStyle = 'rgba(167, 243, 208, 0.22)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const lx = (rng() - 0.5) * r * 0.9;
    const ly = (rng() - 0.5) * r * 0.8;
    ctx.beginPath();
    ctx.arc(lx, ly, 5 + rng() * 5, Math.PI * 1.1, Math.PI * 1.75);
    ctx.stroke();
  }

  ctx.restore();
}

function drawOuterWalls(ctx, w, h) {
  const t = 28;
  ctx.save();
  // Shadow dalam dinding
  ctx.strokeStyle = 'rgba(2, 6, 23, 0.55)';
  ctx.lineWidth = t + 14;
  ctx.strokeRect(t * 0.5, t * 0.5, w - t, h - t);

  // Tubuh dinding batu
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = t;
  ctx.strokeRect(t * 0.5, t * 0.5, w - t, h - t);

  // Highlight cel-shaded atas/kiri dinding
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.16)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(t, h - t);
  ctx.lineTo(t, t);
  ctx.lineTo(w - t, t);
  ctx.stroke();

  // Bastion sudut
  const corners = [
    [0, 0],
    [w - 48, 0],
    [0, h - 48],
    [w - 48, h - 48]
  ];
  corners.forEach(([cx, cy]) => {
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, cx + 2, cy + 2, 44, 44, 10);
    ctx.fill();
    ctx.stroke();
  });
  ctx.restore();
}

function buildWorldCache(mode, w, h) {
  const offscreen = document.createElement('canvas');
  offscreen.width = w;
  offscreen.height = h;
  const octx = offscreen.getContext('2d');
  if (!octx) return offscreen;

  const seed = mode === '3v3' ? 202633 : 202611;
  const rng = createSeededRandom(seed);
  const is3v3 = mode === '3v3';

  // 1. Lantai rumput dasar + noise halus
  drawGrassBase(octx, w, h, rng);

  // 2. Sungai crossing tengah (khusus 3v3)
  if (is3v3) {
    drawRiver(octx, w, h, rng);
  }

  // 3. Jalur batu penghubung sisi base (3v3) & lane utama
  const lanes = getArenaLanes(mode);
  if (is3v3 && lanes.length === 3) {
    const topY = lanes[0].y;
    const botY = lanes[2].y;
    // Koridor penghubung belakang base kiri & kanan
    drawFlagstoneStrip(octx, 190, topY - 40, 130, botY - topY + 80, rng);
    drawFlagstoneStrip(octx, w - 320, topY - 40, 130, botY - topY + 80, rng);
    // Koridor tengah jungle connector
    drawFlagstoneStrip(octx, 510, topY, 96, botY - topY, rng);
    drawFlagstoneStrip(octx, w - 606, topY, 96, botY - topY, rng);
  }

  lanes.forEach((lane) => {
    const half = lane.width / 2;
    drawFlagstoneStrip(octx, lane.startX - 50, lane.y - half, lane.endX - lane.startX + 100, lane.width, rng);
  });

  // Medallion skirmish di tengah arena
  octx.save();
  octx.translate(w * 0.5, h * 0.5);
  octx.fillStyle = 'rgba(226, 232, 240, 0.06)';
  octx.strokeStyle = 'rgba(251, 191, 36, 0.24)';
  octx.lineWidth = 4;
  octx.beginPath();
  octx.arc(0, 0, is3v3 ? 112 : 90, 0, Math.PI * 2);
  octx.fill();
  octx.stroke();

  octx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
  octx.lineWidth = 2;
  octx.beginPath();
  octx.arc(0, 0, is3v3 ? 86 : 66, 0, Math.PI * 2);
  octx.stroke();

  // Simbol kompas/aether sederhana
  octx.fillStyle = 'rgba(251, 191, 36, 0.14)';
  for (let i = 0; i < 4; i++) {
    octx.save();
    octx.rotate((Math.PI * 0.5) * i);
    octx.beginPath();
    octx.moveTo(0, -(is3v3 ? 72 : 54));
    octx.lineTo(12, 0);
    octx.lineTo(0, 12);
    octx.lineTo(-12, 0);
    octx.closePath();
    octx.fill();
    octx.restore();
  }
  octx.restore();

  // 4. Pelataran base kiri (Biru) & kanan (Merah)
  const baseOffsetX = is3v3 ? 250 : 200;
  drawSanctuaryPlatform(octx, baseOffsetX, h / 2, is3v3 ? 155 : 135, THEME_COLORS.blueTeam);
  drawSanctuaryPlatform(octx, w - baseOffsetX, h / 2, is3v3 ? 155 : 135, THEME_COLORS.redTeam);

  // 5. Semak/bush 2.5D
  const bushes = getArenaBushes(mode);
  bushes.forEach((b) => drawBushCluster(octx, b.x, b.y, b.r || 52, rng));

  // 6. Dinding perimeter luar
  drawOuterWalls(octx, w, h);

  return offscreen;
}

export function invalidateWorldCache() {
  cachedCanvas = null;
  cachedKey = '';
}

export function renderWorld(ctx) {
  const mode = gameState.mode === '1v1' ? '1v1' : '3v3';
  const w = Math.max(1, gameState.arenaWidth || 3200);
  const h = Math.max(1, gameState.arenaHeight || 3200);
  const nextKey = `${mode}_${w}x${h}`;

  if (!cachedCanvas || cachedKey !== nextKey) {
    cachedCanvas = buildWorldCache(mode, w, h);
    cachedKey = nextKey;
  }

  ctx.drawImage(cachedCanvas, 0, 0);
}
