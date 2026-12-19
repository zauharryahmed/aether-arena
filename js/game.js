/**
 * @file game.js
 * Integration of all modules, requestAnimationFrame loop, mandatory render order, and lifecycle management.
 */

import { gameState } from './state.js';
import { ARENA_CONFIG, PERF_CONFIG } from './config.js';
import { initInputHandlers, updateInputMovement } from './input.js';
import { updatePhysics } from './physics.js';
import { updateCombat } from './combat.js';
import { updateAI } from './ai.js';
import { updateVFX, renderVFX } from './vfx.js';
import { renderWorld } from './render/world.js';
import { renderBase, renderTurret } from './render/structures.js';
import { renderMinion, renderHeroUnit } from './render/units.js';
import { renderMinimap } from './render/minimap.js';
import { updateCamera } from './render/camera.js';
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

  requestAnimationFrame(gameLoop);
}

function resizeCanvas() {
  if (!canvas) return;
  const host = arenaShell || canvas.parentElement || document.documentElement;
  const rect = host.getBoundingClientRect();
  const nextWidth = Math.max(1, Math.round(rect.width || canvas.clientWidth || document.documentElement.clientWidth));
  const nextHeight = Math.max(1, Math.round(rect.height || canvas.clientHeight || document.documentElement.clientHeight));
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

function gameLoop(timestamp) {
  let dt = (timestamp - lastTime) / 1000;
  lastTime = timestamp;
  if (dt > PERF_CONFIG.maxDeltaTime) dt = PERF_CONFIG.maxDeltaTime;

  if (gameState.currentScreen === 'playing') {
    // Update match time
    gameState.matchTime = Math.max(0, gameState.matchTime - dt);
    gameState.elapsedTime += dt;

    // Minion wave spawning timer
    const config = ARENA_CONFIG[gameState.mode];
    if (timestamp - gameState.lastMinionSpawnTime > config.spawnInterval) {
      spawnMinionWave();
      gameState.lastMinionSpawnTime = timestamp;
    }

    // Input & Physics & Combat & AI & VFX
    updateInputMovement(dt);
    updateAI(dt);
    updatePhysics(dt);
    updateCombat(dt);
    updateVFX(dt);

    // Skill trigger check
    if (gameState.input.skillTriggered !== null && gameState.player) {
      const skillIdx = gameState.input.skillTriggered - 1;
      const skill = gameState.player.skills[skillIdx];
      if (skill) {
        // Spawn skill projectile or AOE
        gameState.projectiles.push({
          x: gameState.player.x,
          y: gameState.player.y,
          vx: gameState.input.aimVector.x * 400,
          vy: gameState.input.aimVector.y * 400,
          damage: skill.damage || 200,
          range: skill.range || 300,
          team: gameState.player.team,
          owner: gameState.player,
          life: 1.0
        });
      }
      gameState.input.skillTriggered = null;
    }

    // Basic attack trigger check
    if (gameState.input.basicAttacking && gameState.player) {
      if (Math.random() < 0.15) { // throttle basic attack rate
        gameState.projectiles.push({
          x: gameState.player.x,
          y: gameState.player.y,
          vx: gameState.input.aimVector.x * 500,
          vy: gameState.input.aimVector.y * 500,
          damage: gameState.player.attackPower || 100,
          range: gameState.player.attackRange || 300,
          team: gameState.player.team,
          owner: gameState.player,
          life: 0.8
        });
      }
    }

    // Camera update (logical CSS pixel dimensions)
    if (canvas && viewportWidth > 0 && viewportHeight > 0) {
      updateCamera(viewportWidth, viewportHeight);
    }

    updateHudDisplay();
  }

  // Mandatory Render Order
  if (ctx && canvas) {
    ctx.setTransform(currentDpr, 0, 0, currentDpr, 0, 0);
    ctx.clearRect(0, 0, viewportWidth, viewportHeight);

    ctx.save();
    // Apply camera translation
    ctx.translate(-gameState.camera.x, -gameState.camera.y);

    // 1. Floor / World
    renderWorld(ctx);

    // 2. Bases & Turrets
    gameState.bases.forEach(base => renderBase(ctx, base));
    gameState.turrets.forEach(turret => renderTurret(ctx, turret));

    // 3. Minions
    gameState.minions.forEach(minion => renderMinion(ctx, minion));

    // 4. Heroes
    gameState.heroes.forEach(hero => renderHeroUnit(ctx, hero, animFrameCounter));

    // 5. Projectiles & Slash Effects
    gameState.projectiles.forEach(p => {
      ctx.fillStyle = p.team === 'blue' ? '#60a5fa' : '#f87171';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
      ctx.fill();
    });

    // 6. Particles
    renderVFX(ctx);

    ctx.restore();

    // 7. Minimap
    if (minimapCtx) {
      renderMinimap(minimapCtx);
    }
  }

  animFrameCounter++;
  requestAnimationFrame(gameLoop);
}

// Start game on DOMContentLoaded
window.addEventListener('DOMContentLoaded', initGame);
