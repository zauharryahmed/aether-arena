/**
 * @file js/combat.js
 * Hit detection anti double-hit per frame, damage/CRIT, basic attack & skill execution
 * dengan CDR dinamis, sistem XP & Level-Up (stat item & level tetap menempel saat respawn),
 * assist tracking, Recall & Heal/Restore, turret/minion combat, banner notifikasi,
 * dan kondisi Victory/Defeat.
 *
 * Imports:
 * - gameState from ./state.js
 * - addFloatingText, addVFXParticle, addSlashEffect, addRingEffect, spawnProjectile from ./vfx.js
 * - cleanupDeadMinions from ./arena.js
 * - saveMatchResult from ./storage.js
 * - showScreen from ./ui/login.js
 * - recalcHeroStats from ./items.js
 *
 * Named exports:
 * - showMatchBanner
 * - awardXp
 * - executeUtilityAction
 * - updateCombat
 * - executeBasicAttack
 * - executeHeroSkill
 * - applyDamage
 */

import { gameState, getPlayerGold, setPlayerGold } from './state.js';
import {
  addFloatingText,
  addVFXParticle,
  addSlashEffect,
  addRingEffect,
  spawnProjectile
} from './vfx.js';
import { cleanupDeadMinions } from './arena.js';
import { saveMatchResult } from './storage.js';
import { showScreen } from './ui/login.js';
import { recalcHeroStats } from './items.js';

const MAX_LEVEL = 15;
const RECALL_CHANNEL_TIME = 1.8;
const RECALL_COOLDOWN = 6;
const HEAL_COOLDOWN = 22;

function getEntityKey(entity) {
  return entity.id || `${entity.role || 'unit'}_${entity.name || ''}_${entity.team}`;
}

export function showMatchBanner(text, type = 'info', duration = 2.4) {
  if (!text) return;
  gameState.banner.text = text;
  gameState.banner.type = type;
  gameState.banner.timer = Math.max(0.5, duration);
}

export function awardXp(hero, amount, showFloating = false) {
  if (!hero || !hero.role || !Number.isFinite(amount) || amount <= 0) return;
  const currentLvl = hero.level || 1;
  if (currentLvl >= MAX_LEVEL) return;

  hero.xp = (hero.xp || 0) + amount;
  if (!Number.isFinite(hero.xpToNext) || hero.xpToNext <= 0) {
    hero.xpToNext = 120 + (currentLvl - 1) * 55;
  }

  let leveledUp = false;
  while ((hero.level || 1) < MAX_LEVEL && hero.xp >= hero.xpToNext) {
    hero.xp -= hero.xpToNext;
    hero.level = (hero.level || 1) + 1;
    hero.xpToNext = Math.round(120 + (hero.level - 1) * 60);
    recalcHeroStats(hero);
    if (hero.hp > 0) {
      hero.hp = Math.min(hero.maxHp, hero.hp + Math.round(150 + hero.level * 18));
    }
    leveledUp = true;
  }

  if (leveledUp) {
    addFloatingText(hero.x, hero.y - 44, 'LEVEL UP!', 'gold');
    addRingEffect(hero.x, hero.y, 68, '#fbbf24', 0.45);
    addVFXParticle(hero.x, hero.y, '#fde047', 6, 150);
    if (hero.isPlayer) {
      showMatchBanner(`LEVEL UP! Sekarang Lv ${hero.level}`, 'gold', 2.4);
    }
  } else if (showFloating && hero.isPlayer) {
    addFloatingText(hero.x, hero.y - 26, `+${Math.round(amount)} XP`, 'heal');
  }
}

