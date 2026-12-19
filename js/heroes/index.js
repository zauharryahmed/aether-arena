/**
 * @file js/heroes/index.js
 * Registry dan export gabungan 9 hero (3 per role) + helper lookup & cloning.
 *
 * Imports:
 * - TANK_HEROES from ./tank.js
 * - MAGE_HEROES from ./mage.js
 * - ARCHER_HEROES from ./archer.js
 *
 * Named exports:
 * - TANK_HEROES
 * - MAGE_HEROES
 * - ARCHER_HEROES
 * - ALL_HEROES
 * - HEROES_BY_ROLE
 * - getHeroDefinition
 * - getHeroList
 * - createHeroInstance
 */

import { TANK_HEROES } from './tank.js';
import { MAGE_HEROES } from './mage.js';
import { ARCHER_HEROES } from './archer.js';

export { TANK_HEROES, MAGE_HEROES, ARCHER_HEROES };

export const ALL_HEROES = {
  ...TANK_HEROES,
  ...MAGE_HEROES,
  ...ARCHER_HEROES
};

export const HEROES_BY_ROLE = {
  tank: Object.values(TANK_HEROES),
  mage: Object.values(MAGE_HEROES),
  archer: Object.values(ARCHER_HEROES)
};

export function getHeroDefinition(heroId) {
  return ALL_HEROES[heroId] || ALL_HEROES.valiant;
}

export function getHeroList() {
  return Object.values(ALL_HEROES);
}

/**
 * Membuat salinan instance hero yang bersih agar mutasi HP/cooldown/pos
 * tidak pernah mengubah definisi asli di registry.
 */
export function createHeroInstance(heroId, overrides = {}) {
  const def = getHeroDefinition(heroId);
  return {
    ...def,
    hp: def.maxHp,
    skills: def.skills.map((skill) => ({ ...skill, remainingCd: 0 })),
    kills: 0,
    deaths: 0,
    assists: 0,
    gold: 300,
    level: 1,
    angle: 0,
    ...overrides
  };
}
