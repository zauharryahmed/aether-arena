/**
 * @file menu.js
 * Menu screen, auth UI, 9-hero roster selector, and mode selection buttons.
 */

import { ALL_HEROES, HEROES_BY_ROLE, getHeroDefinition } from '../heroes/index.js';
import { gameState, resetMatchState } from '../state.js';
import { logoutUser } from '../auth.js';
import { ARENA_MODES } from '../config.js';
import { setupArena, spawnMinionWave } from '../arena.js';
import { showScreen, clearLoginPasswordFields } from './login.js';

export function updateAccountUI() {
  const userStatusText = document.getElementById('userStatusText');
  const profileAccountEmail = document.getElementById('profileAccountEmail');
  const label = gameState.auth.user
    ? (gameState.auth.user.email || 'Akun Terautentikasi')
    : 'Guest (Offline)';

  if (userStatusText) userStatusText.textContent = label;
  if (profileAccountEmail) profileAccountEmail.textContent = label;
}

export function initMenuUI() {
  const heroListEl = document.getElementById('heroList');
  const roleTabs = document.querySelectorAll('.role-tab');
  const selectedRoleText = document.getElementById('selectedRoleText');
  const previewHeroName = document.getElementById('previewHeroName');
  const previewHeroRole = document.getElementById('previewHeroRole');
  const previewHeroDesc = document.getElementById('previewHeroDesc');
  const previewCanvas = document.getElementById('heroPreviewCanvas');
  const previewCtx = previewCanvas ? previewCanvas.getContext('2d') : null;

  let animFrame = 0;

  function renderHeroList(role) {
    if (!heroListEl) return;
    heroListEl.innerHTML = '';
    const heroes = HEROES_BY_ROLE[role] || [];
    heroes.forEach(h => {
      const card = document.createElement('div');
      card.className = `hero-card ${gameState.selectedHeroId === h.id ? 'selected' : ''}`;
      const nameEl = document.createElement('strong');
      nameEl.textContent = h.name;
      const titleEl = document.createElement('span');
      titleEl.textContent = h.title;
      card.appendChild(nameEl);
      card.appendChild(titleEl);
      card.addEventListener('click', () => {
        gameState.selectedHeroId = h.id;
        renderHeroList(role);
        updatePreview(h);
      });
      heroListEl.appendChild(card);
    });
  }

  function updatePreview(hero) {
    if (previewHeroName) previewHeroName.textContent = hero.name;
    if (previewHeroRole) previewHeroRole.textContent = hero.title;
    if (previewHeroDesc) previewHeroDesc.textContent = hero.description;
  }

  roleTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      roleTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const role = tab.getAttribute('data-role');
      gameState.selectedRole = role;
      if (selectedRoleText) selectedRoleText.textContent = role.toUpperCase();
      const firstHero = HEROES_BY_ROLE[role][0];
      if (firstHero) {
        gameState.selectedHeroId = firstHero.id;
        updatePreview(firstHero);
      }
      renderHeroList(role);
    });
  });

  // Initial render
  renderHeroList('tank');
  updatePreview(ALL_HEROES['valiant']);

  // Preview canvas animation loop
  function previewLoop() {
    if (previewCtx && previewCanvas) {
      previewCtx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
      const def = getHeroDefinition(gameState.selectedHeroId);
      if (def && def.render) {
        def.render(previewCtx, previewCanvas.width / 2, previewCanvas.height / 2, animFrame * 0.02, '#3b82f6', animFrame);
      }
      animFrame++;
    }
    requestAnimationFrame(previewLoop);
  }
  requestAnimationFrame(previewLoop);

  // Account bar Logout binding
  const logoutBtn = document.getElementById('logoutBtn');
  updateAccountUI();

  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      await logoutUser();
      clearLoginPasswordFields();
      updateAccountUI();
      showScreen('login');
    });
  }

  // Battle Mode Start Buttons
  const btn3v3 = document.getElementById('mode3v3Btn');
  const btn1v1 = document.getElementById('mode1v1Btn');

  if (btn3v3) {
    btn3v3.addEventListener('click', () => startMatch(ARENA_MODES.MODE_3V3));
  }
  if (btn1v1) {
    btn1v1.addEventListener('click', () => startMatch(ARENA_MODES.MODE_1V1));
  }
}

function startMatch(mode) {
  resetMatchState(mode);
  setupArena(mode);

  // Try locking landscape orientation on mobile
  try {
    if (screen.orientation && screen.orientation.lock) {
      screen.orientation.lock('landscape').catch(() => {});
    }
  } catch (e) {}

  // Spawn Player Hero
  const heroDef = getHeroDefinition(gameState.selectedHeroId);
  const startX = 300;
  const startY = gameState.arenaHeight / 2;

  gameState.player = {
    ...heroDef,
    isPlayer: true,
    team: 'blue',
    x: startX,
    y: startY,
    angle: 0,
    kills: 0,
    deaths: 0,
    gold: 300,
    level: 1
  };
  gameState.heroes.push(gameState.player);

  // Spawn AI Teammates & Opponents
  if (mode === ARENA_MODES.MODE_3V3) {
    // Blue AI teammates
    gameState.heroes.push({ ...ALL_HEROES['lumia'], isPlayer: false, team: 'blue', x: 300, y: 500, angle: 0, hp: 1800, maxHp: 1800, speed: 160 });
    gameState.heroes.push({ ...ALL_HEROES['sylva'], isPlayer: false, team: 'blue', x: 300, y: gameState.arenaHeight - 500, angle: 0, hp: 1850, maxHp: 1850, speed: 170 });

    // Red AI opponents
    gameState.heroes.push({ ...ALL_HEROES['ironclad'], isPlayer: false, team: 'red', x: gameState.arenaWidth - 300, y: gameState.arenaHeight / 2, angle: Math.PI, hp: 3100, maxHp: 3100, speed: 135 });
    gameState.heroes.push({ ...ALL_HEROES['cryos'], isPlayer: false, team: 'red', x: gameState.arenaWidth - 300, y: 500, angle: Math.PI, hp: 1900, maxHp: 1900, speed: 155 });
    gameState.heroes.push({ ...ALL_HEROES['zephyr'], isPlayer: false, team: 'red', x: gameState.arenaWidth - 300, y: gameState.arenaHeight - 500, angle: Math.PI, hp: 1800, maxHp: 1800, speed: 185 });
  } else {
    // 1v1 Opponent
    gameState.heroes.push({ ...ALL_HEROES['dravenor'], isPlayer: false, team: 'red', x: gameState.arenaWidth - 300, y: gameState.arenaHeight / 2, angle: Math.PI, hp: 2600, maxHp: 2600, speed: 160 });
  }

  spawnMinionWave();

  // Switch screens
  showScreen('playing');
}