export function applyDamage(target, rawDamage, attacker, options = {}) {
  if (!target || target.hp <= 0) return false;
  if (target.shield && target.shield > 0) {
    const absorbed = Math.min(target.shield, rawDamage);
    target.shield -= absorbed;
    rawDamage -= absorbed;
  }

  const dmg = Math.max(0, Math.round(rawDamage));
  if (dmg <= 0) return false;

  target.hp = Math.max(0, target.hp - dmg);
  target.lastAttacker = attacker || null;

  // Batalkan Recall bila hero menerima damage
  if (target.role && target.recallTimer > 0) {
    target.recallTimer = 0;
    if (target.isPlayer) {
      showMatchBanner('Recall dibatalkan oleh serangan!', 'danger', 1.8);
    }
  }

  // Rekam damager terbaru untuk sistem assist
  if (target.role && attacker && attacker.role && attacker.team !== target.team) {
    if (!target.recentDamagers) target.recentDamagers = {};
    target.recentDamagers[getEntityKey(attacker)] = gameState.elapsedTime;
  }

  const label = options.isCrit ? `CRIT ${dmg}` : `-${dmg}`;
  addFloatingText(target.x, target.y - (target.radius || 18) - 8, label, options.isCrit ? 'crit' : 'damage');
  addVFXParticle(
    target.x,
    target.y,
    options.color || (attacker && attacker.team === 'red' ? '#f87171' : '#60a5fa'),
    options.isCrit ? 5 : 2,
    options.isCrit ? 170 : 120
  );

  if (target.hp <= 0) {
    handleEntityDeath(target, attacker);
    return true;
  }
  return false;
}

export function executeUtilityAction(hero, action) {
  if (!hero || hero.hp <= 0) return false;
  if (!hero.utilityCooldowns) hero.utilityCooldowns = { recall: 0, heal: 0 };

  if (action === 'recall') {
    if ((hero.utilityCooldowns.recall || 0) > 0 || hero.recallTimer > 0) return false;
    hero.recallTimer = RECALL_CHANNEL_TIME;
    hero.utilityCooldowns.recall = RECALL_COOLDOWN;
    addRingEffect(hero.x, hero.y, 44, '#38bdf8', 0.5);
    if (hero.isPlayer) {
      showMatchBanner('Kembali ke base... (jangan bergerak)', 'info', RECALL_CHANNEL_TIME);
    }
    return true;
  }

  if (action === 'heal') {
    if ((hero.utilityCooldowns.heal || 0) > 0) return false;
    const healAmount = Math.round((hero.maxHp || 2000) * 0.26);
    hero.hp = Math.min(hero.maxHp, hero.hp + healAmount);
    hero.utilityCooldowns.heal = HEAL_COOLDOWN;
    addFloatingText(hero.x, hero.y - 36, `+${healAmount} HP`, 'heal');
    addRingEffect(hero.x, hero.y, 64, '#34d399', 0.42);
    addVFXParticle(hero.x, hero.y, '#34d399', 5, 130);
    if (hero.isPlayer) {
      showMatchBanner(`Restore aktif! +${healAmount} HP`, 'success', 1.6);
    }
    return true;
  }

  return false;
}

export function executeBasicAttack(hero, dirX, dirY) {
  if (!hero || hero.hp <= 0) return false;
  const cd = hero.attackCooldown || 0;
  if (cd > 0) return false;

  // Menyerang membatalkan channel Recall
  if (hero.recallTimer > 0) hero.recallTimer = 0;

  const atkSpeed = Math.max(0.4, hero.attackSpeed || 1.0);
  hero.attackCooldown = 1 / atkSpeed;

  const len = Math.hypot(dirX, dirY);
  const nx = len > 0.001 ? dirX / len : Math.cos(hero.angle || 0);
  const ny = len > 0.001 ? dirY / len : Math.sin(hero.angle || 0);
  const aimAngle = Math.atan2(ny, nx);
  hero.angle = aimAngle;

  if (hero.role === 'tank') {
    const hitIds = new Set();
    const reach = (hero.attackRange || 82) + 18;
    addSlashEffect(hero.x + nx * 18, hero.y + ny * 18, aimAngle, reach * 0.68, hero.accentColor || '#fbbf24', 0.2);

    const enemies = [...gameState.heroes, ...gameState.minions, ...gameState.turrets, ...gameState.bases];
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!e || e.team === hero.team || e.hp <= 0) continue;
      const key = getEntityKey(e);
      if (hitIds.has(key)) continue;

      const dx = e.x - hero.x;
      const dy = e.y - hero.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= reach + (e.radius || 18)) {
        const dot = dist > 0.001 ? (dx / dist) * nx + (dy / dist) * ny : 1;
        if (dot > 0.1 || dist < 44) {
          hitIds.add(key);
          const isCrit = Math.random() < 0.2;
          const dmg = (hero.attackPower || 115) * (isCrit ? 1.55 : 1);
          applyDamage(e, dmg, hero, { isCrit, color: hero.accentColor });
        }
      }
    }
  } else {
    const speed = hero.role === 'archer' ? 600 : 490;
    spawnProjectile({
      x: hero.x + nx * 18,
      y: hero.y + ny * 18,
      vx: nx * speed,
      vy: ny * speed,
      damage: hero.attackPower || 140,
      range: (hero.attackRange || 300) + 45,
      team: hero.team,
      owner: hero,
      color: hero.accentColor || (hero.team === 'blue' ? '#60a5fa' : '#f87171'),
      kind: hero.role === 'archer' ? (hero.id === 'vexra' ? 'bolt' : 'arrow') : 'orb',
      radius: hero.role === 'mage' ? 8 : 6
    });
  }

  return true;
}

