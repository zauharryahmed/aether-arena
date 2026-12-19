/**
 * @file camera.js
 * Camera positioning, clamping, and screen shake.
 */

import { gameState } from '../state.js';

export function updateCamera(canvasWidth, canvasHeight) {
  if (!gameState.player) return;

  const targetX = gameState.player.x - canvasWidth / 2;
  const targetY = gameState.player.y - canvasHeight / 2;

  // Smooth lerp camera towards player
  gameState.camera.x += (targetX - gameState.camera.x) * 0.1;
  gameState.camera.y += (targetY - gameState.camera.y) * 0.1;

  // Clamp camera to arena bounds
  const maxX = gameState.arenaWidth - canvasWidth;
  const maxY = gameState.arenaHeight - canvasHeight;

  gameState.camera.x = Math.max(0, Math.min(maxX, gameState.camera.x));
  gameState.camera.y = Math.max(0, Math.min(maxY, gameState.camera.y));
}
