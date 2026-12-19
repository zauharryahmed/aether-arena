/**
 * @file js/ui/gameover.js
 * Kontroler layar Victory / Defeat: tombol Main Lagi (replay instan mode saat ini)
 * dan tombol Kembali ke Menu Utama.
 *
 * Imports:
 * - gameState from ../state.js
 * - showScreen from ./login.js
 * - updateAccountUI, startMatch from ./menu.js
 *
 * Named exports:
 * - initGameOverUI
 */

import { gameState } from '../state.js';
import { showScreen } from './login.js';
import { updateAccountUI, startMatch } from './menu.js';

export function initGameOverUI() {
  const playAgainBtn = document.getElementById('playAgainBtn');
  const mainMenuBtn = document.getElementById('mainMenuBtn');

  if (playAgainBtn) {
    playAgainBtn.addEventListener('click', () => {
      updateAccountUI();
      startMatch(gameState.mode);
    });
  }

  if (mainMenuBtn) {
    mainMenuBtn.addEventListener('click', () => {
      updateAccountUI();
      showScreen('menu');
    });
  }
}