export function executeHeroSkill(hero, skillIdx, dirX, dirY) {
  if (!hero || hero.hp <= 0 || !Array.isArray(hero.skills)) return false;
  const skill = hero.skills[skillIdx];
  if (!skill) return false;
  if (skill.remainingCd && skill.remainingCd > 0) return false;

  if (hero.recallTimer > 0) hero.recallTimer = 0;

  const baseCd = Number.isFinite(skill.cooldown) ? skill.cooldown : 5;
  const cdr = Math.max(0, Math.min(0.45, hero.cdr || 0));
  const effectiveCd = Math.max(1.0, baseCd * (1 - cdr));
  skill.effectiveCooldown = effectiveCd;
  skill.remainingCd = effectiveCd;

  const len = Math.hypot(dirX, dirY);
  const nx = len > 0.001 ? dirX / len : Math.cos(hero.angle || 0);
  const ny = len > 0.001 ? dirY / len : Math.sin(hero.angle || 0);
  const aimAngle = Math.atan2(ny, nx);
  hero.angle = aimAngle;

  const color = skill.color || hero.accentColor || '#60a5fa';
  const hitIds = new Set();
  const atkScale = 1 + Math.max(0, ((hero.level || 1) - 1) * 0.06);
  const bonusFromItems = Math.max(0, (hero.attackPower || 0) - (hero.baseAttackPower || 120)) * 0.7;

  if (skill.type === 'buff') {
    if (skill.shield) {
      const shd = Math.round(skill.shield * atkScale);
      hero.shield = (hero.shield || 0) + shd;
      addFloatingText(hero.x, hero.y - 34, `+${shd} SHD`, 'heal');
    }
    if (skill.bonusHp) {
      const healVal = Math.round(skill.bonusHp * atkScale);
      hero.hp = Math.min(hero.maxHp, hero.hp + healVal);
      addFloatingText(hero.x, hero.y - 34, `+${healVal}`, 'heal');
    }
    addRingEffect(hero.x, hero.y, 75, color, 0.35);
    return true;
  }

  if (skill.type === 'dash') {
    const dashDist = Math.min(130, (skill.range || 160) * 0.72);
    hero.x += nx * dashDist;
    hero.y += ny * dashDist;
    addSlashEffect(hero.x, hero.y, aimAngle, 68, color, 0.25);
    addRingEffect(hero.x, hero.y, 58, color, 0.28);

    const targets = [...gameState.heroes, ...gameState.minions, ...gameState.turrets];
    targets.forEach((t) => {
      if (!t || t.team === hero.team || t.hp <= 0) return;
      const key = getEntityKey(t);
      if (hitIds.has(key)) return;
      if (Math.hypot(t.x - hero.x, t.y - hero.y) <= 82 + (t.radius || 18)) {
        hitIds.add(key);
        applyDamage(t, (skill.damage || 220) * atkScale + bonusFromItems, hero, { color, isCrit: true });
      }
    });
    return true;
  }

  if (skill.type === 'aoe') {
    const radius = Math.min(180, Math.max(95, (skill.range || 160) * 0.6));
    const cx = hero.role === 'tank' ? hero.x : hero.x + nx * Math.min(180, (skill.range || 240) * 0.52);
    const cy = hero.role === 'tank' ? hero.y : hero.y + ny * Math.min(180, (skill.range || 240) * 0.52);

    addRingEffect(cx, cy, radius, color, 0.42);
    addVFXParticle(cx, cy, color, 7, 180);

    const targets = [...gameState.heroes, ...gameState.minions, ...gameState.turrets, ...gameState.bases];
    targets.forEach((t) => {
      if (!t || t.team === hero.team || t.hp <= 0) return;
      const key = getEntityKey(t);
      if (hitIds.has(key)) return;
      if (Math.hypot(t.x - cx, t.y - cy) <= radius + (t.radius || 18)) {
        hitIds.add(key);
        applyDamage(t, (skill.damage || 320) * atkScale + bonusFromItems, hero, { color, isCrit: skillIdx === 2 });
      }
    });
    return true;
  }

  if (skill.type === 'slash') {
    const reach = (skill.range || 100) + 18;
    addSlashEffect(hero.x + nx * 24, hero.y + ny * 24, aimAngle, reach * 0.85, color, 0.28);

    const targets = [...gameState.heroes, ...gameState.minions, ...gameState.turrets];
    targets.forEach((t) => {
      if (!t || t.team === hero.team || t.hp <= 0) return;
      const key = getEntityKey(t);
      if (hitIds.has(key)) return;
      const dist = Math.hypot(t.x - hero.x, t.y - hero.y);
      if (dist <= reach + (t.radius || 18)) {
        hitIds.add(key);
        applyDamage(t, (skill.damage || 260) * atkScale + bonusFromItems, hero, { color, isCrit: true });
      }
    });
    return true;
  }

  const count = skill.id === 's2' ? 3 : 1;
  const speed = hero.role === 'archer' ? 680 : 540;
  for (let i = 0; i < count; i++) {
    const spread = count > 1 ? (i - 1) * 0.16 : 0;
    const a = aimAngle + spread;
    spawnProjectile({
      x: hero.x + Math.cos(a) * 20,
      y: hero.y + Math.sin(a) * 20,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      damage: ((skill.damage || 240) * atkScale + bonusFromItems) / (count > 1 ? 1.8 : 1),
      range: (skill.range || 340) + 60,
      team: hero.team,
      owner: hero,
      color,
      kind: hero.role === 'archer' ? (hero.id === 'vexra' ? 'bolt' : 'arrow') : 'orb',
      radius: skillIdx === 2 ? 12 : 9,
      pierce: skillIdx === 2 || skill.id === 's1'
    });
  }

  return true;
}

