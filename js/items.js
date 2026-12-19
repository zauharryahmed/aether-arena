/**
 * @file js/items.js
 * Katalog item in-match (4 equipment tier 1-3: Blade/ATK, Plate/HP, Boots/Speed, Codex/CDR),
 * kalkulasi stat real-time (yang tetap menempel saat respawn), quick-buy rekomendasi,
 * serta ikon SVG vektor inline murni (tanpa aset gambar eksternal).
 *
 * Imports:
 * - getPlayerGold, setPlayerGold from ./state.js
 *
 * Named exports:
 * - ITEM_ORDER
 * - ITEM_CATALOG
 * - createEmptyItems
 * - getItemStatSummary
 * - getNextItemOffer
 * - getQuickBuyOffers
 * - recalcHeroStats
 * - recalculateHeroStats
 * - applyItemsToHero
 * - purchaseItem
 * - createVectorIconSvg
 */

import { getPlayerGold, setPlayerGold } from './state.js';

export const ITEM_ORDER = ['blade', 'plate', 'boots', 'codex'];

export const ITEM_CATALOG = {
  blade: {
    id: 'blade',
    name: 'Aether Blade',
    shortName: 'Blade',
    statLabel: 'ATK',
    accent: '#f97316',
    tiers: [
      { tier: 1, name: 'Iron Edge', cost: 220, atk: 28, hp: 0, speed: 0, cdr: 0, shortStat: '+28 ATK' },
      { tier: 2, name: 'Runed Sabre', cost: 420, atk: 64, hp: 0, speed: 0, cdr: 0, shortStat: '+64 ATK' },
      { tier: 3, name: 'Aether Greatsword', cost: 720, atk: 118, hp: 0, speed: 0, cdr: 0, shortStat: '+118 ATK' }
    ]
  },
  plate: {
    id: 'plate',
    name: 'Titan Plate',
    shortName: 'Plate',
    statLabel: 'HP',
    accent: '#22c55e',
    tiers: [
      { tier: 1, name: 'Guard Vest', cost: 230, atk: 0, hp: 320, speed: 0, cdr: 0, shortStat: '+320 HP' },
      { tier: 2, name: 'Bastion Mail', cost: 430, atk: 0, hp: 700, speed: 0, cdr: 0, shortStat: '+700 HP' },
      { tier: 3, name: 'Aether Aegis', cost: 740, atk: 0, hp: 1260, speed: 0, cdr: 0, shortStat: '+1260 HP' }
    ]
  },
  boots: {
    id: 'boots',
    name: 'Wind Boots',
    shortName: 'Boots',
    statLabel: 'SPD',
    accent: '#38bdf8',
    tiers: [
      { tier: 1, name: 'Swift Striders', cost: 180, atk: 0, hp: 0, speed: 22, cdr: 0, shortStat: '+22 SPD' },
      { tier: 2, name: 'Gale Greaves', cost: 360, atk: 0, hp: 0, speed: 44, cdr: 0, shortStat: '+44 SPD' },
      { tier: 3, name: 'Tempest Treads', cost: 620, atk: 0, hp: 0, speed: 68, cdr: 0, shortStat: '+68 SPD' }
    ]
  },
  codex: {
    id: 'codex',
    name: 'Arcane Codex',
    shortName: 'Codex',
    statLabel: 'CDR',
    accent: '#a78bfa',
    tiers: [
      { tier: 1, name: 'Rune Folio', cost: 240, atk: 12, hp: 0, speed: 0, cdr: 0.1, shortStat: '+10% CDR' },
      { tier: 2, name: 'Mystic Grimoire', cost: 460, atk: 26, hp: 0, speed: 0, cdr: 0.2, shortStat: '+20% CDR' },
      { tier: 3, name: 'Chrono Codex', cost: 760, atk: 44, hp: 0, speed: 0, cdr: 0.32, shortStat: '+32% CDR' }
    ]
  }
};

const SVG_NS = 'http://www.w3.org/2000/svg';

