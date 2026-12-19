/**
 * @file world.js
 * Hand-painted 2.5D world background renderer with grass, stone paths, and procedural accents.
 */

import { THEME_COLORS } from '../config.js';
import { gameState } from '../state.js';

export function renderWorld(ctx) {
  const w = gameState.arenaWidth;
  const h = gameState.arenaHeight;

  // Base grass background
  ctx.fillStyle = THEME_COLORS.grassBase;
  ctx.fillRect(0, 0, w, h);

  // Stone lanes (Top, Mid, Bot / Cross paths)
  ctx.fillStyle = THEME_COLORS.stonePath;
  
  if (gameState.mode === '3v3') {
    // Top lane
    ctx.fillRect(200, 500, w - 400, 160);
    // Mid lane
    ctx.fillRect(200, h / 2 - 80, w - 400, 160);
    // Bot lane
    ctx.fillRect(200, h - 660, w - 400, 160);
    // Cross connections
    ctx.fillRect(700, 500, 160, h - 1000);
    ctx.fillRect(w - 860, 500, 160, h - 1000);
  } else {
    // 1v1 Single mid lane
    ctx.fillRect(150, h / 2 - 100, w - 300, 200);
  }

  // Decorative bushes / hand-painted accents
  ctx.fillStyle = THEME_COLORS.bushColor;
  const bushSpots = [
    { x: w * 0.3, y: h * 0.3 },
    { x: w * 0.7, y: h * 0.3 },
    { x: w * 0.3, y: h * 0.7 },
    { x: w * 0.7, y: h * 0.7 },
    { x: w * 0.5, y: h * 0.2 },
    { x: w * 0.5, y: h * 0.8 }
  ];

  bushSpots.forEach(b => {
    ctx.beginPath();
    ctx.arc(b.x, b.y, 50, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 4;
    ctx.stroke();
  });

  // Arena outer border walls
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 24;
  ctx.strokeRect(12, 12, w - 24, h - 24);
}
