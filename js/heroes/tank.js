/**
 * @file js/heroes/tank.js
 * Definisi stat, skill 1/2/3, dan renderer vektor Hand-Painted 2.5D Cel-Shaded
 * untuk hero Tank/Fighter: Valiant, Ironclad, Dravenor.
 *
 * Named exports:
 * - TANK_HEROES
 */

const INK = '#0f172a';

function drawGroundShadow(ctx, rx, ry, ox = 4, oy = 11) {
  // Ambient occlusion tepat di bawah kaki
  ctx.beginPath();
  ctx.fillStyle = 'rgba(2, 6, 23, 0.42)';
  ctx.ellipse(0, 8, rx * 0.85, ry * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();

  // Bayangan arah matahari konsisten (kiri-atas -> kanan-bawah)
  ctx.beginPath();
  ctx.fillStyle = 'rgba(2, 6, 23, 0.28)';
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

export const TANK_HEROES = {
  valiant: {
    id: 'valiant',
    name: 'Valiant',
    role: 'tank',
    title: 'Vanguard Defender',
    description: 'High HP, shield slam, and unstoppable charge.',
    maxHp: 2800,
    hp: 2800,
    radius: 20,
    speed: 150,
    attackPower: 120,
    attackRange: 82,
    attackSpeed: 1.0,
    accentColor: '#f59e0b',
    skills: [
      { id: 'v1', name: 'Shield Bash', type: 'dash', cooldown: 5, range: 110, damage: 250, color: '#60a5fa', icon: '🛡️' },
      { id: 'v2', name: 'Iron Will', type: 'buff', cooldown: 8, range: 0, shield: 420, damage: 140, color: '#fbbf24', icon: '✨' },
      { id: 'v3', name: 'Earth Shatter', type: 'aoe', cooldown: 15, range: 165, damage: 500, color: '#f59e0b', icon: '⚡' }
    ],
    render(ctx, x, y, angle, teamColor, animFrame = 0) {
      const wave = Math.sin(animFrame * 0.08);
      const bob = Math.sin(animFrame * 0.09) * 1.2;

      ctx.save();
      ctx.translate(x, y);
      drawGroundShadow(ctx, 22, 12, 5, 11);

      ctx.rotate(angle);
      drawTeamAccentBadge(ctx, teamColor, 20);

      // Jubah belakang berkibar
      ctx.fillStyle = '#1e3a8a';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-8, -10);
      ctx.quadraticCurveTo(-18, -14 + wave * 2, -26, -15 + wave * 3);
      ctx.lineTo(-22, 0 + wave * 2);
      ctx.lineTo(-26, 15 + wave * 3);
      ctx.quadraticCurveTo(-18, 14 + wave * 2, -8, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Aksen emas ujung jubah
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-24, -13 + wave * 3);
      ctx.lineTo(-21, 0 + wave * 2);
      ctx.lineTo(-24, 13 + wave * 3);
      ctx.stroke();

      // Extrusion bawah torso armor (2.5D depth)
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(-2, 2, 16, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Torso armor utama (cel-shaded)
      const bodyGrad = ctx.createLinearGradient(-12, -16, 12, 16);
      bodyGrad.addColorStop(0, '#e2e8f0');
      bodyGrad.addColorStop(0.55, '#94a3b8');
      bodyGrad.addColorStop(1, '#475569');
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.ellipse(0, -1 + bob * 0.4, 15, 16.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Pauldrons (pelindung bahu kiri-kanan)
      ctx.fillStyle = '#cbd5e1';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(-1, side * 15, 8.5, 6, side * 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Garis rim emas bahu
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(-1, side * 15, 5.5, side < 0 ? -Math.PI * 0.85 : Math.PI * 0.15, side < 0 ? -Math.PI * 0.15 : Math.PI * 0.85);
        ctx.stroke();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.8;
      }

      // Pedang panjang (tangan kanan)
      ctx.save();
      ctx.translate(4, 14);
      ctx.rotate(0.28 + wave * 0.04);
      ctx.fillStyle = '#78350f';
      ctx.fillRect(-6, -2.5, 7, 5);
      // Crossguard emas
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.fillRect(0, -6.5, 3.5, 13);
      ctx.strokeRect(0, -6.5, 3.5, 13);
      // Bilah pedang
      ctx.fillStyle = '#f1f5f9';
      ctx.beginPath();
      ctx.moveTo(3.5, -3.5);
      ctx.lineTo(22, -2);
      ctx.lineTo(27, 0);
      ctx.lineTo(22, 2);
      ctx.lineTo(3.5, 3.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Kilau tengah bilah
      ctx.strokeStyle = '#93c5fd';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(5, -1);
      ctx.lineTo(22, -0.5);
      ctx.stroke();
      ctx.restore();

      // Tower Shield besar (tangan kiri)
      ctx.save();
      ctx.translate(10, -10);
      ctx.rotate(-0.18);
      ctx.fillStyle = '#1e3a8a';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-4, -12);
      ctx.lineTo(7, -11);
      ctx.lineTo(10, 0);
      ctx.lineTo(6, 12);
      ctx.lineTo(-4, 11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Trim & emblem emas perisai
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(1, -9);
      ctx.lineTo(6, 0);
      ctx.lineTo(1, 9);
      ctx.stroke();
      ctx.fillStyle = teamColor;
      ctx.beginPath();
      ctx.arc(2.5, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Helm ksatria 2.5D + cel-shaded rim highlight
      ctx.fillStyle = '#e2e8f0';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(2, -1 + bob * 0.5, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Visor helm gelap
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.roundRect(7, -5.5 + bob * 0.5, 4.5, 9, 2);
      ctx.fill();

      // Jambul emas helm
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(-9, -1 + bob * 0.5);
      ctx.lineTo(6, -3.5 + bob * 0.5);
      ctx.lineTo(8, -1 + bob * 0.5);
      ctx.lineTo(6, 1.5 + bob * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Rim highlight kiri-atas
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(1, -2 + bob * 0.5, 7.2, Math.PI * 0.9, Math.PI * 1.65);
      ctx.stroke();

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
    radius: 22,
    speed: 135,
    attackPower: 110,
    attackRange: 88,
    attackSpeed: 0.9,
    accentColor: '#f97316',
    skills: [
      { id: 'i1', name: 'Hook Shot', type: 'projectile', cooldown: 6, range: 230, damage: 185, color: '#94a3b8', icon: '🪝' },
      { id: 'i2', name: 'Blade Whirl', type: 'aoe', cooldown: 7, range: 125, damage: 320, color: '#f97316', icon: '🌀' },
      { id: 'i3', name: 'Colossus', type: 'buff', cooldown: 18, range: 0, bonusHp: 650, damage: 220, color: '#fb923c', icon: '🛡️' }
    ],
    render(ctx, x, y, angle, teamColor, animFrame = 0) {
      const pulse = 0.75 + Math.sin(animFrame * 0.14) * 0.25;
      const sway = Math.sin(animFrame * 0.06) * 0.04;

      ctx.save();
      ctx.translate(x, y);
      drawGroundShadow(ctx, 25, 13.5, 5, 12);

      ctx.rotate(angle);
      drawTeamAccentBadge(ctx, teamColor, 23);

      // Extrusion bawah sasis baja berat
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        const r = i % 2 === 0 ? 21 : 19;
        const px = Math.cos(a) * r - 2;
        const py = Math.sin(a) * r + 2;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Sasis oktagonal berduri utama
      const steelGrad = ctx.createLinearGradient(-16, -18, 16, 18);
      steelGrad.addColorStop(0, '#94a3b8');
      steelGrad.addColorStop(0.5, '#475569');
      steelGrad.addColorStop(1, '#334155');
      ctx.fillStyle = steelGrad;
      ctx.beginPath();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const r = i % 2 === 0 ? 21.5 : 16;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Pelat bahu/ram depan berlapis paku keling
      ctx.fillStyle = '#64748b';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(2, side * 12);
        ctx.lineTo(15, side * 16);
        ctx.lineTo(18, side * 8);
        ctx.lineTo(8, side * 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Trim tim di tepi pelat ram
        ctx.strokeStyle = teamColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(15, side * 16);
        ctx.lineTo(18, side * 8);
        ctx.stroke();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
      }

      // Palu perang berat (tangan kanan)
      ctx.save();
      ctx.translate(4, 15);
      ctx.rotate(0.2 + sway);
      ctx.fillStyle = '#334155';
      ctx.fillRect(-4, -2.5, 22, 5);
      ctx.fillStyle = '#94a3b8';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(14, -9, 10, 18, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f97316';
      ctx.fillRect(17, -6, 4, 12);
      ctx.restore();

      // Kubah kokpit tengah
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inti tungku bara (furnace core)
      ctx.fillStyle = `rgba(249, 115, 22, ${pulse})`;
      ctx.beginPath();
      ctx.arc(2, 0, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(3, 0, 2.8, 0, Math.PI * 2);
      ctx.fill();

      // Cel-shaded rim highlight pada baja atas
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(-1, -1, 14.5, Math.PI * 0.95, Math.PI * 1.6);
      ctx.stroke();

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
    radius: 19,
    speed: 160,
    attackPower: 135,
    attackRange: 78,
    attackSpeed: 1.1,
    accentColor: '#dc2626',
    skills: [
      { id: 'd1', name: 'Blood Strike', type: 'slash', cooldown: 4, range: 95, damage: 280, color: '#ef4444', icon: '🪓' },
      { id: 'd2', name: 'Frenzy Rush', type: 'dash', cooldown: 7, range: 185, damage: 230, color: '#dc2626', icon: '🔥' },
      { id: 'd3', name: 'Executioner', type: 'aoe', cooldown: 14, range: 110, damage: 600, color: '#991b1b', icon: '💀' }
    ],
    render(ctx, x, y, angle, teamColor, animFrame = 0) {
      const wave = Math.sin(animFrame * 0.11);

      ctx.save();
      ctx.translate(x, y);
      drawGroundShadow(ctx, 21, 11.5, 4, 11);

      ctx.rotate(angle);
      drawTeamAccentBadge(ctx, teamColor, 20);

      // Syal/mantel perang terkoyak di belakang
      ctx.fillStyle = '#7f1d1d';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(-6, -11);
      ctx.lineTo(-26, -12 + wave * 3);
      ctx.lineTo(-19, -4 + wave * 2);
      ctx.lineTo(-28, 3 + wave * 3.5);
      ctx.lineTo(-20, 10 + wave * 2);
      ctx.lineTo(-6, 11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Kapak kembar melengkung (kiri & kanan)
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(2, side * 14);
        ctx.rotate(side * (0.35 + wave * 0.05));
        // Gagang
        ctx.fillStyle = '#451a03';
        ctx.fillRect(-10, -2, 22, 4);
        // Bilah kapak merah-baja
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(4, 0);
        ctx.lineTo(13, side * 9);
        ctx.quadraticCurveTo(19, side * 3, 14, side * -5);
        ctx.lineTo(7, side * -2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Mata pisau crimson menyala
        ctx.strokeStyle = '#f87171';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(13, side * 8.5);
        ctx.quadraticCurveTo(18.5, side * 2.5, 14, side * -4.5);
        ctx.stroke();
        ctx.restore();
      }

      // Extrusion bawah torso obsidian
      ctx.fillStyle = '#1f2937';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.ellipse(-2, 2, 15, 15.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Armor bahu bersudut tajam + badan
      const bodyGrad = ctx.createLinearGradient(-12, -14, 14, 14);
      bodyGrad.addColorStop(0, '#581c30');
      bodyGrad.addColorStop(0.55, '#3b1524');
      bodyGrad.addColorStop(1, '#1e1b24');
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.moveTo(12, -8);
      ctx.lineTo(14, 0);
      ctx.lineTo(12, 8);
      ctx.lineTo(-4, 15);
      ctx.lineTo(-14, 10);
      ctx.lineTo(-14, -10);
      ctx.lineTo(-4, -15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Emblem dada warna tim
      ctx.fillStyle = teamColor;
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.lineTo(1, -5);
      ctx.lineTo(-3, 0);
      ctx.lineTo(1, 5);
      ctx.closePath();
      ctx.fill();

      // Helm bertanduk warlord
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.arc(2, 0, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Tanduk kembar warna tulang/kuningan
      ctx.fillStyle = '#fde68a';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(0, side * 8);
        ctx.quadraticCurveTo(6, side * 16, 13, side * 15);
        ctx.quadraticCurveTo(7, side * 11, 5, side * 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Mata visor bara
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(7.5, -4, 3, 2.5);
      ctx.fillRect(7.5, 1.5, 3, 2.5);

      // Rim highlight kiri-atas
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.52)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(1, -1, 7, Math.PI * 0.9, Math.PI * 1.6);
      ctx.stroke();

      ctx.restore();
    }
  }
};
