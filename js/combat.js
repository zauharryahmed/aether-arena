/**
 * @file js/combat.js
 * Hit detection anti double-hit per frame, damage/CRIT, basic attack & skill execution,
 * turret/minion combat, kill/assist/gold rewards, level scaling, dan kondisi Victory/Defeat.
 *
 * Imports:
 * - gameState from ./state.js
 * - addFloatingText, addVFXParticle, addSlashEffect, addRingEffect, spawnProjectile from ./vfx.js
 * - cleanupDeadMinions from ./arena.js
 * - saveMatchResult from ./storage.js
 * - showScreen from ./ui/login.js
 *
 * Named exports:
 * - updateCombat
 * - executeBasicAttack
 * - executeHeroSkill
 * - applyDamage
 */

import { gameState } from './state.js';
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

function getEntityKey(entity) {
  return entity.id || `${entity.role || 'unit'}_${entity.name || ''}_${entity.team}`;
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

export function executeBasicAttack(hero, dirX, dirY) {
  if (!hero || hero.hp <= 0) return false;
  const cd = hero.attackCooldown || 0;
  if (cd > 0) return false;

  const atkSpeed = Math.max(0.4, hero.attackSpeed || 1.0);
  hero.attackCooldown = 1 / atkSpeed;

  const len = Math.hypot(dirX, dirY);
  const nx = len > 0.001 ? dirX / len : Math.cos(hero.angle || 0);
  const ny = len > 0.001 ? dirY / len : Math.sin(hero.angle || 0);
  const aimAngle = Math.atan2(ny, nx);
  hero.angle = aimAngle;

  if (hero.role === 'tank') {
    // Tebasan jarak dekat dengan anti double-hit Set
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
    // Mage & Archer melempar proyektil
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

  skill.remainingCd = Number.isFinite(skill.cooldown) ? skill.cooldown : 5;

  const len = Math.hypot(dirX, dirY);
  const nx = len > 0.001 ? dirX / len : Math.cos(hero.angle || 0);
  const ny = len > 0.001 ? dirY / len : Math.sin(hero.angle || 0);
  const aimAngle = Math.atan2(ny, nx);
  hero.angle = aimAngle;

  const color = skill.color || hero.accentColor || '#60a5fa';
  const hitIds = new Set();

  if (skill.type === 'buff') {
    if (skill.shield) {
      hero.shield = (hero.shield || 0) + skill.shield;
      addFloatingText(hero.x, hero.y - 34, `+${skill.shield} SHD`, 'heal');
    }
    if (skill.bonusHp) {
      hero.hp = Math.min(hero.maxHp, hero.hp + skill.bonusHp);
      addFloatingText(hero.x, hero.y - 34, `+${skill.bonusHp}`, 'heal');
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
        applyDamage(t, skill.damage || 220, hero, { color, isCrit: true });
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
        applyDamage(t, skill.damage || 320, hero, { color, isCrit: skillIdx === 2 });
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
        applyDamage(t, skill.damage || 260, hero, { color, isCrit: true });
      }
    });
    return true;
  }

  // Default: projectile skill (multi-shot untuk skill ultimate archer atau piercing)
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
      damage: (skill.damage || 240) / (count > 1 ? 1.8 : 1),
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
  killer.gold += amount;
  const nextLevel = Math.min(15, 1 + Math.floor((killer.gold - 300) / 350));
  if (nextLevel > (killer.level || 1)) {
    killer.level = nextLevel;
    killer.maxHp += 140;
    killer.hp = Math.min(killer.maxHp, killer.hp + 180);
    killer.attackPower = (killer.attackPower || 100) + 12;
    addFloatingText(killer.x, killer.y - 42, `LVL ${nextLevel}!`, 'gold');
    addRingEffect(killer.x, killer.y, 56, '#fbbf24', 0.35);
  }
  if (killer.isPlayer) {
    addFloatingText(killer.x, killer.y - 28, `+${amount} 🪙`, 'gold');
  }
}

