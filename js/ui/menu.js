/**
 * @file js/ui/menu.js
 * Alur dua langkah: pilih Mode (3v3 vs Bot / 1v1 vs Bot) -> pilih Hero (9 hero per role
 * dengan preview vektor mini per kartu, stat dasar, preview skill, tombol Kembali & Mulai).
 * Menggunakan createHeroInstance agar setiap hero punya cooldown & item independen.
 *
 * Imports:
 * - ALL_HEROES, HEROES_BY_ROLE, getHeroDefinition, createHeroInstance from ../heroes/index.js
 * - gameState, resetMatchState from ../state.js
 * - logoutUser from ../auth.js
 * - ARENA_MODES from ../config.js
 * - setupArena, spawnMinionWave from ../arena.js
 * - invalidateWorldCache from ../render/world.js
 * - createVectorIconSvg from ../items.js
 * - showScreen, clearLoginPasswordFields from ./login.js
 *
 * Named exports:
 * - updateAccountUI
 * - bindHudSkillButtons
 * - startMatch
 * - initMenuUI
 */

import {
  ALL_HEROES,
  HEROES_BY_ROLE,
  getHeroDefinition,
  createHeroInstance
} from '../heroes/index.js';
import { gameState, resetMatchState, setPlayerGold } from '../state.js';
import { logoutUser } from '../auth.js';
import { ARENA_MODES } from '../config.js';
import { setupArena, spawnMinionWave } from '../arena.js';
import { invalidateWorldCache } from '../render/world.js';
import { createVectorIconSvg } from '../items.js';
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
  return Object.keys(ALL_HEROES).filter((id) => id !== excludedId);
}

function abbreviateSkillName(name, fallback) {
  if (!name || typeof name !== 'string') return fallback;
  const word = name.trim().split(/\s+/)[0] || fallback;
  return word.length > 6 ? word.slice(0, 6) : word;
}

export function bindHudSkillButtons(hero) {
  if (!hero) return;

  const skillBtnIds = ['skill1Btn', 'skill2Btn', 'skill3Btn'];
  const skillIconIds = ['skillIcon1', 'skillIcon2', 'skillIcon3'];
  const skillNameIds = ['skillName1', 'skillName2', 'skillName3'];
  const cdIds = ['cd1', 'cd2', 'cd3'];
  const defaults = ['S1', 'S2', 'ULT'];

  skillBtnIds.forEach((btnId, idx) => {
    const btn = document.getElementById(btnId);
    const iconSlot = document.getElementById(skillIconIds[idx]);
    const nameEl = document.getElementById(skillNameIds[idx]);
    const cdEl = document.getElementById(cdIds[idx]);
    const skill = Array.isArray(hero.skills) ? hero.skills[idx] : null;

    if (!btn) return;

    if (!skill) {
      btn.disabled = true;
      btn.style.borderColor = 'rgba(255,255,255,0.16)';
      btn.removeAttribute('title');
      if (iconSlot) iconSlot.textContent = '';
      if (nameEl) nameEl.textContent = defaults[idx];
      if (cdEl) {
        cdEl.style.transform = 'scaleY(0)';
        cdEl.textContent = '';
      }
      return;
    }

    const accent = skill.color || hero.accentColor || (idx === 2 ? '#a78bfa' : '#60a5fa');
    btn.disabled = false;
    btn.style.borderColor = accent;
    btn.style.boxShadow = `0 0 0 1px ${accent}55, 0 6px 14px rgba(0, 0, 0, 0.48)`;
    btn.setAttribute('title', `${skill.name} (${skill.cooldown}s)`);
    btn.setAttribute('aria-label', `${skill.name} (${skill.cooldown} detik)`);

    if (iconSlot) {
      iconSlot.textContent = '';
      iconSlot.appendChild(createVectorIconSvg(skill.type || 'projectile', 18, accent));
    }
    if (nameEl) {
      nameEl.textContent = abbreviateSkillName(skill.name, defaults[idx]);
    }
    if (cdEl) {
      cdEl.style.transform = 'scaleY(0)';
      cdEl.textContent = '';
    }
  });
}

