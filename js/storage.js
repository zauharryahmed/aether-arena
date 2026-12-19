/**
 * @file storage.js
 * Firestore stats persistence + fallback LocalStorage in try-catch.
 */

import { initializeApp, getApps, getApp } from 'https://www.gstatic.com/firebasejs/11.0.1/firebase-app.js';
import { getFirestore, doc, setDoc, getDoc, updateDoc, increment } from 'https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js';
import { FIREBASE_CONFIG } from './config.js';
import { gameState } from './state.js';

let db = null;
try {
  const app = getApps().length > 0 ? getApp() : initializeApp(FIREBASE_CONFIG);
  db = getFirestore(app);
} catch (e) {
  console.warn("Firestore initialization warning (using LocalStorage fallback):", e);
}

export async function saveMatchResult(stats) {
  const localKey = 'aether_arena_stats';
  try {
    let localData = JSON.parse(localStorage.getItem(localKey) || '{"wins":0,"losses":0,"kills":0,"deaths":0,"gold":0}');
    localData.wins += stats.won ? 1 : 0;
    localData.losses += stats.won ? 0 : 1;
    localData.kills += stats.kills;
    localData.deaths += stats.deaths;
    localData.gold += stats.gold;
    localStorage.setItem(localKey, JSON.stringify(localData));

    if (db && gameState.auth.user) {
      const userRef = doc(db, 'users', gameState.auth.user.uid);
      await setDoc(userRef, {
        wins: increment(stats.won ? 1 : 0),
        losses: increment(stats.won ? 0 : 1),
        kills: increment(stats.kills),
        deaths: increment(stats.deaths),
        totalGold: increment(stats.gold)
      }, { merge: true });
    }
  } catch (e) {
    console.error("Error saving match results:", e);
  }
}

export async function loadPlayerStats() {
  const localKey = 'aether_arena_stats';
  try {
    let stats = JSON.parse(localStorage.getItem(localKey) || '{"wins":0,"losses":0,"kills":0,"deaths":0,"gold":0}');
    if (db && gameState.auth.user) {
      const userRef = doc(db, 'users', gameState.auth.user.uid);
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        const data = snap.data();
        stats = {
          wins: data.wins || stats.wins,
          losses: data.losses || stats.losses,
          kills: data.kills || stats.kills,
          deaths: data.deaths || stats.deaths,
          gold: data.totalGold || stats.gold
        };
      }
    }
    return stats;
  } catch (e) {
    console.error("Error loading player stats:", e);
    return { wins: 0, losses: 0, kills: 0, deaths: 0, gold: 0 };
  }
}
