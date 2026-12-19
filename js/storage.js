/**
 * @file js/storage.js
 * Persistensi ringkasan statistik pemain (wins, losses, kills, deaths, gold)
 * ke Firestore dengan fallback LocalStorage dalam try-catch (terpisah dari auth.js).
 *
 * Imports:
 * - initializeApp, getApps, getApp from firebase-app.js (v11.0.1 ESM CDN)
 * - getFirestore, doc, setDoc, getDoc, increment from firebase-firestore.js (v11.0.1 ESM CDN)
 * - FIREBASE_CONFIG from ./config.js
 * - gameState from ./state.js
 *
 * Named exports:
 * - DEFAULT_STATS
 * - saveMatchResult
 * - loadPlayerStats
 * - resetLocalStats
 */

import { initializeApp, getApps, getApp } from 'https://www.gstatic.com/firebasejs/11.0.1/firebase-app.js';
import { getFirestore, doc, setDoc, getDoc, increment } from 'https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js';
import { FIREBASE_CONFIG } from './config.js';
import { gameState } from './state.js';

const BASE_LOCAL_KEY = 'aether_arena_stats';

export const DEFAULT_STATS = {
  wins: 0,
  losses: 0,
  kills: 0,
  deaths: 0,
  gold: 0
};

let db = null;
try {
  if (FIREBASE_CONFIG && FIREBASE_CONFIG.apiKey) {
    const app = getApps().length > 0 ? getApp() : initializeApp(FIREBASE_CONFIG);
    db = getFirestore(app);
  }
} catch (err) {
  console.warn('Firestore initialization warning (using LocalStorage fallback):', err);
  db = null;
}

function getStorageKey() {
  const uid = gameState.auth && gameState.auth.user && gameState.auth.user.uid;
  return uid ? `${BASE_LOCAL_KEY}_${uid}` : BASE_LOCAL_KEY;
}

function toSafeCount(value) {
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? Math.round(num) : 0;
}

function readLocalStats() {
  try {
    const raw = localStorage.getItem(getStorageKey());
    if (!raw) return { ...DEFAULT_STATS };
    const parsed = JSON.parse(raw);
    return {
      wins: toSafeCount(parsed && parsed.wins),
      losses: toSafeCount(parsed && parsed.losses),
      kills: toSafeCount(parsed && parsed.kills),
      deaths: toSafeCount(parsed && parsed.deaths),
      gold: toSafeCount(parsed && (parsed.gold ?? parsed.totalGold))
    };
  } catch {
    return { ...DEFAULT_STATS };
  }
}

export async function saveMatchResult(stats = {}) {
  const won = Boolean(stats.won);
  const kills = toSafeCount(stats.kills);
  const deaths = toSafeCount(stats.deaths);
  const gold = toSafeCount(stats.gold);

  const localData = readLocalStats();
  localData.wins += won ? 1 : 0;
  localData.losses += won ? 0 : 1;
  localData.kills += kills;
  localData.deaths += deaths;
  localData.gold += gold;

  try {
    localStorage.setItem(getStorageKey(), JSON.stringify(localData));
  } catch (err) {
    console.warn('Gagal menyimpan statistik lokal:', err);
  }

  try {
    if (db && gameState.auth && gameState.auth.user && gameState.auth.user.uid) {
      const userRef = doc(db, 'users', gameState.auth.user.uid);
      await setDoc(userRef, {
        wins: increment(won ? 1 : 0),
        losses: increment(won ? 0 : 1),
        kills: increment(kills),
        deaths: increment(deaths),
        totalGold: increment(gold),
        lastGold: gold,
        updatedAt: Date.now()
      }, { merge: true });
    }
  } catch (err) {
    console.warn('Sinkronisasi Firestore gagal (data lokal tetap tersimpan):', err);
  }

  return localData;
}

export async function loadPlayerStats() {
  let stats = readLocalStats();

  try {
    if (db && gameState.auth && gameState.auth.user && gameState.auth.user.uid) {
      const userRef = doc(db, 'users', gameState.auth.user.uid);
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        const data = snap.data() || {};
        stats = {
          wins: Math.max(stats.wins, toSafeCount(data.wins)),
          losses: Math.max(stats.losses, toSafeCount(data.losses)),
          kills: Math.max(stats.kills, toSafeCount(data.kills)),
          deaths: Math.max(stats.deaths, toSafeCount(data.deaths)),
          gold: Math.max(stats.gold, toSafeCount(data.totalGold ?? data.gold))
        };
      }
    }
  } catch (err) {
    console.warn('Gagal memuat statistik Firestore (memakai cache lokal):', err);
  }

  return stats;
}

export function resetLocalStats() {
  try {
    localStorage.removeItem(getStorageKey());
    return true;
  } catch {
    return false;
  }
}
