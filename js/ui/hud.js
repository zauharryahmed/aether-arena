/**
 * @file js/ui/hud.js
 * Kontroler HUD MOBA klasik: minimap, Shop + Quick-Buy (maks 2 item), daftar badge tim biru,
 * top bar tipis (skor, timer, K/D/A, LV/XP, Akun, Menu), banner notifikasi mengambang,
 * utilitas Recall & Heal/Restore, modal Shop (max-h-[82dvh] scroll internal),
 * serta sinkronisasi tombol skill dinamis per hero.
 *
 * Imports:
 * - gameState from ../state.js
 * - loadPlayerStats from ../storage.js
 * - logoutUser from ../auth.js
 * - ITEM_ORDER, getNextItemOffer, getQuickBuyOffers, purchaseItem, createVectorIconSvg from ../items.js
 * - showMatchBanner from ../combat.js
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
import {
  ITEM_ORDER,
  getNextItemOffer,
  getQuickBuyOffers,
  purchaseItem,
  createVectorIconSvg
} from '../items.js';
import { showMatchBanner } from '../combat.js';
import { showScreen, clearLoginPasswordFields } from './login.js';
import { updateAccountUI } from './menu.js';

let lastQuickBuySignature = '';
let lastTeamSignature = '';
let lastShopSignature = '';

function mountStaticIcons() {
  const shopSlot = document.getElementById('shopIconSlot');
  if (shopSlot && shopSlot.childElementCount === 0) {
    shopSlot.appendChild(createVectorIconSvg('shop', 14, '#fbbf24'));
  }
  const recallSlot = document.getElementById('recallIconSlot');
  if (recallSlot && recallSlot.childElementCount === 0) {
    recallSlot.appendChild(createVectorIconSvg('recall', 16, '#38bdf8'));
  }
  const healSlot = document.getElementById('healIconSlot');
  if (healSlot && healSlot.childElementCount === 0) {
    healSlot.appendChild(createVectorIconSvg('heal', 16, '#34d399'));
  }
}

function handleBuyItem(itemId) {
  const player = gameState.player;
  if (!player) return;
  const result = purchaseItem(player, itemId);
  if (result.ok) {
    showMatchBanner(`Membeli ${result.offer.name} (${result.offer.shortStat})`, 'gold', 1.8);
    lastQuickBuySignature = '';
    lastShopSignature = '';
    renderShopModalContents(true);
    updateHudDisplay();
  } else {
    showMatchBanner(result.reason, 'danger', 1.6);
  }
}

function renderShopModalContents(force = false) {
  const gridEl = document.getElementById('shopItemsGrid');
  const goldEl = document.getElementById('shopGoldValue');
  const stripEl = document.getElementById('shopStatsStrip');
  const player = gameState.player;
  if (!gridEl || !player) return;

  const gold = Math.floor(player.gold || 0);
  if (goldEl) goldEl.textContent = String(gold);

  const itemsState = player.items || {};
  const sig = `${gold}_${itemsState.blade || 0}_${itemsState.plate || 0}_${itemsState.boots || 0}_${itemsState.codex || 0}_${player.attackPower}_${player.maxHp}_${player.speed}_${player.cdr || 0}`;
  if (!force && sig === lastShopSignature) return;
  lastShopSignature = sig;

  if (stripEl) {
    stripEl.textContent = '';
    const stats = [
      ['ATK', player.attackPower || 0],
      ['HP', `${Math.ceil(player.hp || 0)}/${player.maxHp || 0}`],
      ['SPD', player.speed || 0],
      ['CDR', `${Math.round((player.cdr || 0) * 100)}%`]
    ];
    stats.forEach(([k, v]) => {
      const chip = document.createElement('span');
      chip.className = 'shop-stat-chip';
      const lbl = document.createElement('small');
      lbl.textContent = k;
      const val = document.createElement('strong');
      val.textContent = String(v);
      chip.appendChild(lbl);
      chip.appendChild(val);
      stripEl.appendChild(chip);
    });
  }

  gridEl.textContent = '';
  ITEM_ORDER.forEach((itemId) => {
    const offer = getNextItemOffer(player, itemId);
    if (!offer) return;

    const card = document.createElement('div');
    card.className = `shop-item-card ${offer.maxed ? 'maxed' : offer.affordable ? 'affordable' : ''}`;
    card.style.borderColor = offer.maxed ? 'rgba(52, 211, 153, 0.5)' : offer.affordable ? offer.accent : 'rgba(255,255,255,0.14)';

    const topRow = document.createElement('div');
    topRow.className = 'shop-item-top';

    const iconWrap = document.createElement('div');
    iconWrap.className = 'shop-item-icon';
    iconWrap.style.background = `${offer.accent}22`;
    iconWrap.style.borderColor = `${offer.accent}66`;
    iconWrap.appendChild(createVectorIconSvg(itemId, 20, offer.accent));

    const titleWrap = document.createElement('div');
    titleWrap.className = 'shop-item-titles';
    const nameEl = document.createElement('strong');
    nameEl.textContent = offer.name;
    const tierRow = document.createElement('div');
    tierRow.className = 'shop-tier-pips';
    for (let t = 1; t <= 3; t++) {
      const pip = document.createElement('span');
      pip.className = `tier-pip ${t <= offer.currentTier ? 'filled' : ''}`;
      if (t <= offer.currentTier) pip.style.background = offer.accent;
      tierRow.appendChild(pip);
    }
    titleWrap.appendChild(nameEl);
    titleWrap.appendChild(tierRow);

    topRow.appendChild(iconWrap);
    topRow.appendChild(titleWrap);

    const statLine = document.createElement('div');
    statLine.className = 'shop-item-stat';
    statLine.textContent = offer.maxed ? `Tier Maks (${offer.shortStat})` : `Next T${offer.nextTier}: ${offer.shortStat}`;

    const buyBtn = document.createElement('button');
    buyBtn.type = 'button';
    buyBtn.className = `shop-buy-btn ${offer.maxed ? 'is-max' : offer.affordable ? 'can-buy' : ''}`;
    buyBtn.disabled = offer.maxed || !offer.affordable;
    buyBtn.textContent = offer.maxed ? 'MAX' : `Beli · ${offer.cost}G`;
    buyBtn.addEventListener('click', () => handleBuyItem(itemId));

    card.appendChild(topRow);
    card.appendChild(statLine);
    card.appendChild(buyBtn);
    gridEl.appendChild(card);
  });
}

function renderQuickBuy(player) {
  const container = document.getElementById('quickBuyContainer');
  if (!container || !player) return;

  const offers = getQuickBuyOffers(player, 2);
  const sig = offers.map((o) => `${o.itemId}:${o.nextTier}:${o.affordable ? 1 : 0}`).join('|');
  if (sig === lastQuickBuySignature) return;
  lastQuickBuySignature = sig;

  container.textContent = '';
  offers.forEach((offer) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `quick-buy-card ${offer.affordable ? 'affordable' : ''}`;
    btn.style.borderColor = offer.affordable ? offer.accent : 'rgba(255,255,255,0.16)';
    btn.disabled = !offer.affordable;
    btn.setAttribute('title', `Quick Buy ${offer.name} (${offer.cost}G)`);

    const iconWrap = document.createElement('span');
    iconWrap.className = 'qb-icon';
    iconWrap.appendChild(createVectorIconSvg(offer.itemId, 14, offer.accent));

    const meta = document.createElement('span');
    meta.className = 'qb-meta';
    const stat = document.createElement('strong');
    stat.textContent = offer.shortStat;
    const price = document.createElement('small');
    price.textContent = `${offer.cost}G`;
    meta.appendChild(stat);
    meta.appendChild(price);

    btn.appendChild(iconWrap);
    btn.appendChild(meta);
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      handleBuyItem(offer.itemId);
    });
    container.appendChild(btn);
  });
}

function renderBlueTeamBadges() {
  const container = document.getElementById('blueTeamBadges');
  if (!container) return;

  const allies = gameState.heroes.filter((h) => h && h.team === 'blue');
  const sig = allies
    .map((h) => `${h.id}:${h.level || 1}:${Math.round((h.hp / Math.max(1, h.maxHp)) * 20)}`)
    .join('|');
  if (sig === lastTeamSignature) return;
  lastTeamSignature = sig;

  container.textContent = '';
  allies.forEach((h) => {
    const badge = document.createElement('div');
    badge.className = `ally-badge ${h.isPlayer ? 'is-player' : ''}`;

    const dot = document.createElement('span');
    dot.className = 'ally-avatar-dot';
    dot.style.background = h.accentColor || '#3b82f6';
    dot.textContent = (h.name || 'H').charAt(0).toUpperCase();

    const info = document.createElement('div');
    info.className = 'ally-info';
    const top = document.createElement('div');
    top.className = 'ally-name-row';
    const nm = document.createElement('span');
    nm.textContent = h.isPlayer ? 'Anda' : (h.name || 'Ally');
    const lv = document.createElement('small');
    lv.textContent = `L${h.level || 1}`;
    top.appendChild(nm);
    top.appendChild(lv);

    const hpTrack = document.createElement('div');
    hpTrack.className = 'ally-hp-track';
    const hpFill = document.createElement('span');
    hpFill.className = 'ally-hp-fill';
    const ratio = Math.max(0, Math.min(1, h.maxHp > 0 ? h.hp / h.maxHp : 0));
    hpFill.style.width = `${Math.round(ratio * 100)}%`;
    hpTrack.appendChild(hpFill);

    info.appendChild(top);
    info.appendChild(hpTrack);
    badge.appendChild(dot);
    badge.appendChild(info);
    container.appendChild(badge);
  });
}

function updateUtilityCooldowns(player) {
  const recallBtn = document.getElementById('recallBtn');
  const healBtn = document.getElementById('healBtn');
  const cdRecall = document.getElementById('cdRecall');
  const cdHeal = document.getElementById('cdHeal');
  const progressWrap = document.getElementById('recallProgressWrap');
  const progressBar = document.getElementById('recallProgressBar');

  const recallCd = (player.utilityCooldowns && player.utilityCooldowns.recall) || 0;
  const healCd = (player.utilityCooldowns && player.utilityCooldowns.heal) || 0;
  const dead = player.hp <= 0;

  if (recallBtn) recallBtn.disabled = dead || recallCd > 0.05 || (player.recallTimer || 0) > 0;
  if (cdRecall) {
    const ratio = Math.max(0, Math.min(1, recallCd / 6));
    cdRecall.style.transform = `scaleY(${ratio.toFixed(3)})`;
    cdRecall.textContent = recallCd > 0.1 ? String(Math.ceil(recallCd)) : '';
  }

  if (healBtn) healBtn.disabled = dead || healCd > 0.05;
  if (cdHeal) {
    const ratio = Math.max(0, Math.min(1, healCd / 22));
    cdHeal.style.transform = `scaleY(${ratio.toFixed(3)})`;
    cdHeal.textContent = healCd > 0.1 ? String(Math.ceil(healCd)) : '';
  }

  if (progressWrap && progressBar) {
    const rTimer = player.recallTimer || 0;
    if (rTimer > 0 && !dead) {
      progressWrap.classList.remove('hidden');
      const pct = Math.max(0, Math.min(100, ((1.8 - rTimer) / 1.8) * 100));
      progressBar.style.width = `${pct.toFixed(1)}%`;
    } else {
      progressWrap.classList.add('hidden');
    }
  }
}

export function initHudUI() {
  mountStaticIcons();

  const shopToggleBtn = document.getElementById('shopToggleBtn');
  const shopModal = document.getElementById('shopModal');
  const closeShopBtn = document.getElementById('closeShopBtn');
  const profileBtn = document.getElementById('profileBtn');
  const profileModal = document.getElementById('profileModal');
  const closeProfileBtn = document.getElementById('closeProfileBtn');
  const hudLogoutBtn = document.getElementById('hudLogoutBtn');
  const profileDetails = document.getElementById('profileDetailsContent');
  const pauseBtn = document.getElementById('pauseBtn');

  const setShopOpen = (open) => {
    gameState.shopOpen = Boolean(open);
    if (shopModal) shopModal.classList.toggle('hidden', !gameState.shopOpen);
    if (gameState.shopOpen) {
      if (profileModal) profileModal.classList.add('hidden');
      renderShopModalContents(true);
    }
  };

  if (shopToggleBtn) {
    shopToggleBtn.addEventListener('click', () => setShopOpen(!gameState.shopOpen));
  }
  if (closeShopBtn) {
    closeShopBtn.addEventListener('click', () => setShopOpen(false));
  }

  if (profileBtn) {
    profileBtn.addEventListener('click', async () => {
      setShopOpen(false);
      updateAccountUI();
      if (profileModal) profileModal.classList.remove('hidden');
      if (profileDetails) profileDetails.textContent = 'Memuat statistik...';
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
      setShopOpen(false);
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
      setShopOpen(false);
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
  const hudXpFillEl = document.getElementById('hudXpFill');
  const hudKdaEl = document.getElementById('hudKDA');
  const hudModeBadgeEl = document.getElementById('hudModeBadge');
  const bannerEl = document.getElementById('matchBanner');

  if (blueKillsEl) blueKillsEl.textContent = String(gameState.blueKills || 0);
  if (redKillsEl) redKillsEl.textContent = String(gameState.redKills || 0);
  if (hudModeBadgeEl) {
    hudModeBadgeEl.textContent = gameState.mode === '1v1' ? '1V1' : '3V3';
  }

  const safeTime = Math.max(0, Number.isFinite(gameState.matchTime) ? gameState.matchTime : 0);
  const mins = Math.floor(safeTime / 60);
  const secs = Math.floor(safeTime % 60);
  if (matchTimerEl) {
    matchTimerEl.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  if (bannerEl) {
    if (gameState.banner && gameState.banner.timer > 0 && gameState.banner.text) {
      bannerEl.className = `match-banner ${gameState.banner.type || 'info'}`;
      bannerEl.textContent = gameState.banner.text;
    } else {
      bannerEl.className = 'match-banner hidden';
    }
  }

  const player = gameState.player;
  if (!player) return;

  if (hudGoldEl) hudGoldEl.textContent = String(Math.floor(player.gold || 0));
  if (hudLevelEl) hudLevelEl.textContent = String(player.level || 1);
  if (hudKdaEl) {
    hudKdaEl.textContent = `${player.kills || 0}/${player.deaths || 0}/${player.assists || 0}`;
  }
  if (hudXpFillEl) {
    const xpPct = player.xpToNext > 0 ? Math.min(100, Math.round(((player.xp || 0) / player.xpToNext) * 100)) : 100;
    hudXpFillEl.style.width = `${xpPct}%`;
  }

  renderQuickBuy(player);
  renderBlueTeamBadges();
  updateUtilityCooldowns(player);

  if (gameState.shopOpen) {
    renderShopModalContents(false);
  }

  // Sinkronisasi overlay cooldown, disabled & status aktif tombol skill dinamis per hero
  const cdIds = ['cd1', 'cd2', 'cd3'];
  const btnIds = ['skill1Btn', 'skill2Btn', 'skill3Btn'];
  cdIds.forEach((id, idx) => {
    const overlay = document.getElementById(id);
    const btn = document.getElementById(btnIds[idx]);
    const skill = Array.isArray(player.skills) ? player.skills[idx] : null;
    if (!overlay || !btn) return;

    if (!skill) {
      btn.disabled = true;
      btn.classList.remove('on-cooldown');
      overlay.style.transform = 'scaleY(0)';
      overlay.textContent = '';
      return;
    }

    const maxCd = Math.max(0.5, skill.effectiveCooldown || skill.cooldown || 1);
    const remaining = Math.max(0, skill.remainingCd || 0);
    const ratio = Math.min(1, remaining / maxCd);
    const isCooling = remaining > 0.05;

    btn.disabled = player.hp <= 0 || isCooling;
    btn.classList.toggle('on-cooldown', isCooling);
    overlay.style.transform = `scaleY(${ratio.toFixed(3)})`;
    overlay.textContent = isCooling ? String(Math.ceil(remaining)) : '';
  });
}
