/**
 * @file js/game.js
 * Integrasi penuh seluruh modul Aether Arena, loop requestAnimationFrame stabil
 * (dt clamped maks 0.05s), ResizeObserver + DPR scaling, dan urutan render wajib:
 * lantai -> heal fountain -> minion -> hero -> base/turret -> proyektil/slash ->
 * partikel -> floating text -> HUD/minimap.
 *
 * Imports:
 * - gameState from ./state.js
 * - ARENA_CONFIG, PERF_CONFIG from ./config.js
 * - initInputHandlers, updateInputMovement from ./input.js
 * - updatePhysics from ./physics.js
 * - updateCombat, executeBasicAttack, executeHeroSkill from ./combat.js
 * - updateAI from ./ai.js
 * - updateVFX, renderProjectiles, renderVFX, renderFloatingTexts from ./vfx.js
 * - renderWorld from ./render/world.js
 * - renderHealFountain, renderBase, renderTurret from ./render/structures.js
 * - renderMinion, renderHeroUnit from ./render/units.js
 * - renderMinimap from ./render/minimap.js
 * - updateCamera, getCameraOffset, triggerCameraShake from ./render/camera.js
 * - initLoginUI, showScreen from ./ui/login.js
 * - initMenuUI, updateAccountUI from ./ui/menu.js
 * - initHudUI, updateHudDisplay from ./ui/hud.js
 * - initGameOverUI from ./ui/gameover.js
 * - initAuth from ./auth.js
 * - spawnMinionWave from ./arena.js
 *
 * Named exports:
 * - initGame
 */

import { gameState } from './state.js';
import { ARENA_CONFIG, PERF_CONFIG } from './config.js';
import { initInputHandlers, updateInputMovement } from './input.js';
import { updatePhysics } from './physics.js';
import { updateCombat, executeBasicAttack, executeHeroSkill } from './combat.js';
import { updateAI } from './ai.js';
import {
  updateVFX,
  renderProjectiles,
  renderVFX,
  renderFloatingTexts
} from './vfx.js';
import { renderWorld } from './render/world.js';
import { renderHealFountain, renderBase, renderTurret } from './render/structures.js';
import { renderMinion, renderHeroUnit } from './render/units.js';
import { renderMinimap } from './render/minimap.js';
import { updateCamera, getCameraOffset, triggerCameraShake } from './render/camera.js';
import { initLoginUI, showScreen } from './ui/login.js';
import { initMenuUI, updateAccountUI } from './ui/menu.js';
import { initHudUI, updateHudDisplay } from './ui/hud.js';
import { initGameOverUI } from './ui/gameover.js';
import { initAuth } from './auth.js';
import { spawnMinionWave } from './arena.js';

let canvas = null;
let ctx = null;
let minimapCanvas = null;
let minimapCtx = null;
let arenaShell = null;
let viewportWidth = 0;
let viewportHeight = 0;
let currentDpr = 1;
let resizeObserver = null;
let lastTime = performance.now();
let animFrameCounter = 0;

export function initGame() {
  arenaShell = document.getElementById('arenaShell');
  canvas = document.getElementById('gameCanvas');
  if (canvas) ctx = canvas.getContext('2d');

  minimapCanvas = document.getElementById('minimapCanvas');
  if (minimapCanvas) minimapCtx = minimapCanvas.getContext('2d');

  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
  window.addEventListener('orientationchange', resizeCanvas);
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', resizeCanvas);
  }
  if (typeof ResizeObserver !== 'undefined' && (arenaShell || canvas)) {
    resizeObserver = new ResizeObserver(() => resizeCanvas());
    resizeObserver.observe(arenaShell || canvas);
  }

  initInputHandlers();
  initLoginUI(() => {
    updateAccountUI();
  });
  initMenuUI();
  initHudUI();
  initGameOverUI();

  showScreen('login');

  initAuth((user) => {
    updateAccountUI();
    if (user) {
      if (gameState.currentScreen === 'login') {
        showScreen('menu');
      }
    } else if (!gameState.auth.isGuest) {
      showScreen('login');
    }
  });

  lastTime = performance.now();
  requestAnimationFrame(gameLoop);
}

function resizeCanvas() {
  if (!canvas) return;
  const host = arenaShell || canvas.parentElement || document.documentElement;
  const rect = host.getBoundingClientRect();
  const nextWidth = Math.max(
    1,
    Math.round(rect.width || canvas.clientWidth || document.documentElement.clientWidth)
  );
  const nextHeight = Math.max(
    1,
    Math.round(rect.height || canvas.clientHeight || document.documentElement.clientHeight)
  );
  const nextDpr = Math.min(window.devicePixelRatio || 1, 2);

  if (
    nextWidth === viewportWidth &&
    nextHeight === viewportHeight &&
    nextDpr === currentDpr
  ) {
    return;
  }

  viewportWidth = nextWidth;
  viewportHeight = nextHeight;
  currentDpr = nextDpr;

  canvas.width = Math.round(viewportWidth * currentDpr);
  canvas.height = Math.round(viewportHeight * currentDpr);
  if (ctx) {
    ctx.setTransform(currentDpr, 0, 0, currentDpr, 0, 0);
  }
}

