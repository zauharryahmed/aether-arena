/**
 * @file js/state.js
 * State terpusat aplikasi ('login' | 'menu' | 'hero' | 'playing' | 'gameover'),
 * array entity/VFX, banner notifikasi, status toko item, kamera, dan reset bersih (bebas NaN).
 *
 * Imports:
 * - ARENA_MODES, ARENA_CONFIG from ./config.js
 *
 * Named exports:
 * - gameState
 * - resetMatchState
 */

import { ARENA_MODES, ARENA_CONFIG } from './config.js';

export const gameState = {
  currentScreen: 'login', // 'login' | 'menu' | 'hero' | 'playing' | 'gameover'
  mode: ARENA_MODES.MODE_3V3,
  selectedRole: 'tank',
  selectedHeroId: 'valiant',

  // Match Progress
  matchTime: 180,
  elapsedTime: 0,
  blueKills: 0,
  redKills: 0,
  winner: null, // 'blue' | 'red' | null
  firstBloodClaimed: false,
  passiveTickAccum: 0,

  // Transient UI state inside match
  shopOpen: false,
  banner: {
    text: '',
    type: 'info', // 'info' | 'gold' | 'danger' | 'success'
    timer: 0
  },

  // Player Data (single source of truth untuk gold di playerStats.gold & player.gold)
  player: null,
  playerStats: {
    gold: 300
  },
  auth: {
    user: null,
    isGuest: false,
    entered: false
  },

  // Camera
  camera: {
    x: 0,
    y: 0,
    shakeTimer: 0,
    shakeIntensity: 0
  },

  // Entities & Collections
  heroes: [],
  minions: [],
  turrets: [],
  bases: [],
  projectiles: [],
  vfxParticles: [],
  floatingTexts: [],

  // Input tracking
  input: {
    joystickActive: false,
    joystickPointerId: null,
    joystickStart: { x: 0, y: 0 },
    joystickMove: { x: 0, y: 0 },
    moveVector: { x: 0, y: 0 },

    keys: {},
    aimVector: { x: 1, y: 0 },
    skillTriggered: null,
    basicAttacking: false,
    utilityTriggered: null // 'recall' | 'heal' | null
  },

  // Arena bounds
  arenaWidth: 3200,
  arenaHeight: 3200,

  lastMinionSpawnTime: 0
};

export function getPlayerGold() {
  if (gameState.player && Number.isFinite(gameState.player.gold)) {
    const synced = Math.max(0, Math.floor(gameState.player.gold));
    gameState.playerStats.gold = synced;
    return synced;
  }
  return Math.max(0, Math.floor(gameState.playerStats.gold || 0));
}

export function setPlayerGold(value) {
  const safe = Math.max(0, Math.floor(Number.isFinite(value) ? value : 0));
  gameState.playerStats.gold = safe;
  if (gameState.player) {
    gameState.player.gold = safe;
  }
  return safe;
}

/**
 * Reset seluruh state match secara bersih tanpa NaN atau referensi basi.
 */
export function resetMatchState(mode = ARENA_MODES.MODE_3V3) {
  const safeMode = mode === ARENA_MODES.MODE_1V1 ? ARENA_MODES.MODE_1V1 : ARENA_MODES.MODE_3V3;
  gameState.mode = safeMode;
  const config = ARENA_CONFIG[safeMode];
  gameState.arenaWidth = config.width;
  gameState.arenaHeight = config.height;

  gameState.matchTime = 180;
  gameState.elapsedTime = 0;
  gameState.blueKills = 0;
  gameState.redKills = 0;
  gameState.winner = null;
  gameState.firstBloodClaimed = false;
  gameState.passiveTickAccum = 0;
  gameState.shopOpen = false;
  gameState.banner = { text: '', type: 'info', timer: 0 };

  gameState.player = null;
  gameState.playerStats.gold = 300;
  gameState.heroes = [];
  gameState.minions = [];
  gameState.turrets = [];
  gameState.bases = [];
  gameState.projectiles = [];
  gameState.vfxParticles = [];
  gameState.floatingTexts = [];

  gameState.lastMinionSpawnTime = 0;
  gameState.camera.x = config.width / 2;
  gameState.camera.y = config.height / 2;
  gameState.camera.shakeTimer = 0;
  gameState.camera.shakeIntensity = 0;

  gameState.input.joystickActive = false;
  gameState.input.joystickPointerId = null;
  gameState.input.moveVector = { x: 0, y: 0 };
  gameState.input.aimVector = { x: 1, y: 0 };
  gameState.input.skillTriggered = null;
  gameState.input.basicAttacking = false;
  gameState.input.utilityTriggered = null;
}
