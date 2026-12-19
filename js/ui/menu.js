/**
 * @file js/ui/menu.js
 * Layar menu utama: info akun Email/Guest, tombol Logout, selector 9 hero (3 role),
 * preview vektor animasi, serta tombol mulai mode 3v3 & 1v1 memakai createHeroInstance
 * agar tiap hero memiliki object skills & cooldown independen.
 *
 * Imports:
 * - ALL_HEROES, HEROES_BY_ROLE, getHeroDefinition, createHeroInstance from ../heroes/index.js
 * - gameState, resetMatchState from ../state.js
 * - logoutUser from ../auth.js
 * - ARENA_MODES from ../config.js
 * - setupArena, spawnMinionWave from ../arena.js
 * - invalidateWorldCache from ../render/world.js
 * - showScreen, clearLoginPasswordFields from ./login.js
 *
 * Named exports:
 * - updateAccountUI
 * - startMatch
 * - initMenuUI
 */

import {
  ALL_HEROES,
  HEROES_BY_ROLE,
  getHeroDefinition,
  createHeroInstance
} from '../heroes/index.js';
import { gameState, resetMatchState } from '../state.js';
import { logoutUser } from '../auth.js';
import { ARENA_MODES } from '../config.js';
import { setupArena, spawnMinionWave } from '../arena.js';
import { invalidateWorldCache } from '../render/world.js';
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

function pickBotRoster(excludedId) {
  const allIds = Object.keys(ALL_HEROES).filter((id) => id !== excludedId);
  return allIds;
}

export function startMatch(mode = ARENA_MODES.MODE_3V3) {
  const safeMode = mode === ARENA_MODES.MODE_1V1 ? ARENA_MODES.MODE_1V1 : ARENA_MODES.MODE_3V3;
  resetMatchState(safeMode);
  invalidateWorldCache();
  setupArena(safeMode);

  // Kunci orientasi landscape di mobile bila didukung (non-blocking)
  try {
    if (typeof screen !== 'undefined' && screen.orientation && typeof screen.orientation.lock === 'function') {
      screen.orientation.lock('landscape').catch(() => {});
    }
  } catch (e) {}

  const h = gameState.arenaHeight;
  const w = gameState.arenaWidth;
  const blueStartX = safeMode === ARENA_MODES.MODE_3V3 ? 320 : 260;
  const redStartX = w - blueStartX;

  // Player Hero (salinan bersih dengan skills/cooldown independen)
  const playerHero = createHeroInstance(gameState.selectedHeroId, {
    id: 'hero_player',
    isPlayer: true,
    team: 'blue',
    lane: 'mid',
    x: blueStartX,
    y: h / 2,
    angle: 0,
    shield: 0,
    attackCooldown: 0,
    waypointIndex: 1
  });
  gameState.player = playerHero;
  gameState.heroes.push(playerHero);

  // Bot Sekutu & Lawan (tanpa berbagi objek cooldown dengan player atau definisi asli)
  const pool = pickBotRoster(playerHero.id);
  const pickId = (preferred, fallbackIdx) =>
    preferred !== playerHero.id && ALL_HEROES[preferred]
      ? preferred
      : pool[fallbackIdx % pool.length];

  if (safeMode === ARENA_MODES.MODE_3V3) {
    gameState.heroes.push(
      createHeroInstance(pickId('lumia', 0), {
        id: 'bot_blue_top',
        isPlayer: false,
        team: 'blue',
        lane: 'top',
        x: blueStartX,
        y: 580,
        angle: 0,
        shield: 0,
        attackCooldown: 0,
        waypointIndex: 1
      })
    );
    gameState.heroes.push(
      createHeroInstance(pickId('sylva', 1), {
        id: 'bot_blue_bot',
        isPlayer: false,
        team: 'blue',
        lane: 'bot',
        x: blueStartX,
        y: h - 580,
        angle: 0,
        shield: 0,
        attackCooldown: 0,
        waypointIndex: 1
      })
    );

    gameState.heroes.push(
      createHeroInstance(pickId('ironclad', 2), {
        id: 'bot_red_mid',
        isPlayer: false,
        team: 'red',
        lane: 'mid',
        x: redStartX,
        y: h / 2,
        angle: Math.PI,
        shield: 0,
        attackCooldown: 0,
        waypointIndex: 1
      })
    );
    gameState.heroes.push(
      createHeroInstance(pickId('cryos', 3), {
        id: 'bot_red_top',
        isPlayer: false,
        team: 'red',
        lane: 'top',
        x: redStartX,
        y: 580,
        angle: Math.PI,
        shield: 0,
        attackCooldown: 0,
        waypointIndex: 1
      })
    );
    gameState.heroes.push(
      createHeroInstance(pickId('zephyr', 4), {
        id: 'bot_red_bot',
        isPlayer: false,
        team: 'red',
        lane: 'bot',
        x: redStartX,
        y: h - 580,
        angle: Math.PI,
        shield: 0,
        attackCooldown: 0,
        waypointIndex: 1
      })
    );
  } else {
    gameState.heroes.push(
      createHeroInstance(pickId('dravenor', 0), {
        id: 'bot_red_mid',
        isPlayer: false,
        team: 'red',
        lane: 'mid',
        x: redStartX,
        y: h / 2,
        angle: Math.PI,
        shield: 0,
        attackCooldown: 0,
        waypointIndex: 1
      })
    );
  }

  // Inisialisasi posisi awal kamera agar langsung fokus pada player
  gameState.camera.x = Math.max(0, playerHero.x - window.innerWidth / 2);
  gameState.camera.y = Math.max(0, playerHero.y - window.innerHeight / 2);

  spawnMinionWave();
  syncHudSkillsToHero(playerHero);
  showScreen('playing');
}

