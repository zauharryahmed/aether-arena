/**
 * @file units.js
 * Foot rings, ambient occlusion, minion renderer, hero renderer wrapper, health bars, and floating text.
 */

export function renderMinion(ctx, minion) {
  ctx.save();
  ctx.translate(minion.x, minion.y);

  // Shadow
  ctx.beginPath();
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.ellipse(0, 12, 14, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Body
  ctx.fillStyle = minion.team === 'blue' ? '#2563eb' : '#dc2626';
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Health bar
  const barW = 36;
  const barH = 4;
  ctx.fillStyle = 'rgba(0,0,0,0.7)';
  ctx.fillRect(-barW / 2, -18, barW, barH);
  ctx.fillStyle = minion.team === 'blue' ? '#60a5fa' : '#f87171';
  ctx.fillRect(-barW / 2, -18, barW * (minion.hp / minion.maxHp), barH);

  ctx.restore();
}

export function renderHeroUnit(ctx, hero, animFrame) {
  ctx.save();
  
  // Team Foot Ring
  ctx.beginPath();
  ctx.strokeStyle = hero.team === 'blue' ? '#3b82f6' : '#ef4444';
  ctx.lineWidth = 3;
  ctx.arc(hero.x, hero.y, 22, 0, Math.PI * 2);
  ctx.stroke();

  // Delegate to specific hero render function if available
  if (hero.render) {
    hero.render(ctx, hero.x, hero.y, hero.angle || 0, hero.team === 'blue' ? '#3b82f6' : '#ef4444', animFrame);
  }

  // Health bar above hero
  const barW = 50;
  const barH = 6;
  ctx.fillStyle = 'rgba(0,0,0,0.7)';
  ctx.fillRect(hero.x - barW / 2, hero.y - 32, barW, barH);
  ctx.fillStyle = hero.team === 'blue' ? '#3b82f6' : '#ef4444';
  ctx.fillRect(hero.x - barW / 2, hero.y - 32, barW * (hero.hp / hero.maxHp), barH);

  // Name tag
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(hero.name, hero.x, hero.y - 42);

  ctx.restore();
}
