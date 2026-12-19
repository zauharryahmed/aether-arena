/**
 * @file archer.js
 * Archer & Marksman heroes: Sylva, Zephyr, Vexra.
 * Stat definitions, 3 skills each, and 2.5D vector renderers.
 */

export const ARCHER_HEROES = {
  sylva: {
    id: 'sylva',
    name: 'Sylva',
    role: 'archer',
    title: 'Elven Ranger',
    description: 'Rapid sniper arrows and piercing multi-shot volleys.',
    maxHp: 1850,
    hp: 1850,
    speed: 175,
    attackPower: 155,
    attackRange: 350,
    attackSpeed: 1.3,
    skills: [
      { id: 's1', name: 'Piercing Shot', cooldown: 4, range: 380, damage: 290 },
      { id: 's2', name: 'Rapid Volley', cooldown: 7, range: 320, damage: 340 },
      { id: 's3', name: 'Spirit Arrow', cooldown: 14, range: 420, damage: 650 }
    ],
    render(ctx, x, y, angle, teamColor, animFrame) {
      ctx.save();
      ctx.translate(x, y);

      ctx.beginPath();
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.ellipse(0, 16, 16, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(angle);

      // Ranger leathers
      ctx.fillStyle = '#14532d';
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();

      // Bow
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(6, 0, 14, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.stroke();

      // Arrow
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-10, 0);
      ctx.lineTo(16, 0);
      ctx.stroke();

      ctx.restore();
    }
  },
  zephyr: {
    id: 'zephyr',
    name: 'Zephyr',
    role: 'archer',
    title: 'Wind Stalker',
    description: 'High mobility bowman with whirlwind evasion dashes.',
    maxHp: 1800,
    hp: 1800,
    speed: 185,
    attackPower: 145,
    attackRange: 330,
    attackSpeed: 1.4,
    skills: [
      { id: 'z1', name: 'Wind Dart', cooldown: 3.5, range: 360, damage: 260 },
      { id: 'z2', name: 'Gale Dash', cooldown: 6, range: 200, damage: 200 },
      { id: 'z3', name: 'Hurricane Bow', cooldown: 15, range: 380, damage: 600 }
    ],
    render(ctx, x, y, angle, teamColor, animFrame) {
      ctx.save();
      ctx.translate(x, y);

      ctx.beginPath();
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.ellipse(0, 16, 16, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(angle);

      ctx.fillStyle = '#0f766e';
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();

      // Wind aura rings
      ctx.strokeStyle = '#2dd4bf';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 18 + Math.sin(animFrame * 0.2) * 3, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    }
  },
  vexra: {
    id: 'vexra',
    name: 'Vexra',
    role: 'archer',
    title: 'Shadow Crossbowman',
    description: 'Deadly burst crossbow shots from the shadows.',
    maxHp: 1900,
    hp: 1900,
    speed: 170,
    attackPower: 165,
    attackRange: 340,
    attackSpeed: 1.2,
    skills: [
      { id: 'x1', name: 'Bolts of Dread', cooldown: 4, range: 360, damage: 310 },
      { id: 'x2', name: 'Shadow Step', cooldown: 8, range: 220, damage: 240 },
      { id: 'x3', name: 'Execution Bolt', cooldown: 15, range: 400, damage: 700 }
    ],
    render(ctx, x, y, angle, teamColor, animFrame) {
      ctx.save();
      ctx.translate(x, y);

      ctx.beginPath();
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.ellipse(0, 16, 16, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(angle);

      ctx.fillStyle = '#311042';
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();

      // Crossbow silhouette
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(8, -12);
      ctx.lineTo(8, 12);
      ctx.moveTo(0, 0);
      ctx.lineTo(16, 0);
      ctx.stroke();

      ctx.restore();
    }
  }
};