function awardGold(killer, amount) {
  if (!killer || killer.gold === undefined) return;
  const safeAmt = Math.max(0, Math.floor(Number.isFinite(amount) ? amount : 0));
  if (killer.isPlayer) {
    setPlayerGold(getPlayerGold() + safeAmt);
    if (safeAmt >= 20) {
      addFloatingText(killer.x, killer.y - 28, `+${safeAmt} G`, 'gold');
    }
  } else {
    killer.gold = Math.max(0, Math.floor((killer.gold || 0) + safeAmt));
  }
}

function shareNearbyAllyRewards(x, y, team, excludeKey, xpAmount, goldAmount) {
  for (let i = 0; i < gameState.heroes.length; i++) {
    const ally = gameState.heroes[i];
    if (!ally || ally.team !== team || ally.hp <= 0) continue;
    if (getEntityKey(ally) === excludeKey) continue;
    if (Math.hypot(ally.x - x, ally.y - y) <= 440) {
      awardXp(ally, xpAmount, false);
      if (goldAmount > 0) awardGold(ally, goldAmount);
    }
  }
}

function handleEntityDeath(entity, killer) {
  addVFXParticle(entity.x, entity.y, entity.team === 'blue' ? '#60a5fa' : '#f87171', 6, 175);

  if (entity.role) {
    // Hero mati -> catat kill/assist/XP/gold, lalu respawn dengan stat level & item tetap menempel
    entity.deaths = (entity.deaths || 0) + 1;
    if (entity.team === 'blue') gameState.redKills += 1;
    else gameState.blueKills += 1;

    const killerKey = killer && killer.role ? getEntityKey(killer) : '';
    if (killer && killer.role) {
      killer.kills = (killer.kills || 0) + 1;
      awardGold(killer, 220);
      awardXp(killer, 180, true);
    }

    // Assist rewards untuk hero yang menyerang dalam 8 detik terakhir
    if (entity.recentDamagers) {
      for (let i = 0; i < gameState.heroes.length; i++) {
        const candidate = gameState.heroes[i];
        if (!candidate || candidate.team === entity.team) continue;
        const key = getEntityKey(candidate);
        if (key === killerKey) continue;
        const lastHitAt = entity.recentDamagers[key];
        if (lastHitAt !== undefined && gameState.elapsedTime - lastHitAt <= 8) {
          candidate.assists = (candidate.assists || 0) + 1;
          awardGold(candidate, 95);
          awardXp(candidate, 95, true);
        }
      }
      entity.recentDamagers = {};
    }

    // Banner notifikasi
    if (!gameState.firstBloodClaimed) {
      gameState.firstBloodClaimed = true;
      showMatchBanner(`FIRST BLOOD! ${killer && killer.name ? killer.name : 'Tim'}`, entity.team === 'red' ? 'gold' : 'danger', 2.8);
    } else if (entity.isPlayer) {
      showMatchBanner('Kamu tereliminasi — Respawn di base!', 'danger', 2.4);
    } else if (killer && killer.isPlayer) {
      showMatchBanner(`ELIMINATED ${entity.name}! +220G`, 'gold', 2.4);
    }

    // Respawn mempertahankan level, xp, xpToNext, dan items
    recalcHeroStats(entity);
    entity.hp = entity.maxHp;
    entity.shield = 0;
    entity.recallTimer = 0;
    entity.x = entity.team === 'blue' ? 280 : gameState.arenaWidth - 280;
    entity.y = gameState.arenaHeight / 2 + (Math.random() - 0.5) * 80;
    addRingEffect(entity.x, entity.y, 60, entity.team === 'blue' ? '#3b82f6' : '#ef4444', 0.4);
  } else if (entity.minionType) {
    const isShield = entity.minionType === 'shield';
    const goldReward = isShield ? 65 : 45;
    const xpReward = isShield ? 65 : 45;
    if (killer && killer.role) {
      awardGold(killer, goldReward);
      awardXp(killer, xpReward, false);
      shareNearbyAllyRewards(entity.x, entity.y, killer.team, getEntityKey(killer), Math.round(xpReward * 0.45), 0);
    } else {
      const winnerTeam = entity.team === 'blue' ? 'red' : 'blue';
      shareNearbyAllyRewards(entity.x, entity.y, winnerTeam, '', Math.round(xpReward * 0.55), 15);
    }
  } else if (entity.range && entity.cooldown !== undefined && !entity.healRadius) {
    // Turret hancur (bukan base)
    addRingEffect(entity.x, entity.y, 120, '#fbbf24', 0.55);
    const winningTeam = entity.team === 'blue' ? 'red' : 'blue';
    for (let i = 0; i < gameState.heroes.length; i++) {
      const h = gameState.heroes[i];
      if (!h || h.team !== winningTeam) continue;
      awardGold(h, h === killer ? 320 : 180);
      awardXp(h, h === killer ? 220 : 140, false);
    }
    showMatchBanner(
      winningTeam === 'blue' ? 'Turret musuh hancur! (+Gold & XP)' : 'Turret sekutu hancur!',
      winningTeam === 'blue' ? 'success' : 'danger',
      2.6
    );
  }
}

