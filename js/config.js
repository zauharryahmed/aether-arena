/**
 * @file config.js
 * Central configuration, Firebase setup, arena dimensions, performance limits, and hand-painted 2.5D palette.
 */

// Centralized Firebase configuration (easy to replace/configure)
export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyCi_abJXL5c9jJvFwTM24xFWOTWM3h_CQM",
  authDomain: "aether-arena-419c5.firebaseapp.com",
  projectId: "aether-arena-419c5",
  storageBucket: "aether-arena-419c5.firebasestorage.app",
  messagingSenderId: "869539631340",
  appId: "1:869539631340:web:485122d5e152122e7655c9",
  measurementId: "G-XPVLT5J2YH"
};

// Game Modes & Arena dimensions
export const ARENA_MODES = {
  MODE_3V3: '3v3',
  MODE_1V1: '1v1'
};

export const ARENA_CONFIG = {
  [ARENA_MODES.MODE_3V3]: {
    width: 3200,
    height: 3200,
    lanes: 3, // Top, Mid, Bot
    spawnInterval: 18000, // ms
    maxMinionsPerWave: 3
  },
  [ARENA_MODES.MODE_1V1]: {
    width: 2200,
    height: 1400,
    lanes: 1, // Mid lane only
    spawnInterval: 15000, // ms
    maxMinionsPerWave: 2
  }
};

// Performance & VFX Limits
export const PERF_CONFIG = {
  maxParticles: 120,
  maxProjectiles: 80,
  maxFloatingTexts: 30,
  maxDeltaTime: 0.05 // clamped max dt in seconds
};

// Hand-Painted 2.5D & Team Contrast Palette
export const THEME_COLORS = {
  blueTeam: '#3b82f6',
  blueTeamGlow: 'rgba(59, 130, 246, 0.4)',
  redTeam: '#ef4444',
  redTeamGlow: 'rgba(239, 68, 68, 0.4)',
  neutralGold: '#fbbf24',
  grassBase: '#1e293b',
  grassAccent: '#334155',
  stonePath: '#475569',
  bushColor: '#065f46',
  rimHighlight: 'rgba(255, 255, 255, 0.6)'
};