function resolveAimVector(player) {
  if (gameState.input.moveVector.x !== 0 || gameState.input.moveVector.y !== 0) {
    const mag = Math.hypot(gameState.input.moveVector.x, gameState.input.moveVector.y) || 1;
    gameState.input.aimVector.x = gameState.input.moveVector.x / mag;
    gameState.input.aimVector.y = gameState.input.moveVector.y / mag;
  } else if (player && Number.isFinite(player.angle)) {
    gameState.input.aimVector.x = Math.cos(player.angle);
    gameState.input.aimVector.y = Math.sin(player.angle);
  }
  return gameState.input.aimVector;
}

function gameLoop(timestamp) {
  let dt = (timestamp - lastTime) / 1000;
  lastTime = timestamp;
  if (!Number.isFinite(dt) || dt < 0) dt = 0;
  if (dt > PERF_CONFIG.maxDeltaTime) dt = PERF_CONFIG.maxDeltaTime;

  if (gameState.currentScreen === 'playing') {
    // Update timer match
    gameState.matchTime = Math.max(0, gameState.matchTime - dt);
    gameState.elapsedTime += dt;

    // Timer wave minion (inisialisasi timestamp pertama agar tidak dobel wave)
    const config = ARENA_CONFIG[gameState.mode] || ARENA_CONFIG['3v3'];
    if (gameState.lastMinionSpawnTime === 0) {
      gameState.lastMinionSpawnTime = timestamp;
    } else if (timestamp - gameState.lastMinionSpawnTime > config.spawnInterval) {
      spawnMinionWave();
      gameState.lastMinionSpawnTime = timestamp;
    }

    // Input, AI, Physics, Combat, VFX
    updateInputMovement(dt);
    updateAI(dt);
    updatePhysics(dt);

    const player = gameState.player;
    if (player && player.hp > 0) {
      const aim = resolveAimVector(player);

      // Skill 1 / 2 / 3 (J / K / L atau 1 / 2 / 3 atau tombol sentuh)
      if (gameState.input.skillTriggered !== null) {
        const skillIdx = gameState.input.skillTriggered - 1;
        const fired = executeHeroSkill(player, skillIdx, aim.x, aim.y);
        if (fired && skillIdx === 2) {
          triggerCameraShake(5.5, 0.16);
        }
        gameState.input.skillTriggered = null;
      }

      // Basic attack (di-throttle otomatis oleh player.attackCooldown)
      if (gameState.input.basicAttacking) {
        executeBasicAttack(player, aim.x, aim.y);
      }
    } else {
      gameState.input.skillTriggered = null;
    }

    updateCombat(dt);
    updateVFX(dt);

    // Update kamera dengan ukuran viewport logis & dt
    if (canvas && viewportWidth > 0 && viewportHeight > 0) {
      updateCamera(viewportWidth, viewportHeight, dt);
    }

    updateHudDisplay();
  }

  // Render frame hanya perlu saat bermain/gameover agar tidak boros di login/menu
  if (ctx && canvas && (gameState.currentScreen === 'playing' || gameState.currentScreen === 'gameover')) {
    const cam = getCameraOffset();
    ctx.setTransform(currentDpr, 0, 0, currentDpr, 0, 0);
    ctx.clearRect(0, 0, viewportWidth, viewportHeight);

    ctx.save();
    ctx.translate(-cam.x, -cam.y);

    // 1. Lantai arena (cached offscreen canvas)
    renderWorld(ctx);

    // 2. Heal fountain rings di bawah unit
    for (let i = 0; i < gameState.bases.length; i++) {
      renderHealFountain(ctx, gameState.bases[i], animFrameCounter);
    }

    // 3. Minion (ring kaki, bayangan, siluet pedang/perisai)
    for (let i = 0; i < gameState.minions.length; i++) {
      renderMinion(ctx, gameState.minions[i], animFrameCounter);
    }

    // 4. Hero (ring tim, bayangan, renderer 2.5D unik, HP/shield/level)
    for (let i = 0; i < gameState.heroes.length; i++) {
      renderHeroUnit(ctx, gameState.heroes[i], animFrameCounter);
    }

    // 5. Struktur Base & Turret
    for (let i = 0; i < gameState.bases.length; i++) {
      renderBase(ctx, gameState.bases[i], animFrameCounter);
    }
    for (let i = 0; i < gameState.turrets.length; i++) {
      renderTurret(ctx, gameState.turrets[i], animFrameCounter);
    }

    // 6. Proyektil & slash
    renderProjectiles(ctx);

    // 7. Partikel VFX (additive terukur)
    renderVFX(ctx);

    // 8. Floating damage / gold / heal text
    renderFloatingTexts(ctx);

    ctx.restore();

    // 9. Minimap adaptif
    if (minimapCtx) {
      renderMinimap(minimapCtx, viewportWidth, viewportHeight);
    }
  }

  animFrameCounter++;
  requestAnimationFrame(gameLoop);
}

window.addEventListener('DOMContentLoaded', initGame);