function updateDefenseStructures(structures, dt, isBase = false) {
  for (let i = 0; i < structures.length; i++) {
    const struct = structures[i];
    if (!struct || struct.hp <= 0) continue;

    struct.cooldown = Math.max(0, (struct.cooldown || 0) - dt);

    const range = struct.range || (isBase ? 420 : 350);
    let target = null;
    let minDist = range;

    // Prioritas: minion dulu, baru hero
    for (let m = 0; m < gameState.minions.length; m++) {
      const minion = gameState.minions[m];
      if (!minion || minion.team === struct.team || minion.hp <= 0) continue;
      const dist = Math.hypot(minion.x - struct.x, minion.y - struct.y);
      if (dist < minDist) {
        minDist = dist;
        target = minion;
      }
    }

    if (!target) {
      minDist = range;
      for (let h = 0; h < gameState.heroes.length; h++) {
        const hero = gameState.heroes[h];
        if (!hero || hero.team === struct.team || hero.hp <= 0) continue;
        const dist = Math.hypot(hero.x - struct.x, hero.y - struct.y);
        if (dist < minDist) {
          minDist = dist;
          target = hero;
        }
      }
    }

    struct.targetId = target ? getEntityKey(target) : null;

    if (target && struct.cooldown <= 0) {
      const originY = isBase ? struct.y - 24 : struct.y - 12;
      const dx = target.x - struct.x;
      const dy = target.y - originY;
      const dist = Math.hypot(dx, dy) || 1;
      const speed = isBase ? 580 : 520;
      spawnProjectile({
        x: struct.x,
        y: originY,
        vx: (dx / dist) * speed,
        vy: (dy / dist) * speed,
        damage: struct.attackPower || (isBase ? 250 : 180),
        range: range + 90,
        team: struct.team,
        owner: struct,
        color: struct.team === 'blue' ? '#60a5fa' : '#f87171',
        kind: 'turret',
        radius: isBase ? 11 : 8
      });
      struct.cooldown = struct.fireInterval || (isBase ? 1.15 : 1.25);
    }
  }
}