const ICON_PATHS = {
  // Items
  blade: ['M14.5 17.5L3 6V3h3l11.5 11.5', 'M13 19l6-6', 'M16 16l4 4', 'M19 21l2-2'],
  plate: ['M12 3l8 3v6c0 5-3.4 8.7-8 10-4.6-1.3-8-5-8-10V6l8-3z', 'M12 7v11'],
  boots: ['M7 4h6v7l5 3v4H6v-4l1-2V4z', 'M6 16h12'],
  codex: ['M5 4h11a3 3 0 0 1 3 3v13H7a2 2 0 0 1-2-2V4z', 'M9 8h6', 'M9 12h4'],
  // Skills (by type)
  dash: ['M5 12h11', 'M12 6l6 6-6 6', 'M3 8h4', 'M3 16h4'],
  buff: ['M12 3l8 3v6c0 5-3.4 8.7-8 10-4.6-1.3-8-5-8-10V6l8-3z', 'M9 12l2 2 4-4'],
  aoe: ['M12 3v3', 'M12 18v3', 'M3 12h3', 'M18 12h3', 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z'],
  slash: ['M4 20L19 5', 'M13 5h6v6', 'M6 14l4 4'],
  projectile: ['M4 12h13', 'M13 7l6 5-6 5', 'M4 9l3 3-3 3'],
  // Utilities & HUD
  shop: ['M6 7h12l1 13H5L6 7z', 'M9 7a3 3 0 0 1 6 0'],
  recall: ['M12 3a9 9 0 1 0 9 9', 'M12 7v5l3 2', 'M17 3h4v4'],
  heal: ['M12 5v14', 'M5 12h14']
};

export function createVectorIconSvg(iconKey, size = 18, color = 'currentColor') {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', color);
  svg.setAttribute('stroke-width', '2.1');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');

  const segments = ICON_PATHS[iconKey] || ICON_PATHS.projectile;
  segments.forEach((d) => {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    svg.appendChild(path);
  });
  return svg;
}

export function createEmptyItems() {
  return { blade: 0, plate: 0, boots: 0, codex: 0 };
}

export function getItemStatSummary(itemId, tier) {
  const def = ITEM_CATALOG[itemId];
  if (!def || !tier || tier <= 0) return 'Belum dibeli';
  const entry = def.tiers[Math.min(def.tiers.length, tier) - 1];
  return entry ? entry.shortStat : 'Belum dibeli';
}

export function getNextItemOffer(hero, itemId) {
  const def = ITEM_CATALOG[itemId];
  if (!def || !hero) return null;
  const maxTier = def.tiers.length;
  const items = hero.items || createEmptyItems();
  const currentTier = Math.max(0, Math.min(maxTier, Math.floor(items[itemId] || 0)));
  if (currentTier >= maxTier) {
    return {
      itemId: def.id,
      name: def.name,
      categoryName: def.name,
      shortName: def.shortName,
      accent: def.accent,
      currentTier,
      maxTier,
      nextTier: maxTier,
      maxed: true,
      cost: 0,
      shortStat: def.tiers[maxTier - 1].shortStat,
      affordable: false
    };
  }
  const next = def.tiers[currentTier];
  const gold = hero.isPlayer
    ? Math.max(0, Math.floor(Number.isFinite(hero.gold) ? hero.gold : getPlayerGold()))
    : Math.max(0, Math.floor(Number.isFinite(hero.gold) ? hero.gold : 0));
  return {
    itemId: def.id,
    name: next.name,
    categoryName: def.name,
    shortName: def.shortName,
    accent: def.accent,
    currentTier,
    maxTier,
    nextTier: next.tier,
    maxed: false,
    cost: next.cost,
    shortStat: next.shortStat,
    affordable: gold >= next.cost
  };
}

export function getQuickBuyOffers(hero, max = 2) {
  if (!hero) return [];
  const preferredOrder =
    hero.role === 'tank'
      ? ['plate', 'boots', 'blade', 'codex']
      : hero.role === 'mage'
        ? ['codex', 'boots', 'blade', 'plate']
        : ['blade', 'boots', 'plate', 'codex'];

  const offers = preferredOrder
    .map((id) => getNextItemOffer(hero, id))
    .filter((offer) => offer && !offer.maxed);

  // Prioritaskan item yang sudah mampu dibeli, lalu urutan harga terendah
  offers.sort((a, b) => {
    if (a.affordable !== b.affordable) return a.affordable ? -1 : 1;
    return a.cost - b.cost;
  });

  return offers.slice(0, Math.max(0, max));
}

export function recalcHeroStats(hero) {
  if (!hero) return;
  const lvl = Math.max(1, hero.level || 1);
  const lvlSteps = lvl - 1;

  const baseHp = Number.isFinite(hero.baseMaxHp) ? hero.baseMaxHp : (hero.maxHp || 2000);
  const baseAtk = Number.isFinite(hero.baseAttackPower) ? hero.baseAttackPower : (hero.attackPower || 120);
  const baseSpd = Number.isFinite(hero.baseSpeed) ? hero.baseSpeed : (hero.speed || 155);

  const items = hero.items || createEmptyItems();
  let bonusHp = 0;
  let bonusAtk = 0;
  let bonusSpd = 0;
  let bonusCdr = 0;

  ITEM_ORDER.forEach((id) => {
    const def = ITEM_CATALOG[id];
    const tier = Math.max(0, Math.min(def.tiers.length, Math.floor(items[id] || 0)));
    if (tier <= 0) return;
    const stats = def.tiers[tier - 1];
    bonusHp += stats.hp;
    bonusAtk += stats.atk;
    bonusSpd += stats.speed;
    bonusCdr += stats.cdr;
  });

  const prevMaxHp = hero.maxHp || baseHp;
  const nextMaxHp = Math.round(baseHp + lvlSteps * 145 + bonusHp);
  const hpDelta = Math.max(0, nextMaxHp - prevMaxHp);

  hero.maxHp = nextMaxHp;
  if (hero.hp > 0) {
    hero.hp = Math.min(nextMaxHp, hero.hp + hpDelta);
  }
  hero.attackPower = Math.round(baseAtk + lvlSteps * 14 + bonusAtk);
  hero.speed = Math.round(baseSpd + lvlSteps * 2 + bonusSpd);
  hero.cdr = Math.min(0.45, Number(bonusCdr.toFixed(2)));
}

export const recalculateHeroStats = recalcHeroStats;
export const applyItemsToHero = recalcHeroStats;

export function purchaseItem(hero, itemId) {
  if (!hero) return { ok: false, reason: 'Hero tidak ditemukan.' };
  if (!ITEM_CATALOG[itemId]) return { ok: false, reason: 'Item tidak valid.' };

  const offer = getNextItemOffer(hero, itemId);
  if (!offer) return { ok: false, reason: 'Item tidak valid.' };
  if (offer.maxed || offer.currentTier >= offer.maxTier) {
    return { ok: false, reason: `${offer.shortName} sudah Tier Maks.` };
  }

  const currentGold = hero.isPlayer
    ? Math.max(0, Math.floor(Number.isFinite(hero.gold) ? hero.gold : getPlayerGold()))
    : Math.max(0, Math.floor(Number.isFinite(hero.gold) ? hero.gold : 0));

  if (currentGold < offer.cost) {
    return { ok: false, reason: `Gold kurang (butuh ${offer.cost}G).` };
  }

  const remainingGold = Math.max(0, currentGold - offer.cost);
  if (hero.isPlayer) {
    setPlayerGold(remainingGold);
  } else {
    hero.gold = remainingGold;
  }

  if (!hero.items) hero.items = createEmptyItems();
  hero.items[offer.itemId] = offer.nextTier;
  recalculateHeroStats(hero);

  return { ok: true, offer, gold: remainingGold };
}
