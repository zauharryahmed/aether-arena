/**
 * @file js/heroes/archer.js
 * Definisi stat, skill 1/2/3, dan renderer vektor Hand-Painted 2.5D Cel-Shaded
 * untuk hero Archer/Marksman: Sylva, Zephyr, Vexra.
 *
 * Named exports:
 * - ARCHER_HEROES
 */

const INK = '#0f172a';

function drawGroundShadow(ctx, rx, ry, ox = 3.5, oy = 10) {
  ctx.beginPath();
  ctx.fillStyle = 'rgba(2, 6, 23, 0.38)';
  ctx.ellipse(0, 7.5, rx * 0.85, ry * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.fillStyle = 'rgba(2, 6, 23, 0.24)';
  ctx.ellipse(ox, oy, rx, ry, -0.18, 0, Math.PI * 2);
  ctx.fill();
}

function drawTeamAccentBadge(ctx, teamColor, radius = 17.5) {
  ctx.save();
  ctx.beginPath();
  ctx.strokeStyle = teamColor;
  ctx.lineWidth = 2;
  ctx.globalAlpha = 0.65;
  ctx.arc(0, 0, radius, -Math.PI * 0.35, Math.PI * 0.35);
  ctx.stroke();
  ctx.restore();
}

export const ARCHER_HEROES = {
  sylva: {
    id: 'sylva',
    name: 'Sylva',
    role: 'archer',
    title: 'Elven Ranger',
    description: 'Rapid sniper arrows and piercing multi-shot volleys.',
    maxHp: 1850,
    hp: 1850,
    radius: 16,
    speed: 175,
    attackPower: 155,
    attackRange: 350,
    attackSpeed: 1.3,
    accentColor: '#84cc16',
    skills: [
      { id: 's1', name: 'Piercing Shot', type: 'projectile', cooldown: 4, range: 390, damage: 290, color: '#84cc16', icon: '🏹' },
      { id: 's2', name: 'Rapid Volley', type: 'projectile', cooldown: 7, range: 330, damage: 340, color: '#4ade80', icon: '🌿' },
      { id: 's3', name: 'Spirit Arrow', type: 'projectile', cooldown: 14, range: 430, damage: 650, color: '#bef264', icon: '✨' }
    ],
    render(ctx, x, y, angle, teamColor, animFrame = 0) {
      const wave = Math.sin(animFrame * 0.12);

      ctx.save();
      ctx.translate(x, y);
      drawGroundShadow(ctx, 17, 9.5, 4, 10);

      ctx.rotate(angle);
      drawTeamAccentBadge(ctx, teamColor, 17.5);

      // Jubah daun ranger berkibar
      ctx.fillStyle = '#14532d';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(-4, -10);
      ctx.lineTo(-22, -11 + wave * 2.5);
      ctx.lineTo(-16, -2 + wave * 1.5);
      ctx.lineTo(-24, 5 + wave * 3);
      ctx.lineTo(-6, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Tabung anak panah (quiver) di punggung
      ctx.save();
      ctx.translate(-9, -6);
      ctx.rotate(-0.4);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-5, -3.5, 10, 7);
      ctx.strokeRect(-5, -3.5, 10, 7);
      // Bulu panah
      ctx.fillStyle = '#bef264';
      ctx.fillRect(-8, -3, 3, 2);
      ctx.fillRect(-8, 1, 3, 2);
      ctx.restore();

      // Tubuh ranger kulit & zamrud (2.5D extrusion)
      const bodyGrad = ctx.createLinearGradient(-10, -12, 10, 12);
      bodyGrad.addColorStop(0, '#22c55e');
      bodyGrad.addColorStop(0.55, '#15803d');
      bodyGrad.addColorStop(1, '#14532d');
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, 12.5, 13.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Busur kayu recurve + tali busur
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(4, 0, 15, -Math.PI * 0.44, Math.PI * 0.44);
      ctx.stroke();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(6.8, -14.7);
      ctx.lineTo(1.5, 0);
      ctx.lineTo(6.8, 14.7);
      ctx.stroke();

      // Anak panah energi siap tembak
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(2, 0);
      ctx.lineTo(22, 0);
      ctx.stroke();
      ctx.fillStyle = '#84cc16';
      ctx.beginPath();
      ctx.moveTo(25, 0);
      ctx.lineTo(19, -3.2);
      ctx.lineTo(19, 3.2);
      ctx.closePath();
      ctx.fill();

      // Tudung elf runcing + trim tim
      ctx.fillStyle = '#166534';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.quadraticCurveTo(4, -9.5, -8, -7);
      ctx.lineTo(-12, 0);
      ctx.lineTo(-8, 7);
      ctx.quadraticCurveTo(4, 9.5, 10, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = teamColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(1, 0, 7.5, -Math.PI * 0.35, Math.PI * 0.35);
      ctx.stroke();

      // Cel-shaded rim highlight
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.62)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(1, -1, 6.5, Math.PI * 0.9, Math.PI * 1.6);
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
    radius: 16,
    speed: 185,
    attackPower: 145,
    attackRange: 335,
    attackSpeed: 1.4,
    accentColor: '#2dd4bf',
    skills: [
      { id: 'z1', name: 'Wind Dart', type: 'projectile', cooldown: 3.5, range: 365, damage: 260, color: '#2dd4bf', icon: '💨' },
      { id: 'z2', name: 'Gale Dash', type: 'dash', cooldown: 6, range: 205, damage: 200, color: '#5eead4', icon: '🌀' },
      { id: 'z3', name: 'Hurricane Bow', type: 'aoe', cooldown: 15, range: 380, damage: 600, color: '#99f6e4', icon: '🌪️' }
    ],
    render(ctx, x, y, angle, teamColor, animFrame = 0) {
      const wave = Math.sin(animFrame * 0.16);
      const spin = animFrame * 0.09;

      ctx.save();
      ctx.translate(x, y);
      drawGroundShadow(ctx, 17, 9.5, 4, 10);

      ctx.rotate(angle);
      drawTeamAccentBadge(ctx, teamColor, 17.5);

      // Pusaran angin tipis berputar
      ctx.strokeStyle = 'rgba(45, 212, 191, 0.55)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, 19, spin, spin + Math.PI * 0.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 19, spin + Math.PI, spin + Math.PI * 1.85);
      ctx.stroke();

      // Dua pita syal angin panjang
      ctx.strokeStyle = '#2dd4bf';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-6, -5);
      ctx.quadraticCurveTo(-15, -10 + wave * 3, -26, -7 + wave * 4);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-6, 5);
      ctx.quadraticCurveTo(-14, 10 - wave * 3, -24, 9 - wave * 4);
      ctx.stroke();

      // Coat agile teal
      const coatGrad = ctx.createLinearGradient(-10, -12, 10, 12);
      coatGrad.addColorStop(0, '#14b8a6');
      coatGrad.addColorStop(0.55, '#0f766e');
      coatGrad.addColorStop(1, '#115e59');
      ctx.fillStyle = coatGrad;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.ellipse(0, 0, 12.5, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Busur perak gale-bow
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(5, 0, 13.5, -Math.PI * 0.42, Math.PI * 0.42);
      ctx.stroke();
      ctx.strokeStyle = '#5eead4';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(8, -13);
      ctx.lineTo(2, 0);
      ctx.lineTo(8, 13);
      ctx.stroke();

      // Anak panah angin bercahaya
      ctx.strokeStyle = '#99f6e4';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(2, 0);
      ctx.lineTo(21, 0);
      ctx.stroke();

      // Kepala bertudung ramping + trim tim
      ctx.fillStyle = '#0f766e';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(1.5, 0, 8.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = teamColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(1.5, 0, 8.2, -Math.PI * 0.35, Math.PI * 0.35);
      ctx.stroke();

      // Cel-shaded rim highlight
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(1, -1, 6.1, Math.PI * 0.9, Math.PI * 1.6);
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
    radius: 16.5,
    speed: 170,
    attackPower: 165,
    attackRange: 345,
    attackSpeed: 1.2,
    accentColor: '#a855f7',
    skills: [
      { id: 'x1', name: 'Bolts of Dread', type: 'projectile', cooldown: 4, range: 370, damage: 310, color: '#a855f7', icon: '🎯' },
      { id: 'x2', name: 'Shadow Step', type: 'dash', cooldown: 8, range: 225, damage: 240, color: '#7e22ce', icon: '👤' },
      { id: 'x3', name: 'Execution Bolt', type: 'projectile', cooldown: 15, range: 410, damage: 700, color: '#d8b4fe', icon: '⚡' }
    ],
    render(ctx, x, y, angle, teamColor, animFrame = 0) {
      const wave = Math.sin(animFrame * 0.11);

      ctx.save();
      ctx.translate(x, y);
      drawGroundShadow(ctx, 17.5, 9.5, 4, 10);

      ctx.rotate(angle);
      drawTeamAccentBadge(ctx, teamColor, 18);

      // Ekor mantel swallowtail bayangan
      ctx.fillStyle = '#1e1b4b';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(-4, -10);
      ctx.lineTo(-24, -13 + wave * 2);
      ctx.lineTo(-14, 0);
      ctx.lineTo(-24, 13 - wave * 2);
      ctx.lineTo(-4, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Mantel assassin ungu gelap (2.5D extrusion)
      const cloakGrad = ctx.createLinearGradient(-10, -12, 10, 12);
      cloakGrad.addColorStop(0, '#581c87');
      cloakGrad.addColorStop(0.55, '#2e1065');
      cloakGrad.addColorStop(1, '#111827');
      ctx.fillStyle = cloakGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, 13, 13.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Crossbow mekanis berat (arbalest)
      ctx.save();
      ctx.translate(4, 0);
      // Batang tengah arbalest
      ctx.fillStyle = '#475569';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.fillRect(0, -2.5, 19, 5);
      ctx.strokeRect(0, -2.5, 19, 5);
      // Lengan lengkung ganda crossbow
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(13, -13);
      ctx.quadraticCurveTo(16, 0, 13, 13);
      ctx.stroke();
      // Tali & bolt ungu menyala
      ctx.strokeStyle = '#e879f9';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(13, -12.5);
      ctx.lineTo(6, 0);
      ctx.lineTo(13, 12.5);
      ctx.stroke();
      ctx.fillStyle = '#d8b4fe';
      ctx.beginPath();
      ctx.moveTo(24, 0);
      ctx.lineTo(17, -3);
      ctx.lineTo(17, 3);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Tudung tinggi & visor optik ungu
      ctx.fillStyle = '#3b0764';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(1, 0, 8.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Visor menyala
      ctx.fillStyle = '#c084fc';
      ctx.fillRect(6.8, -3.8, 2.8, 7.6);

      // Emblem bahu tim
      ctx.strokeStyle = teamColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 11.2, Math.PI * 0.65, Math.PI * 1.35);
      ctx.stroke();

      // Cel-shaded rim highlight
      ctx.strokeStyle = 'rgba(243, 232, 255, 0.58)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0.5, -1, 6.4, Math.PI * 0.9, Math.PI * 1.6);
      ctx.stroke();

      ctx.restore();
    }
  }
};