function updateTurrets(dt) {
  updateDefenseStructures(gameState.turrets, dt, false);
  updateDefenseStructures(gameState.bases, dt, true);
}

function updateProjectiles(dt) {
  const potentialTargets = [
    ...gameState.heroes,
    ...gameState.minions,
    ...gameState.turrets,
    ...gameState.bases
  ];

  for (let i = gameState.projectiles.length - 1; i >= 0; i--) {
    const p = gameState.projectiles[i];
    if (!p) {
      gameState.projectiles.splice(i, 1);
      continue;
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;

    if (!p.hitIds) p.hitIds = new Set();

    let remove = p.life <= 0;

    if (!remove) {
      for (let j = 0; j < potentialTargets.length; j++) {
        const t = potentialTargets[j];
        if (!t || t.team === p.team || t.hp <= 0) continue;

        const key = getEntityKey(t);
        if (p.hitIds.has(key)) continue;

        const hitRadius = (t.radius || 20) + (p.radius || 7);
        if (Math.hypot(t.x - p.x, t.y - p.y) <= hitRadius) {
          p.hitIds.add(key);
          const isCrit = p.kind !== 'turret' && Math.random() < 0.2;
          const dmg = isCrit ? p.damage * 1.5 : p.damage;
          applyDamage(t, dmg, p.owner, { isCrit, color: p.color });

          if (!p.pierce) {
            remove = true;
            break;
          }
        }
      }
    }

    if (remove) {
      gameState.projectiles.splice(i, 1);
    }
  }
}

export function updateCombat(dt) {
  const safeDt = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 0.05) : 0.016;
  if (gameState.winner) return;

  // Update timer banner notifikasi
  if (gameState.banner && gameState.banner.timer > 0) {
    gameState.banner.timer = Math.max(0, gameState.banner.timer - safeDt);
  }

  // Trickle pasif XP & gold setiap 1 detik
  gameState.passiveTickAccum = (gameState.passiveTickAccum || 0) + safeDt;
  if (gameState.passiveTickAccum >= 1.0) {
    gameState.passiveTickAccum -= 1.0;
    for (let i = 0; i < gameState.heroes.length; i++) {
      const h = gameState.heroes[i];
      if (!h) continue;
      if (h.isPlayer) {
        setPlayerGold(getPlayerGold() + 4);
      } else {
        h.gold = Math.max(0, Math.floor((h.gold || 0) + 4));
      }
      awardXp(h, 6, false);
    }
  }

  // Tick cooldown basic attack, skill, utility & recall channel semua hero
  for (let i = 0; i < gameState.heroes.length; i++) {
    const h = gameState.heroes[i];
    if (!h) continue;
    if (h.attackCooldown > 0) h.attackCooldown = Math.max(0, h.attackCooldown - safeDt);
    if (h.utilityCooldowns) {
      if (h.utilityCooldowns.recall > 0) h.utilityCooldowns.recall = Math.max(0, h.utilityCooldowns.recall - safeDt);
      if (h.utilityCooldowns.heal > 0) h.utilityCooldowns.heal = Math.max(0, h.utilityCooldowns.heal - safeDt);
    }
    if (h.recallTimer > 0 && h.hp > 0) {
      h.recallTimer = Math.max(0, h.recallTimer - safeDt);
      if (h.recallTimer <= 0) {
        h.x = h.team === 'blue' ? 280 : gameState.arenaWidth - 280;
        h.y = gameState.arenaHeight / 2;
        h.hp = h.maxHp;
        addRingEffect(h.x, h.y, 70, '#38bdf8', 0.45);
        addFloatingText(h.x, h.y - 36, 'RECALLED', 'heal');
        if (h.isPlayer) showMatchBanner('Tiba di base! HP pulih penuh.', 'success', 1.8);
      }
    }
    if (Array.isArray(h.skills)) {
      for (let s = 0; s < h.skills.length; s++) {
        const sk = h.skills[s];
        if (sk && sk.remainingCd > 0) sk.remainingCd = Math.max(0, sk.remainingCd - safeDt);
      }
    }
  }

  updateTurrets(safeDt);
  updateProjectiles(safeDt);
  cleanupDeadMinions();

  // Cek kondisi Victory / Defeat
  for (let i = 0; i < gameState.bases.length; i++) {
    const base = gameState.bases[i];
    if (base && base.hp <= 0) {
      const blueWon = base.team === 'red';
      triggerGameOver(blueWon, blueWon ? 'Enemy Base Destroyed!' : 'Your Base Was Destroyed!');
      return;
    }
  }

  if (gameState.matchTime <= 0) {
    const blueWon = gameState.blueKills >= gameState.redKills;
    triggerGameOver(blueWon, 'Time Up! Final Score Decided!');
  }
}

