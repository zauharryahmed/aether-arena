/**
 * @file tank.js
 * Tank & Fighter heroes: Valiant, Ironclad, Dravenor.
 * Stat definitions, 3 skills each, and 2.5D vector renderers.
 */

export const TANK_HEROES = {
  valiant: {
    id: 'valiant',
    name: 'Valiant',
    role: 'tank',
    title: 'Vanguard Defender',
    description: 'High HP, unstoppable charge, and protective shockwave.',
    maxHp: 2800,
    hp: 2800,
    speed: 150,
    attackPower: 120,
    attackRange: 80,
    attackSpeed: 1.0,
    skills: [
      { id: 'v1', name: 'Shield Bash', cooldown: 5, range: 100, damage: 250 },
      { id: 'v2', name: 'Iron Will', cooldown: 8, range: 0, shield: 400 },
      { id: 'v3', name: 'Earth Shatter', cooldown: 15, range: 160, damage: 500 }
    ],
    render(ctx, x, y, angle, teamColor, animFrame) {
      ctx.save();
      ctx.translate(x, y);
      
      // Shadow / AO
      ctx.beginPath();
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.ellipse(0, 16, 22, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      
      // Body (Heavy armor 2.5D extrusion)
      ctx.rotate(angle);
      
      // Cape / Back
      ctx.fillStyle = '#1e3a8a';
      ctx.beginPath();
      ctx.moveTo(-12, -10);
      ctx.lineTo(-24, -18 + Math.sin(animFrame * 0.1) * 3);
      ctx.lineTo(-24, 18 + Math.sin(animFrame * 0.1) * 3);
      ctx.lineTo(-12, 10);
      ctx.closePath();
      ctx.fill();

      // Torso / Armor
      ctx.beginPath();
      ctx.fillStyle = teamColor;
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#94a3b8';
      ctx.stroke();
      
      // Shield (Left)
      ctx.fillStyle = '#64748b';
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.rect(6, -14, 10, 28);
      ctx.fill();
      ctx.stroke();

      // Sword / Hammer (Right)
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 8);
      ctx.lineTo(20, 16);
      ctx.stroke();

      // Helmet & Rim highlight
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(4, 0, 10, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  },
  ironclad: {
    id: 'ironclad',
    name: 'Ironclad',
    role: 'tank',
    title: 'Juggernaut of Steel',
    description: 'Relentless forward momentum and spinning blade storm.',
    maxHp: 3100,
    hp: 3100,
    speed: 135,
    attackPower: 110,
    attackRange: 85,
    attackSpeed: 0.9,
    skills: [
      { id: 'i1', name: 'Hook Shot', cooldown: 6, range: 220, damage: 180 },
      { id: 'i2', name: 'Blade Whirl', cooldown: 7, range: 120, damage: 320 },
      { id: 'i3', name: 'Colossus', cooldown: 18, range: 0, bonusHp: 600 }
    ],
    render(ctx, x, y, angle, teamColor, animFrame) {
      ctx.save();
      ctx.translate(x, y);
      
      ctx.beginPath();
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.ellipse(0, 16, 24, 13, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(angle);

      // Outer spiked armor
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        let a = (i / 8) * Math.PI * 2;
        let r = i % 2 === 0 ? 20 : 15;
        let px = Math.cos(a) * r;
        let py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = teamColor;
      ctx.lineWidth = 3;
      ctx.stroke();

      // Core cockpit
      ctx.fillStyle = teamColor;
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  },
  dravenor: {
    id: 'dravenor',
    name: 'Dravenor',
    role: 'tank',
    title: 'Warlord of Blood',
    description: 'Lifesteal warrior that thrives in thick teamfights.',
    maxHp: 2600,
    hp: 2600,
    speed: 160,
    attackPower: 135,
    attackRange: 75,
    attackSpeed: 1.1,
    skills: [
      { id: 'd1', name: 'Blood Strike', cooldown: 4, range: 90, damage: 280 },
      { id: 'd2', name: 'Frenzy Rush', cooldown: 7, range: 180, damage: 220 },
      { id: 'd3', name: 'Executioner', cooldown: 14, range: 100, damage: 600 }
    ],
    render(ctx, x, y, angle, teamColor, animFrame) {
      ctx.save();
      ctx.translate(x, y);

      ctx.beginPath();
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.ellipse(0, 16, 20, 11, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(angle);

      // Twin blade silhouette
      ctx.fillStyle = teamColor;
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();

      // Twin blades
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-5, -18);
      ctx.lineTo(15, -24);
      ctx.moveTo(-5, 18);
      ctx.lineTo(15, 24);
      ctx.stroke();

      ctx.restore();
    }
  }
};
