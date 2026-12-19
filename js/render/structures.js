/**
 * @file structures.js
 * 2.5D tiered stone bases, turrets, crystal peaks, and health bars.
 */

export function renderStructures(ctx) {
  // Rendered in game.js via gameState.bases and gameState.turrets
}

export function renderBase(ctx, base) {
  ctx.save();
  ctx.translate(base.x, base.y);

  // Shadow / AO
  ctx.beginPath();
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.ellipse(0, base.radius * 0.5, base.radius, base.radius * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tiered stone base
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.arc(0, 0, base.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = base.team === 'blue' ? '#3b82f6' : '#ef4444';
  ctx.lineWidth = 6;
  ctx.stroke();

  // Crystal peak
  ctx.fillStyle = base.team === 'blue' ? '#60a5fa' : '#f87171';
  ctx.beginPath();
  ctx.arc(0, -10, base.radius * 0.4, 0, Math.PI * 2);
  ctx.fill();

  // Health bar
  const barW = 100;
  const barH = 10;
  ctx.fillStyle = 'rgba(0,0,0,0.7)';
  ctx.fillRect(-barW / 2, -base.radius - 24, barW, barH);
  ctx.fillStyle = base.team === 'blue' ? '#3b82f6' : '#ef4444';
  ctx.fillRect(-barW / 2, -base.radius - 24, barW * (base.hp / base.maxHp), barH);

  ctx.restore();
}

export function renderTurret(ctx, turret) {
  ctx.save();
  ctx.translate(turret.x, turret.y);

  ctx.beginPath();
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.ellipse(0, 16, 22, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Turret body
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.arc(0, 0, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = turret.team === 'blue' ? '#3b82f6' : '#ef4444';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Gun barrel
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(0, -5, 24, 10);

  // Health bar
  const barW = 60;
  const barH = 6;
  ctx.fillStyle = 'rgba(0,0,0,0.7)';
  ctx.fillRect(-barW / 2, -30, barW, barH);
  ctx.fillStyle = turret.team === 'blue' ? '#3b82f6' : '#ef4444';
  ctx.fillRect(-barW / 2, -30, barW * (turret.hp / turret.maxHp), barH);

  ctx.restore();
}
