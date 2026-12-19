/**
 * @file gameover.js
 * Victory / Defeat screen handlers.
 */

import { showScreen } from './login.js';
import { updateAccountUI } from './menu.js';

export function initGameOverUI() {
  const playAgainBtn = document.getElementById('playAgainBtn');
  const mainMenuBtn = document.getElementById('mainMenuBtn');

  const returnToMenu = () => {
    updateAccountUI();
    showScreen('menu');
  };

  if (playAgainBtn) {
    playAgainBtn.addEventListener('click', returnToMenu);
  }

  if (mainMenuBtn) {
    mainMenuBtn.addEventListener('click', returnToMenu);
  }
}