function formatDuration(seconds) {
  const s = Math.max(0, Math.floor(seconds || 0));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function triggerGameOver(playerWon, subtitle) {
  gameState.winner = playerWon ? 'blue' : 'red';
  gameState.shopOpen = false;
  const shopModal = document.getElementById('shopModal');
  if (shopModal) {
    shopModal.classList.add('hidden');
    shopModal.setAttribute('aria-hidden', 'true');
  }

  const titleEl = document.getElementById('gameoverTitle');
  const subEl = document.getElementById('gameoverSubtitle');
  const statsKDAEl = document.getElementById('statsKDA');
  const statsGoldEl = document.getElementById('statsGold');
  const statsDurationEl = document.getElementById('statsDuration');

  if (titleEl) {
    titleEl.textContent = playerWon ? 'VICTORY' : 'DEFEAT';
    titleEl.style.color = playerWon ? '#fbbf24' : '#ef4444';
  }
  if (subEl) subEl.textContent = subtitle || (playerWon ? 'Enemy Base Destroyed!' : 'Your Base Was Destroyed!');

  const kills = gameState.player ? (gameState.player.kills || 0) : 0;
  const deaths = gameState.player ? (gameState.player.deaths || 0) : 0;
  const assists = gameState.player ? (gameState.player.assists || 0) : 0;
  const gold = getPlayerGold();

  if (statsKDAEl) statsKDAEl.textContent = `${kills} / ${deaths} / ${assists}`;
  if (statsGoldEl) statsGoldEl.textContent = String(gold);
  if (statsDurationEl) statsDurationEl.textContent = formatDuration(gameState.elapsedTime);

  saveMatchResult({ won: playerWon, kills, deaths, gold });
  showScreen('gameover');
}