function syncHudSkillsToHero(hero) {
  if (!hero) return;
  const avatarEl = document.getElementById('hudHeroAvatar');
  if (avatarEl) {
    avatarEl.style.background = hero.accentColor || '#3b82f6';
    avatarEl.style.borderColor = hero.team === 'blue' ? '#93c5fd' : '#fca5a5';
    avatarEl.textContent = (hero.name || 'H').charAt(0).toUpperCase();
    avatarEl.style.display = 'flex';
    avatarEl.style.alignItems = 'center';
    avatarEl.style.justifyContent = 'center';
    avatarEl.style.color = '#0f172a';
    avatarEl.style.fontWeight = '900';
    avatarEl.style.fontSize = '11px';
  }

  const skillBtnIds = ['skill1Btn', 'skill2Btn', 'skill3Btn'];
  skillBtnIds.forEach((btnId, idx) => {
    const btn = document.getElementById(btnId);
    const skill = hero.skills && hero.skills[idx];
    if (!btn || !skill) return;
    btn.setAttribute('title', `${skill.name} (${skill.cooldown}s)`);
    btn.setAttribute('aria-label', skill.name);
    const iconEl = btn.querySelector('.skill-icon');
    if (iconEl && skill.icon) {
      iconEl.textContent = skill.icon;
    }
  });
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
    heroes.forEach((h) => {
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
    if (!hero) return;
    if (previewHeroName) previewHeroName.textContent = hero.name;
    if (previewHeroRole) previewHeroRole.textContent = hero.title;
    if (previewHeroDesc) previewHeroDesc.textContent = hero.description;
  }

  roleTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      roleTabs.forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      const role = tab.getAttribute('data-role') || 'tank';
      gameState.selectedRole = role;
      if (selectedRoleText) selectedRoleText.textContent = role.toUpperCase();
      const roleHeroes = HEROES_BY_ROLE[role] || [];
      const firstHero = roleHeroes[0];
      if (firstHero) {
        gameState.selectedHeroId = firstHero.id;
        updatePreview(firstHero);
      }
      renderHeroList(role);
    });
  });

  // Render awal
  renderHeroList(gameState.selectedRole || 'tank');
  updatePreview(getHeroDefinition(gameState.selectedHeroId));

  // Animasi preview vektor hanya digambar saat layar menu aktif (hemat baterai HP)
  function previewLoop() {
    if (gameState.currentScreen === 'menu' && previewCtx && previewCanvas) {
      previewCtx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
      const def = getHeroDefinition(gameState.selectedHeroId);
      if (def && typeof def.render === 'function') {
        def.render(
          previewCtx,
          previewCanvas.width / 2,
          previewCanvas.height / 2,
          animFrame * 0.02,
          '#3b82f6',
          animFrame
        );
      }
      animFrame++;
    }
    requestAnimationFrame(previewLoop);
  }
  requestAnimationFrame(previewLoop);

  // Logout di Menu Utama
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

  // Tombol mulai match
  const btn3v3 = document.getElementById('mode3v3Btn');
  const btn1v1 = document.getElementById('mode1v1Btn');

  if (btn3v3) {
    btn3v3.addEventListener('click', () => startMatch(ARENA_MODES.MODE_3V3));
  }
  if (btn1v1) {
    btn1v1.addEventListener('click', () => startMatch(ARENA_MODES.MODE_1V1));
  }
}
