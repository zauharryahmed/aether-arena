/**
 * @file js/ui/hud.js
 * Pembaruan HUD real-time: skor tim, timer, badge mode arena, gold/level,
 * overlay cooldown skill 1/2/3 (#cd1/#cd2/#cd3), modal profil aman (textContent),
 * serta tombol Pause/Menu dan Logout.
 *
 * Imports:
 * - gameState from ../state.js
 * - loadPlayerStats from ../storage.js
 * - logoutUser from ../auth.js
 * - showScreen, clearLoginPasswordFields from ./login.js
 * - updateAccountUI from ./menu.js
 *
 * Named exports:
 * - initHudUI
 * - updateHudDisplay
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
        profileDetails.textContent = 'Memuat statistik...';
      }
      const stats = await loadPlayerStats();
      if (profileDetails) {
        profileDetails.textContent = '';
        const rows = [
          ['Total Menang', stats.wins],
          ['Total Kalah', stats.losses],
          ['Total Kill', stats.kills],
          ['Total Death', stats.deaths],
          ['Total Gold', stats.gold]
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
      if (profileModal) profileModal.classList.add('hidden');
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

  if (blueKillsEl) blueKillsEl.textContent = String(gameState.blueKills || 0);
  if (redKillsEl) redKillsEl.textContent = String(gameState.redKills || 0);
  if (hudModeBadgeEl) {
    hudModeBadgeEl.textContent = gameState.mode === '1v1' ? '1V1 · 1 LANE' : '3V3 · 3 LANE';
  }

  const safeTime = Math.max(0, Number.isFinite(gameState.matchTime) ? gameState.matchTime : 0);
  const mins = Math.floor(safeTime / 60);
  const secs = Math.floor(safeTime % 60);
  if (matchTimerEl) {
    matchTimerEl.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  const player = gameState.player;
  if (!player) return;

  if (hudGoldEl) hudGoldEl.textContent = String(Math.floor(player.gold || 0));
  if (hudLevelEl) hudLevelEl.textContent = String(player.level || 1);

  // Sinkronisasi overlay cooldown skill 1/2/3 (#cd1/#cd2/#cd3)
  const cdIds = ['cd1', 'cd2', 'cd3'];
  cdIds.forEach((id, idx) => {
    const overlay = document.getElementById(id);
    const skill = player.skills && player.skills[idx];
    if (!overlay || !skill) return;

    const maxCd = Math.max(0.1, skill.cooldown || 1);
    const remaining = Math.max(0, skill.remainingCd || 0);
    const ratio = Math.min(1, remaining / maxCd);

    overlay.style.transform = `scaleY(${ratio.toFixed(3)})`;
    overlay.textContent = remaining > 0.05 ? String(Math.ceil(remaining)) : '';
    if (remaining > 0.05) {
      overlay.style.display = 'flex';
      overlay.style.alignItems = 'center';
      overlay.style.justifyContent = 'center';
      overlay.style.color = '#f8fafc';
      overlay.style.fontWeight = '800';
      overlay.style.fontSize = '12px';
    }
  });
}