function handleEntityDeath(entity, killer) {
  addVFXParticle(entity.x, entity.y, entity.team === 'blue' ? '#60a5fa' : '#f87171', 6, 175);

  if (entity.role) {
    // Hero death -> respawn di base & catat skor/KDA
    entity.deaths = (entity.deaths || 0) + 1;
    if (entity.team === 'blue') gameState.redKills += 1;
    else gameState.blueKills += 1;

    if (killer && killer.role) {
      killer.kills = (killer.kills || 0) + 1;
      awardGold(killer, 200);
    }

    entity.hp = entity.maxHp;
    entity.shield = 0;
    entity.x = entity.team === 'blue' ? 280 : gameState.arenaWidth - 280;
    entity.y = gameState.arenaHeight / 2 + (Math.random() - 0.5) * 80;
    addRingEffect(entity.x, entity.y, 60, entity.team === 'blue' ? '#3b82f6' : '#ef4444', 0.4);
  } else if (entity.minionType) {
    const reward = entity.minionType === 'shield' ? 60 : 40;
    awardGold(killer, reward);
  } else if (entity.range && entity.cooldown !== undefined) {
    // Turret hancur
    addRingEffect(entity.x, entity.y, 120, '#fbbf24', 0.55);
    awardGold(killer, 350);
  }
}

function updateTurrets(dt) {
  for (let i = 0; i < gameState.turrets.length; i++) {
    const turret = gameState.turrets[i];
    if (!turret || turret.hp <= 0) continue;

    turret.cooldown = Math.max(0, turret.cooldown - dt);

    // Prioritas turret: minion dulu, baru hero
    let target = null;
    let minDist = turret.range || 350;

    for (let m = 0; m < gameState.minions.length; m++) {
      const minion = gameState.minions[m];
      if (!minion || minion.team === turret.team || minion.hp <= 0) continue;
      const dist = Math.hypot(minion.x - turret.x, minion.y - turret.y);
      if (dist < minDist) {
        minDist = dist;
        target = minion;
      }
    }

    if (!target) {
      minDist = turret.range || 350;
      for (let h = 0; h < gameState.heroes.length; h++) {
        const hero = gameState.heroes[h];
        if (!hero || hero.team === turret.team || hero.hp <= 0) continue;
        const dist = Math.hypot(hero.x - turret.x, hero.y - turret.y);
        if (dist < minDist) {
          minDist = dist;
          target = hero;
        }
      }
    }

    turret.targetId = target ? getEntityKey(target) : null;

    if (target && turret.cooldown <= 0) {
      const dx = target.x - turret.x;
      const dy = target.y - turret.y;
      const dist = Math.hypot(dx, dy) || 1;
      spawnProjectile({
        x: turret.x,
        y: turret.y - 12,
        vx: (dx / dist) * 520,
        vy: (dy / dist) * 520,
        damage: turret.attackPower || 180,
        range: (turret.range || 350) + 80,
        team: turret.team,
        owner: turret,
        color: turret.team === 'blue' ? '#60a5fa' : '#f87171',
        kind: 'turret',
        radius: 8
      });
      turret.cooldown = 1.25;
    }
  }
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

  // Tick cooldown basic attack & skill semua hero
  for (let i = 0; i < gameState.heroes.length; i++) {
    const h = gameState.heroes[i];
    if (!h) continue;
    if (h.attackCooldown > 0) h.attackCooldown = Math.max(0, h.attackCooldown - safeDt);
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
  const gold = gameState.player ? (gameState.player.gold || 0) : 0;

  if (statsKDAEl) statsKDAEl.textContent = `${kills} / ${deaths} / ${assists}`;
  if (statsGoldEl) statsGoldEl.textContent = String(gold);
  if (statsDurationEl) statsDurationEl.textContent = formatDuration(gameState.elapsedTime);

  saveMatchResult({ won: playerWon, kills, deaths, gold });
  showScreen('gameover');
}