export function startMatch(mode = gameState.mode || ARENA_MODES.MODE_3V3) {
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

  const playerHero = createHeroInstance(gameState.selectedHeroId, {
    id: 'hero_player',
    isPlayer: true,
    team: 'blue',
    lane: 'mid',
    x: blueStartX,
    y: h / 2,
    angle: 0,
    waypointIndex: 1
  });
  gameState.player = playerHero;
  setPlayerGold(300);
  gameState.heroes.push(playerHero);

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
        waypointIndex: 1
      })
    );
  }

  gameState.camera.x = Math.max(0, playerHero.x - window.innerWidth / 2);
  gameState.camera.y = Math.max(0, playerHero.y - window.innerHeight / 2);

  spawnMinionWave();
  bindHudSkillButtons(playerHero);
  showScreen('playing');
}

function renderMiniHeroAvatar(canvasEl, hero) {
  if (!canvasEl || !hero || typeof hero.render !== 'function') return;
  const ctx = canvasEl.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);
  ctx.save();
  ctx.translate(canvasEl.width / 2, canvasEl.height / 2);
  ctx.scale(0.86, 0.86);
  hero.render(ctx, 0, 0, -Math.PI * 0.18, '#3b82f6', 18);
  ctx.restore();
}

export function initMenuUI() {
  const heroListEl = document.getElementById('heroList');
  const roleTabs = document.querySelectorAll('.role-tab');
  const selectedRoleText = document.getElementById('selectedRoleText');
  const previewHeroName = document.getElementById('previewHeroName');
  const previewHeroRole = document.getElementById('previewHeroRole');
  const previewHeroDesc = document.getElementById('previewHeroDesc');
  const heroStatsGrid = document.getElementById('heroStatsGrid');
  const heroSkillsPreview = document.getElementById('heroSkillsPreview');
  const heroSelectedModeBadge = document.getElementById('heroSelectedModeBadge');
  const previewCanvas = document.getElementById('heroPreviewCanvas');
  const previewCtx = previewCanvas ? previewCanvas.getContext('2d') : null;

  let animFrame = 0;

  function renderHeroStats(hero) {
    if (!heroStatsGrid || !hero) return;
    heroStatsGrid.textContent = '';
    const stats = [
      ['HP', hero.maxHp],
      ['ATK', hero.attackPower],
      ['SPD', hero.speed],
      ['RNG', hero.attackRange]
    ];
    stats.forEach(([label, value]) => {
      const box = document.createElement('div');
      box.className = 'hero-stat-pill';
      const lbl = document.createElement('span');
      lbl.textContent = label;
      const val = document.createElement('strong');
      val.textContent = String(value);
      box.appendChild(lbl);
      box.appendChild(val);
      heroStatsGrid.appendChild(box);
    });
  }

  function renderHeroSkills(hero) {
    if (!heroSkillsPreview || !hero || !Array.isArray(hero.skills)) return;
    heroSkillsPreview.textContent = '';
    const keys = ['J', 'K', 'L'];
    hero.skills.forEach((sk, idx) => {
      const chip = document.createElement('div');
      chip.className = 'hero-skill-chip';
      const accent = sk.color || hero.accentColor || '#60a5fa';
      chip.style.borderColor = `${accent}88`;

      const iconWrap = document.createElement('span');
      iconWrap.className = 'hero-skill-chip-icon';
      iconWrap.style.background = `${accent}24`;
      iconWrap.appendChild(createVectorIconSvg(sk.type || 'projectile', 16, accent));

      const meta = document.createElement('div');
      meta.className = 'hero-skill-chip-meta';
      const title = document.createElement('strong');
      title.textContent = `${keys[idx]} · ${sk.name}`;
      const sub = document.createElement('span');
      sub.textContent = `CD ${sk.cooldown}s · ${String(sk.type || 'skill').toUpperCase()}`;
      meta.appendChild(title);
      meta.appendChild(sub);

      chip.appendChild(iconWrap);
      chip.appendChild(meta);
      heroSkillsPreview.appendChild(chip);
    });
  }

  function updatePreview(hero) {
    if (!hero) return;
    if (selectedRoleText) selectedRoleText.textContent = (hero.role || 'tank').toUpperCase();
    if (previewHeroName) previewHeroName.textContent = hero.name;
    if (previewHeroRole) previewHeroRole.textContent = hero.title;
    if (previewHeroDesc) previewHeroDesc.textContent = hero.description;
    renderHeroStats(hero);
    renderHeroSkills(hero);
  }

  function renderHeroList(role) {
    if (!heroListEl) return;
    heroListEl.textContent = '';
    const heroes = HEROES_BY_ROLE[role] || [];
    heroes.forEach((h) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `hero-card ${gameState.selectedHeroId === h.id ? 'selected' : ''}`;

      const miniCanvas = document.createElement('canvas');
      miniCanvas.width = 56;
      miniCanvas.height = 56;
      miniCanvas.className = 'hero-mini-canvas';
      renderMiniHeroAvatar(miniCanvas, h);

      const nameEl = document.createElement('strong');
      nameEl.textContent = h.name;
      const titleEl = document.createElement('span');
      titleEl.textContent = h.title;

      card.appendChild(miniCanvas);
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

  function openHeroSelection(mode) {
    const safeMode = mode === ARENA_MODES.MODE_1V1 ? ARENA_MODES.MODE_1V1 : ARENA_MODES.MODE_3V3;
    gameState.mode = safeMode;
    setupArena(safeMode);
    invalidateWorldCache();
    if (heroSelectedModeBadge) {
      heroSelectedModeBadge.textContent = safeMode === ARENA_MODES.MODE_1V1 ? '1V1 VS BOT' : '3V3 VS BOT';
    }
    renderHeroList(gameState.selectedRole || 'tank');
    updatePreview(getHeroDefinition(gameState.selectedHeroId));
    showScreen('hero');
  }

  roleTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      roleTabs.forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      const role = tab.getAttribute('data-role') || 'tank';
      gameState.selectedRole = role;
      const roleHeroes = HEROES_BY_ROLE[role] || [];
      const firstHero = roleHeroes[0];
      if (firstHero) {
        gameState.selectedHeroId = firstHero.id;
        updatePreview(firstHero);
      }
      renderHeroList(role);
    });
  });

  // Preview vektor animasi hanya saat di layar pemilihan hero
  function previewLoop() {
    if (gameState.currentScreen === 'hero' && previewCtx && previewCanvas) {
      previewCtx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
      const def = getHeroDefinition(gameState.selectedHeroId);
      if (def && typeof def.render === 'function') {
        previewCtx.save();
        previewCtx.translate(previewCanvas.width / 2, previewCanvas.height / 2);
        previewCtx.scale(1.18, 1.18);
        def.render(previewCtx, 0, 0, animFrame * 0.022, '#3b82f6', animFrame);
        previewCtx.restore();
      }
      animFrame++;
    }
    requestAnimationFrame(previewLoop);
  }
  requestAnimationFrame(previewLoop);

  // Logout di Menu Mode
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

  // Step 1: Pilih Mode -> Step 2: Pilih Hero
  const btn3v3 = document.getElementById('mode3v3Btn');
  const btn1v1 = document.getElementById('mode1v1Btn');
  if (btn3v3) btn3v3.addEventListener('click', () => openHeroSelection(ARENA_MODES.MODE_3V3));
  if (btn1v1) btn1v1.addEventListener('click', () => openHeroSelection(ARENA_MODES.MODE_1V1));

  // Step 2: Tombol Kembali & Mulai Pertandingan
  const heroBackBtn = document.getElementById('heroBackBtn');
  const startMatchBtn = document.getElementById('startMatchBtn');
  if (heroBackBtn) {
    heroBackBtn.addEventListener('click', () => {
      updateAccountUI();
      showScreen('menu');
    });
  }
  if (startMatchBtn) {
    startMatchBtn.addEventListener('click', () => {
      startMatch(gameState.mode);
    });
  }
}
