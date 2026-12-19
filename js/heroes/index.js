/**
 * @file index.js
 * Registry and export gabungan 9 hero (3 per role) + helper lookup.
 */

import { TANK_HEROES } from './tank.js';
import { MAGE_HEROES } from './mage.js';
import { ARCHER_HEROES } from './archer.js';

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
  return ALL_HEROES[heroId] || ALL_HEROES['valiant'];
}
