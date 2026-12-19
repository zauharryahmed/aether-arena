/**
 * @file state.js
 * Centralized match state, entity arrays, timers, score, pointer tracking, camera, and clean reset functions.
 */

import { ARENA_MODES, ARENA_CONFIG } from './config.js';

export const gameState = {
  currentScreen: 'login', // 'login' | 'menu' | 'playing' | 'gameover'
  mode: ARENA_MODES.MODE_3V3,
  selectedRole: 'tank',
  selectedHeroId: 'valiant',
  
  // Match Progress
  matchTime: 180, // 3 minutes countdown or elapsed
  elapsedTime: 0,
  blueKills: 0,
  redKills: 0,
  winner: null, // 'blue' | 'red' | null
  
  // Player Data
  player: null,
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
    basicAttacking: false
  },
  
  // Arena bounds
  arenaWidth: 3200,
  arenaHeight: 3200,
  
  lastMinionSpawnTime: 0
};

/**
 * Resets match state completely cleanly without NaN or stale references.
 */
export function resetMatchState(mode = ARENA_MODES.MODE_3V3) {
  gameState.mode = mode;
  const config = ARENA_CONFIG[mode];
  gameState.arenaWidth = config.width;
  gameState.arenaHeight = config.height;
  
  gameState.matchTime = 180;
  gameState.elapsedTime = 0;
  gameState.blueKills = 0;
  gameState.redKills = 0;
  gameState.winner = null;
  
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
}
