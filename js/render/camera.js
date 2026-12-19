/**
 * @file js/render/camera.js
 * Kontrol kamera smooth lerp dengan clamping aman (anti-negatif pada layar lebar)
 * serta efek camera shake ringan yang tidak merusak batas arena.
 *
 * Imports:
 * - gameState from ../state.js
 *
 * Named exports:
 * - triggerCameraShake
 * - getCameraOffset
 * - updateCamera
 */

import { gameState } from '../state.js';

let shakeOffsetX = 0;
let shakeOffsetY = 0;

export function triggerCameraShake(intensity = 6, duration = 0.16) {
  const safeIntensity = Number.isFinite(intensity) ? Math.max(0, intensity) : 0;
  const safeDuration = Number.isFinite(duration) ? Math.max(0, duration) : 0;
  if (safeIntensity >= (gameState.camera.shakeIntensity || 0)) {
    gameState.camera.shakeIntensity = safeIntensity;
  }
  gameState.camera.shakeTimer = Math.max(gameState.camera.shakeTimer || 0, safeDuration);
}

export function getCameraOffset() {
  return {
    x: gameState.camera.x + shakeOffsetX,
    y: gameState.camera.y + shakeOffsetY
  };
}

export function updateCamera(canvasWidth, canvasHeight, dt = 0.016) {
  const vw = Math.max(1, Number.isFinite(canvasWidth) ? canvasWidth : 1);
  const vh = Math.max(1, Number.isFinite(canvasHeight) ? canvasHeight : 1);
  const safeDt = Math.max(0, Math.min(0.05, Number.isFinite(dt) ? dt : 0.016));

  if (gameState.player && Number.isFinite(gameState.player.x) && Number.isFinite(gameState.player.y)) {
    const targetX = gameState.player.x - vw / 2;
    const targetY = gameState.player.y - vh / 2;

    // Smooth framerate-independent lerp
    const smooth = 1 - Math.exp(-8.5 * safeDt);
    const curX = Number.isFinite(gameState.camera.x) ? gameState.camera.x : targetX;
    const curY = Number.isFinite(gameState.camera.y) ? gameState.camera.y : targetY;

    gameState.camera.x = curX + (targetX - curX) * smooth;
    gameState.camera.y = curY + (targetY - curY) * smooth;
  }

  // Clamp agar kamera tidak pernah keluar batas arena atau bernilai negatif
  const maxX = Math.max(0, (gameState.arenaWidth || 0) - vw);
  const maxY = Math.max(0, (gameState.arenaHeight || 0) - vh);

  gameState.camera.x = Math.max(0, Math.min(maxX, gameState.camera.x || 0));
  gameState.camera.y = Math.max(0, Math.min(maxY, gameState.camera.y || 0));

  // Decay camera shake terpisah dari koordinat clamped
  if ((gameState.camera.shakeTimer || 0) > 0) {
    gameState.camera.shakeTimer = Math.max(0, gameState.camera.shakeTimer - safeDt);
    const power = gameState.camera.shakeIntensity || 0;
    shakeOffsetX = (Math.random() - 0.5) * 2 * power;
    shakeOffsetY = (Math.random() - 0.5) * 2 * power;
    if (gameState.camera.shakeTimer <= 0) {
      gameState.camera.shakeIntensity = 0;
      shakeOffsetX = 0;
      shakeOffsetY = 0;
    }
  } else {
    shakeOffsetX = 0;
    shakeOffsetY = 0;
  }
}
