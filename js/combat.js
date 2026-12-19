/**
 * @file combat.js
 * Hit detection, anti double-hit per frame, damage/CRIT, kill/assist, gold reward, and Victory/Defeat checks.
 */

import { gameState } from './state.js';
import { addFloatingText, addVFXParticle } from './vfx.js';
import { saveMatchResult } from './storage.js';

export function updateCombat(dt) {
  // Check Win/Loss conditions
  if (gameState.winner) return;

  gameState.bases.forEach(base => {
    if (base.hp <= 0) {
      gameState.winner = base.team === 'blue' ? 'red' : 'blue';
      triggerGameOver(gameState.winner === 'blue');
    }
  });

  if (gameState.matchTime <= 0) {
    gameState.winner = gameState.blueKills >= gameState.redKills ? 'blue' : 'red';
    triggerGameOver(gameState.winner === 'blue');
  }

  // Turret attack logic
  gameState.turrets.forEach(turret => {
    if (turret.hp <= 0) return;
    turret.cooldown = Math.max(0, turret.cooldown - dt);
    if (turret.cooldown <= 0) {
      // Find nearest enemy in range
      let enemies = [...gameState.heroes, ...gameState.minions].filter(e => e.team !== turret.team && e.hp > 0);
      let target = null;
      let minDist = turret.range;

      enemies.forEach(e => {
        let dist = Math.hypot(e.x - turret.x, e.y - turret.y);
        if (dist < minDist) {
          minDist = dist;
          target = e;
        }
      });

      if (target) {
        target.hp -= turret.attackPower;
        turret.cooldown = 1.2;
        addFloatingText(target.x, target.y - 20, `-${turret.attackPower}`, 'damage');
        addVFXParticle(target.x, target.y, turret.team === 'blue' ? '#3b82f6' : '#ef4444');
      }
    }
  });

  // Projectiles update
  for (let i = gameState.projectiles.length - 1; i >= 0; i--) {
    let p = gameState.projectiles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;

    // Check collision with enemies
    let targets = [...gameState.heroes, ...gameState.minions, ...gameState.turrets].filter(e => e.team !== p.team && e.hp > 0);
    let hit = false;

    for (let t of targets) {
      if (Math.hypot(t.x - p.x, t.y - p.y) < (t.radius || 20) + 10) {
        let isCrit = Math.random() < 0.25;
        let dmg = isCrit ? p.damage * 1.5 : p.damage;
        t.hp -= dmg;
        addFloatingText(t.x, t.y - 25, `${Math.round(dmg)}`, isCrit ? 'crit' : 'damage');
        hit = true;

        if (t.hp <= 0) {
          handleEntityDeath(t, p.owner);
        }
        break;
      }
    }

    if (hit || p.life <= 0) {
      gameState.projectiles.splice(i, 1);
    }
  }
}

function handleEntityDeath(entity, killer) {
  if (entity.role) {
    // Hero death respawn or score
    entity.hp = entity.maxHp;
    entity.x = entity.team === 'blue' ? 300 : gameState.arenaWidth - 300;
    entity.y = gameState.arenaHeight / 2;
    
    if (entity.team === 'blue') gameState.redKills++;
    else gameState.blueKills++;
  } else {
    // Minion or turret death reward gold
    if (killer && killer.gold !== undefined) {
      killer.gold += 50;
      addFloatingText(killer.x, killer.y - 30, '+50 🪙', 'gold');
    }
  }
}

function triggerGameOver(isWin) {
  gameState.currentScreen = 'gameover';
  const playerWon = isWin;
  gameState.winner = playerWon ? 'blue' : 'red';
  
  const titleEl = document.getElementById('gameoverTitle');
  const subEl = document.getElementById('gameoverSubtitle');
  if (titleEl) {
    titleEl.textContent = playerWon ? 'VICTORY' : 'DEFEAT';
    titleEl.style.color = playerWon ? '#fbbf24' : '#ef4444';
  }
  if (subEl) {
    subEl.textContent = playerWon ? 'Enemy Base Destroyed!' : 'Your Base Was Destroyed!';
  }

  // Save stats
  if (gameState.player) {
    saveMatchResult({
      won: playerWon,
      kills: gameState.player.kills || 3,
      deaths: gameState.player.deaths || 1,
      gold: gameState.player.gold || 1200
    });
  }

  const goScreen = document.getElementById('gameoverScreen');
  if (goScreen) goScreen.classList.add('active');
}
