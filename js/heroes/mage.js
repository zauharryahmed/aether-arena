/**
 * @file mage.js
 * Mage heroes: Lumia, Cryos, Ignis.
 * Stat definitions, 3 skills each, and 2.5D vector renderers.
 */

export const MAGE_HEROES = {
  lumia: {
    id: 'lumia',
    name: 'Lumia',
    role: 'mage',
    title: 'Arcane Sorceress',
    description: 'Devastating area-of-effect spells and starfire barrages.',
    maxHp: 1800,
    hp: 1800,
    speed: 160,
    attackPower: 160,
    attackRange: 280,
    attackSpeed: 0.8,
    skills: [
      { id: 'l1', name: 'Arcane Orb', cooldown: 4, range: 320, damage: 300 },
      { id: 'l2', name: 'Time Warp', cooldown: 9, range: 200, damage: 150 },
      { id: 'l3', name: 'Supernova', cooldown: 16, range: 350, damage: 700 }
    ],
    render(ctx, x, y, angle, teamColor, animFrame) {
      ctx.save();
      ctx.translate(x, y);

      ctx.beginPath();
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.ellipse(0, 16, 18, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(angle);

      // Robe base
      ctx.fillStyle = '#4c1d95';
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();

      // Floating staff/crystal
      ctx.fillStyle = '#c084fc';
      ctx.beginPath();
      ctx.arc(16 + Math.sin(animFrame * 0.2) * 4, 0, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = teamColor;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Hood
      ctx.fillStyle = teamColor;
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  },
  cryos: {
    id: 'cryos',
    name: 'Cryos',
    role: 'mage',
    title: 'Glacial Archon',
    description: 'Freezes enemies in place with absolute zero frost bolts.',
    maxHp: 1900,
    hp: 1900,
    speed: 155,
    attackPower: 150,
    attackRange: 300,
    attackSpeed: 0.85,
    skills: [
      { id: 'c1', name: 'Frost Bolt', cooldown: 4, range: 340, damage: 270 },
      { id: 'c2', name: 'Ice Prison', cooldown: 8, range: 240, damage: 200 },
      { id: 'c3', name: 'Blizzard', cooldown: 15, range: 300, damage: 600 }
    ],
    render(ctx, x, y, angle, teamColor, animFrame) {
      ctx.save();
      ctx.translate(x, y);

      ctx.beginPath();
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.ellipse(0, 16, 18, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(angle);

      // Ice crystal robes
      ctx.fillStyle = '#0284c7';
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();

      // Floating ice shards
      ctx.fillStyle = '#38bdf8';
      for (let i = 0; i < 3; i++) {
        let a = (i / 3) * Math.PI * 2 + animFrame * 0.05;
        let px = Math.cos(a) * 18;
        let py = Math.sin(a) * 18;
        ctx.beginPath();
        ctx.arc(px, py, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  },
  ignis: {
    id: 'ignis',
    name: 'Ignis',
    role: 'mage',
    title: 'Flame Pyromancer',
    description: 'Scorches lanes with continuous firestorms and exploding embers.',
    maxHp: 1750,
    hp: 1750,
    speed: 165,
    attackPower: 170,
    attackRange: 270,
    attackSpeed: 0.9,
    skills: [
      { id: 'ig1', name: 'Fireball', cooldown: 3.5, range: 310, damage: 320 },
      { id: 'ig2', name: 'Flame Dash', cooldown: 7, range: 180, damage: 250 },
      { id: 'ig3', name: 'Meteor Shower', cooldown: 16, range: 350, damage: 750 }
    ],
    render(ctx, x, y, angle, teamColor, animFrame) {
      ctx.save();
      ctx.translate(x, y);

      ctx.beginPath();
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.ellipse(0, 16, 18, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(angle);

      // Flame robes
      ctx.fillStyle = '#9a3412';
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();

      // Orbiting fire ember
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.arc(14 + Math.sin(animFrame * 0.15) * 3, 0, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }
};
