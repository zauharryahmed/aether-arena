/**
 * @file js/heroes/mage.js
 * Definisi stat, skill 1/2/3, dan renderer vektor Hand-Painted 2.5D Cel-Shaded
 * untuk hero Mage: Lumia, Cryos, Ignis.
 *
 * Named exports:
 * - MAGE_HEROES
 */

const INK = '#0f172a';

function drawGroundShadow(ctx, rx, ry, ox = 4, oy = 11) {
  ctx.beginPath();
  ctx.fillStyle = 'rgba(2, 6, 23, 0.38)';
  ctx.ellipse(0, 8, rx * 0.85, ry * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.fillStyle = 'rgba(2, 6, 23, 0.24)';
  ctx.ellipse(ox, oy, rx, ry, -0.18, 0, Math.PI * 2);
  ctx.fill();
}

function drawTeamAccentBadge(ctx, teamColor, radius = 19) {
  ctx.save();
  ctx.beginPath();
  ctx.strokeStyle = teamColor;
  ctx.lineWidth = 2;
  ctx.globalAlpha = 0.65;
  ctx.arc(0, 0, radius, -Math.PI * 0.35, Math.PI * 0.35);
  ctx.stroke();
  ctx.restore();
}

export const MAGE_HEROES = {
  lumia: {
    id: 'lumia',
    name: 'Lumia',
    role: 'mage',
    title: 'Arcane Sorceress',
    description: 'Devastating area-of-effect spells and starfire barrages.',
    maxHp: 1800,
    hp: 1800,
    radius: 17,
    speed: 160,
    attackPower: 160,
    attackRange: 285,
    attackSpeed: 0.8,
    accentColor: '#c084fc',
    skills: [
      { id: 'l1', name: 'Arcane Orb', type: 'projectile', cooldown: 4, range: 330, damage: 300, color: '#c084fc', icon: '🔮' },
      { id: 'l2', name: 'Time Warp', type: 'aoe', cooldown: 9, range: 210, damage: 180, color: '#a855f7', icon: '⏳' },
      { id: 'l3', name: 'Supernova', type: 'aoe', cooldown: 16, range: 360, damage: 700, color: '#fde047', icon: '✨' }
    ],
    render(ctx, x, y, angle, teamColor, animFrame = 0) {
      const floatOff = Math.sin(animFrame * 0.1) * 2;
      const spin = animFrame * 0.06;

      ctx.save();
      ctx.translate(x, y);
      drawGroundShadow(ctx, 18, 10, 4, 10);

      ctx.rotate(angle);
      drawTeamAccentBadge(ctx, teamColor, 18);

      // Ekor jubah bintang berkibar (2.5D extrusion)
      ctx.fillStyle = '#312e81';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-4, -12);
      ctx.quadraticCurveTo(-18, -14 + floatOff, -24, -6 + floatOff);
      ctx.lineTo(-20, 0);
      ctx.lineTo(-24, 6 - floatOff);
      ctx.quadraticCurveTo(-18, 14 - floatOff, -4, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Jubah utama berlapis gradasi ungu-indigo
      const robeGrad = ctx.createLinearGradient(-12, -14, 12, 14);
      robeGrad.addColorStop(0, '#7e22ce');
      robeGrad.addColorStop(0.55, '#4c1d95');
      robeGrad.addColorStop(1, '#1e1b4b');
      ctx.fillStyle = robeGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Kerah bahu berlis emas
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 11.5, Math.PI * 0.55, Math.PI * 1.45);
      ctx.stroke();

      // Tongkat astral emas + kristal melayang
      ctx.save();
      ctx.translate(5, 13);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-14, 0);
      ctx.lineTo(14, 0);
      ctx.stroke();
      // Cincin kepala tongkat
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.fillStyle = '#c084fc';
      ctx.beginPath();
      ctx.moveTo(19, 0);
      ctx.lineTo(14, -5);
      ctx.lineTo(9, 0);
      ctx.lineTo(14, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Orb bintang mengorbit di sisi depan-kiri
      const orbX = 12 + Math.cos(spin) * 5;
      const orbY = -12 + Math.sin(spin) * 3;
      ctx.fillStyle = '#e879f9';
      ctx.beginPath();
      ctx.arc(orbX, orbY, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.arc(orbX, orbY, 2, 0, Math.PI * 2);
      ctx.fill();

      // Tudung/hood & aksen tim
      ctx.fillStyle = '#581c87';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.arc(2, 0, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Diadem/mahkota bintang tim
      ctx.fillStyle = teamColor;
      ctx.beginPath();
      ctx.moveTo(11, 0);
      ctx.lineTo(6, -5.5);
      ctx.lineTo(7, 0);
      ctx.lineTo(6, 5.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cel-shaded rim highlight
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.68)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(1, -1, 7.2, Math.PI * 0.9, Math.PI * 1.6);
      ctx.stroke();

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
    radius: 17,
    speed: 155,
    attackPower: 150,
    attackRange: 300,
    attackSpeed: 0.85,
    accentColor: '#38bdf8',
    skills: [
      { id: 'c1', name: 'Frost Bolt', type: 'projectile', cooldown: 4, range: 345, damage: 270, color: '#38bdf8', icon: '❄️' },
      { id: 'c2', name: 'Ice Prison', type: 'aoe', cooldown: 8, range: 245, damage: 210, color: '#7dd3fc', icon: '🧊' },
      { id: 'c3', name: 'Blizzard', type: 'aoe', cooldown: 15, range: 310, damage: 600, color: '#e0f2fe', icon: '🌨️' }
    ],
    render(ctx, x, y, angle, teamColor, animFrame = 0) {
      ctx.save();
      ctx.translate(x, y);
      drawGroundShadow(ctx, 18.5, 10, 4, 10);

      ctx.rotate(angle);
      drawTeamAccentBadge(ctx, teamColor, 18);

      // Jubah kristal bersudut (2.5D extrusion)
      ctx.fillStyle = '#075985';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(10, -10);
      ctx.lineTo(14, 0);
      ctx.lineTo(10, 10);
      ctx.lineTo(-6, 15);
      ctx.lineTo(-22, 8);
      ctx.lineTo(-16, 0);
      ctx.lineTo(-22, -8);
      ctx.lineTo(-6, -15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Mantel atas es bening (cel-shaded)
      const iceGrad = ctx.createLinearGradient(-10, -14, 12, 14);
      iceGrad.addColorStop(0, '#bae6fd');
      iceGrad.addColorStop(0.5, '#0284c7');
      iceGrad.addColorStop(1, '#0c4a6e');
      ctx.fillStyle = iceGrad;
      ctx.beginPath();
      ctx.moveTo(11, 0);
      ctx.lineTo(2, -13);
      ctx.lineTo(-11, -11);
      ctx.lineTo(-13, 0);
      ctx.lineTo(-11, 11);
      ctx.lineTo(2, 13);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Tongkat es kristalin (sisi kanan)
      ctx.save();
      ctx.translate(5, 13);
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-12, 0);
      ctx.lineTo(14, 0);
      ctx.stroke();
      ctx.fillStyle = '#e0f2fe';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(22, 0);
      ctx.lineTo(13, -6);
      ctx.lineTo(11, 0);
      ctx.lineTo(13, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // 3 pecahan es tajam berputar di sekitar Archon
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + animFrame * 0.05;
        const sx = Math.cos(a) * 19;
        const sy = Math.sin(a) * 19;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(a + Math.PI * 0.5);
        ctx.fillStyle = '#7dd3fc';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(0, -5);
        ctx.lineTo(3, 0);
        ctx.lineTo(0, 5);
        ctx.lineTo(-3, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Mahkota glasial + aksen tim
      ctx.fillStyle = '#e0f2fe';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(1, 0, 8.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = teamColor;
      ctx.beginPath();
      ctx.moveTo(9, 0);
      ctx.lineTo(3, -5);
      ctx.lineTo(4, 0);
      ctx.lineTo(3, 5);
      ctx.closePath();
      ctx.fill();

      // Rim highlight kiri-atas
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.arc(0, -1, 6.8, Math.PI * 0.9, Math.PI * 1.65);
      ctx.stroke();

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
    radius: 17,
    speed: 165,
    attackPower: 170,
    attackRange: 275,
    attackSpeed: 0.9,
    accentColor: '#fb923c',
    skills: [
      { id: 'ig1', name: 'Fireball', type: 'projectile', cooldown: 3.5, range: 320, damage: 320, color: '#f97316', icon: '🔥' },
      { id: 'ig2', name: 'Flame Dash', type: 'dash', cooldown: 7, range: 185, damage: 250, color: '#fb923c', icon: '💨' },
      { id: 'ig3', name: 'Meteor Shower', type: 'aoe', cooldown: 16, range: 350, damage: 750, color: '#ef4444', icon: '☄️' }
    ],
    render(ctx, x, y, angle, teamColor, animFrame = 0) {
      const flicker = Math.sin(animFrame * 0.22) * 2.2;

      ctx.save();
      ctx.translate(x, y);
      drawGroundShadow(ctx, 18, 10, 4, 10);

      ctx.rotate(angle);
      drawTeamAccentBadge(ctx, teamColor, 18);

      // Jubah bara berombak belakang
      ctx.fillStyle = '#7c2d12';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-4, -12);
      ctx.quadraticCurveTo(-16, -15 + flicker * 0.4, -24, -10 + flicker * 0.7);
      ctx.lineTo(-18, -3);
      ctx.lineTo(-26, 0 + flicker * 0.6);
      ctx.lineTo(-18, 4);
      ctx.lineTo(-23, 11 - flicker * 0.7);
      ctx.quadraticCurveTo(-16, 15, -4, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Mantel utama pyromancer
      const fireGrad = ctx.createLinearGradient(-12, -14, 12, 14);
      fireGrad.addColorStop(0, '#ea580c');
      fireGrad.addColorStop(0.55, '#9a3412');
      fireGrad.addColorStop(1, '#431407');
      ctx.fillStyle = fireGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 14.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Braziers bahu kuningan
      ctx.fillStyle = '#d97706';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(-2, side * 12.5, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Tongkat api + nyala api berlapis
      ctx.save();
      ctx.translate(4, 13);
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-12, 0);
      ctx.lineTo(13, 0);
      ctx.stroke();
      ctx.fillStyle = '#f97316';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(22 + flicker * 0.5, 0);
      ctx.quadraticCurveTo(15, -7, 11, 0);
      ctx.quadraticCurveTo(15, 7, 22 + flicker * 0.5, 0);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(15.5, 0, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Ember mengorbit
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.arc(13 + flicker * 0.5, -10, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(13 + flicker * 0.5, -10, 1.9, 0, Math.PI * 2);
      ctx.fill();

      // Cowl / tudung pyromancer + trim tim
      ctx.fillStyle = '#9a3412';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.arc(2, 0, 9.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = teamColor;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(2, 0, 9.2, -Math.PI * 0.35, Math.PI * 0.35);
      ctx.stroke();

      // Cel-shaded rim highlight
      ctx.strokeStyle = 'rgba(255, 237, 213, 0.7)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(1, -1, 6.8, Math.PI * 0.9, Math.PI * 1.6);
      ctx.stroke();

      ctx.restore();
    }
  }
};
