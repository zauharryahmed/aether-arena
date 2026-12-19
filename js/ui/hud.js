/**
 * @file hud.js
 * Top bar score/timer/gold, profile button, and skill cooldown indicators.
 */

import { gameState } from '../state.js';
import { loadPlayerStats } from '../storage.js';
import { logoutUser } from '../auth.js';
import { showScreen, clearLoginPasswordFields } from './login.js';
import { updateAccountUI } from './menu.js';

export function initHudUI() {
  const profileBtn = document.getElementById('profileBtn');
  const profileModal = document.getElementById('profileModal');
  const closeProfileBtn = document.getElementById('closeProfileBtn');
  const hudLogoutBtn = document.getElementById('hudLogoutBtn');
  const profileDetails = document.getElementById('profileDetailsContent');
  const pauseBtn = document.getElementById('pauseBtn');

  if (profileBtn) {
    profileBtn.addEventListener('click', async () => {
      updateAccountUI();
      if (profileModal) profileModal.classList.remove('hidden');
      if (profileDetails) {
        profileDetails.textContent = 'Loading stats...';
      }
      const stats = await loadPlayerStats();
      if (profileDetails) {
        profileDetails.textContent = '';
        const rows = [
          ['Total Wins', stats.wins],
          ['Total Losses', stats.losses],
          ['Total Kills', stats.kills],
          ['Total Deaths', stats.deaths],
          ['Total Gold Earned', stats.gold]
        ];
        rows.forEach(([label, val]) => {
          const p = document.createElement('p');
          const strong = document.createElement('strong');
          strong.textContent = `${label}: `;
          const span = document.createElement('span');
          span.textContent = String(val ?? 0);
          p.appendChild(strong);
          p.appendChild(span);
          profileDetails.appendChild(p);
        });
      }
    });
  }

  if (hudLogoutBtn) {
    hudLogoutBtn.addEventListener('click', async () => {
      if (profileModal) profileModal.classList.add('hidden');
      await logoutUser();
      clearLoginPasswordFields();
      updateAccountUI();
      showScreen('login');
    });
  }

  if (closeProfileBtn) {
    closeProfileBtn.addEventListener('click', () => {
      if (profileModal) profileModal.classList.add('hidden');
    });
  }

  if (pauseBtn) {
    pauseBtn.addEventListener('click', () => {
      updateAccountUI();
      showScreen('menu');
    });
  }
}

export function updateHudDisplay() {
  const blueKillsEl = document.getElementById('blueKills');
  const redKillsEl = document.getElementById('redKills');
  const matchTimerEl = document.getElementById('matchTimer');
  const hudGoldEl = document.getElementById('hudGold');
  const hudLevelEl = document.getElementById('hudLevel');
  const hudModeBadgeEl = document.getElementById('hudModeBadge');

  if (blueKillsEl) blueKillsEl.textContent = gameState.blueKills;
  if (redKillsEl) redKillsEl.textContent = gameState.redKills;
  if (hudModeBadgeEl) {
    hudModeBadgeEl.textContent = gameState.mode === '1v1' ? '1V1 · 1 LANE' : '3V3 · 3 LANE';
  }

  let mins = Math.floor(gameState.matchTime / 60);
  let secs = Math.floor(gameState.matchTime % 60);
  if (matchTimerEl) {
    matchTimerEl.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  if (gameState.player) {
    if (hudGoldEl) hudGoldEl.textContent = gameState.player.gold || 300;
    if (hudLevelEl) hudLevelEl.textContent = gameState.player.level || 1;
  }
}
