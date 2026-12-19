/**
 * @file input.js
 * Multi-touch joystick + action buttons & keyboard handlers.
 */

import { gameState } from './state.js';

export function initInputHandlers() {
  const joystickZone = document.getElementById('joystickZone');
  const joystickStick = document.getElementById('joystickStick');

  if (joystickZone) {
    joystickZone.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      gameState.input.joystickActive = true;
      gameState.input.joystickPointerId = e.pointerId;
      updateJoystickPosition(e, joystickZone, joystickStick);
      try {
        joystickZone.setPointerCapture(e.pointerId);
      } catch {}
    });

    joystickZone.addEventListener('pointermove', (e) => {
      if (!gameState.input.joystickActive || e.pointerId !== gameState.input.joystickPointerId) return;
      e.preventDefault();
      updateJoystickPosition(e, joystickZone, joystickStick);
    });

    const endJoystick = (e) => {
      if (e.pointerId !== gameState.input.joystickPointerId) return;
      gameState.input.joystickActive = false;
      gameState.input.joystickPointerId = null;
      gameState.input.moveVector = { x: 0, y: 0 };
      if (joystickStick) joystickStick.style.transform = `translate(0px, 0px)`;
    };

    joystickZone.addEventListener('pointerup', endJoystick);
    joystickZone.addEventListener('pointercancel', endJoystick);
  }

  const isTypingInInput = (target) => {
    if (!target) return false;
    const tag = target.tagName ? target.tagName.toLowerCase() : '';
    return tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable;
  };

  // Keyboard listeners
  window.addEventListener('keydown', (e) => {
    if (isTypingInInput(e.target) || gameState.currentScreen !== 'playing') return;
    const key = e.key.toLowerCase();
    gameState.input.keys[key] = true;
    if (key === '1' || key === 'j') gameState.input.skillTriggered = 1;
    if (key === '2' || key === 'k') gameState.input.skillTriggered = 2;
    if (key === '3' || key === 'l') gameState.input.skillTriggered = 3;
    if (key === ' ') {
      e.preventDefault();
      gameState.input.basicAttacking = true;
    }
  });

  window.addEventListener('keyup', (e) => {
    if (isTypingInInput(e.target)) return;
    const key = e.key.toLowerCase();
    gameState.input.keys[key] = false;
    if (key === ' ') gameState.input.basicAttacking = false;
  });

  // Action buttons
  ['1', '2', '3'].forEach((num) => {
    const btn = document.getElementById(`skill${num}Btn`);
    if (btn) {
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        gameState.input.skillTriggered = parseInt(num, 10);
      });
    }
  });

  const atkBtn = document.getElementById('basicAttackBtn');
  if (atkBtn) {
    const stopAtk = () => { gameState.input.basicAttacking = false; };
    atkBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      gameState.input.basicAttacking = true;
    });
    atkBtn.addEventListener('pointerup', stopAtk);
    atkBtn.addEventListener('pointercancel', stopAtk);
    atkBtn.addEventListener('pointerleave', stopAtk);
  }
}

function updateJoystickPosition(e, zone, stick) {
  const rect = zone.getBoundingClientRect();
  const centerX = rect.width / 2;
  const centerY = rect.height / 2;
  const x = e.clientX - rect.left - centerX;
  const y = e.clientY - rect.top - centerY;
  
  const dist = Math.hypot(x, y);
  const maxRadius = 50;
  const angle = Math.atan2(y, x);

  const clampedDist = Math.min(dist, maxRadius);
  const stickX = Math.cos(angle) * clampedDist;
  const stickY = Math.sin(angle) * clampedDist;

  if (stick) {
    stick.style.transform = `translate(${stickX}px, ${stickY}px)`;
  }

  gameState.input.moveVector = {
    x: Math.cos(angle) * (clampedDist / maxRadius),
    y: Math.sin(angle) * (clampedDist / maxRadius)
  };

  if (clampedDist > 10) {
    gameState.input.aimVector = { x: Math.cos(angle), y: Math.sin(angle) };
  }
}

export function updateInputMovement(dt) {
  if (!gameState.player || gameState.player.hp <= 0) return;

  let moveX = gameState.input.moveVector.x;
  let moveY = gameState.input.moveVector.y;

  // Keyboard fallback
  if (gameState.input.keys['w'] || gameState.input.keys['arrowup']) moveY = -1;
  if (gameState.input.keys['s'] || gameState.input.keys['arrowdown']) moveY = 1;
  if (gameState.input.keys['a'] || gameState.input.keys['arrowleft']) moveX = -1;
  if (gameState.input.keys['d'] || gameState.input.keys['arrowright']) moveX = 1;

  if (moveX !== 0 || moveY !== 0) {
    let len = Math.hypot(moveX, moveY);
    if (len > 0) {
      moveX /= len;
      moveY /= len;
    }
    gameState.player.x += moveX * gameState.player.speed * dt;
    gameState.player.y += moveY * gameState.player.speed * dt;
    gameState.player.angle = Math.atan2(moveY, moveX);
    gameState.input.aimVector = { x: moveX, y: moveY };
  }
}
