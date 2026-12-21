import { FACTIONS, HERO_BY_ID } from './constants';
import type {
  FactionId,
  HeroDef,
  HeroId,
  SpecialUnitId,
  StarLevel,
  UnitTeam,
} from './types';

export interface HeroVectorState {
  team?: UnitTeam | 'neutral';
  star?: StarLevel;
  isHitFlash?: boolean;
  isBoss?: boolean;
  facing?: 'right' | 'left';
  time?: number;
  shadow?: boolean;
}

const INK = '#1b222c';

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function makeLinGrad(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  stops: Array<[number, string]>
): CanvasGradient {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (let i = 0; i < stops.length; i++) {
    g.addColorStop(stops[i][0], stops[i][1]);
  }
  return g;
}

function makeRadGrad(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r0: number,
  r1: number,
  stops: Array<[number, string]>
): CanvasGradient {
  const g = ctx.createRadialGradient(cx, cy, r0, cx, cy, r1);
  for (let i = 0; i < stops.length; i++) {
    g.addColorStop(stops[i][0], stops[i][1]);
  }
  return g;
}

function strokeFill(
  ctx: CanvasRenderingContext2D,
  fill: string | CanvasGradient,
  lineWidth = 3.2,
  stroke: string = INK
): void {
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = lineWidth;
  ctx.strokeStyle = stroke;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
}

function drawGroundShadow(
  ctx: CanvasRenderingContext2D,
  team: UnitTeam | 'neutral',
  rx = 38,
  ry = 10,
  cy = 113
): void {
  ctx.save();
  const shadowGrad = makeRadGrad(ctx, 64, cy, 4, rx, [
    [0, 'rgba(15, 22, 32, 0.36)'],
    [0.65, 'rgba(15, 22, 32, 0.16)'],
    [1, 'rgba(15, 22, 32, 0)'],
  ]);
  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  ctx.ellipse(64, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle thin translucent team tint ring (NOT a chunky chess pedestal)
  if (team !== 'neutral') {
    ctx.strokeStyle =
      team === 'player' ? 'rgba(20, 184, 166, 0.34)' : 'rgba(239, 68, 68, 0.36)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.ellipse(64, cy, rx * 0.82, ry * 0.78, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawRimArc(
  ctx: CanvasRenderingContext2D,
  drawPath: () => void,
  color = 'rgba(255, 252, 235, 0.58)',
  lineWidth = 2.2
): void {
  ctx.save();
  ctx.beginPath();
  drawPath();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.restore();
}

function drawEye(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  iris: string,
  pupil = INK,
  glint = '#fffef5',
  angle = 0
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  strokeFill(ctx, iris, 1.8, INK);
  ctx.beginPath();
  ctx.ellipse(rx * 0.14, 0, rx * 0.42, ry * 0.62, 0, 0, Math.PI * 2);
  ctx.fillStyle = pupil;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-rx * 0.25, -ry * 0.28, Math.max(0.9, rx * 0.28), 0, Math.PI * 2);
  ctx.fillStyle = glint;
  ctx.fill();
  ctx.restore();
}

function drawStarAura(ctx: CanvasRenderingContext2D, star: StarLevel): void {
  if (star < 2) return;
  ctx.save();
  const col =
    star === 3 ? 'rgba(251, 191, 36, 0.28)' : 'rgba(56, 189, 248, 0.18)';
  const g = makeRadGrad(ctx, 64, 62, 12, 56, [
    [0, col],
    [1, 'rgba(255,255,255,0)'],
  ]);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(64, 62, 56, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/* ========================================================================== */
/*  6 SHOWCASE SPECIES (ULTRA-SHARP 3/4 ACTION LINE-ART + CEL/GRADIENT)       */
/* ========================================================================== */

function drawGorilla(ctx: CanvasRenderingContext2D): void {
  // Far back arm (planted rear fist)
  ctx.beginPath();
  ctx.moveTo(82, 46);
  ctx.quadraticCurveTo(106, 54, 108, 86);
  ctx.quadraticCurveTo(109, 102, 98, 108);
  ctx.lineTo(82, 107);
  ctx.quadraticCurveTo(86, 86, 78, 66);
  ctx.closePath();
  strokeFill(ctx, makeLinGrad(ctx, 80, 46, 108, 108, [[0, '#475569'], [1, '#1e293b']]), 3.3);

  // Rear bent leg
  ctx.beginPath();
  ctx.moveTo(30, 82);
  ctx.quadraticCurveTo(20, 92, 24, 108);
  ctx.lineTo(42, 109);
  ctx.lineTo(48, 86);
  ctx.closePath();
  strokeFill(ctx, '#263142', 3.2);

  // Muscular hunched torso & broad silverback shoulders
  ctx.beginPath();
  ctx.moveTo(22, 68);
  ctx.bezierCurveTo(18, 42, 34, 24, 62, 26);
  ctx.bezierCurveTo(86, 28, 98, 42, 92, 64);
  ctx.bezierCurveTo(88, 82, 74, 96, 52, 96);
  ctx.bezierCurveTo(34, 96, 24, 86, 22, 68);
  ctx.closePath();
  strokeFill(
    ctx,
    makeLinGrad(ctx, 26, 26, 90, 94, [
      [0, '#64748b'],
      [0.32, '#3b4a5f'],
      [1, '#1e293b'],
    ]),
    3.5
  );

  // Silverback dorsal highlight mantle
  ctx.beginPath();
  ctx.moveTo(24, 60);
  ctx.bezierCurveTo(26, 36, 46, 27, 68, 30);
  ctx.bezierCurveTo(56, 40, 42, 54, 34, 72);
  ctx.closePath();
  ctx.fillStyle = 'rgba(203, 213, 225, 0.34)';
  ctx.fill();

  // Pectoral / belly plate
  ctx.beginPath();
  ctx.moveTo(52, 56);
  ctx.quadraticCurveTo(70, 52, 84, 58);
  ctx.quadraticCurveTo(86, 76, 76, 90);
  ctx.quadraticCurveTo(60, 92, 50, 82);
  ctx.closePath();
  strokeFill(
    ctx,
    makeLinGrad(ctx, 50, 54, 84, 90, [
      [0, '#94a3b8'],
      [1, '#475569'],
    ]),
    2.4
  );

  // Emerald leaf/rune chest harness strap
  ctx.beginPath();
  ctx.moveTo(36, 40);
  ctx.lineTo(84, 68);
  ctx.lineTo(79, 77);
  ctx.lineTo(31, 49);
  ctx.closePath();
  strokeFill(
    ctx,
    makeLinGrad(ctx, 32, 40, 84, 77, [
      [0, '#22c55e'],
      [1, '#15803d'],
    ]),
    2.6
  );

  // Front bent leg
  ctx.beginPath();
  ctx.moveTo(50, 84);
  ctx.quadraticCurveTo(46, 98, 52, 111);
  ctx.lineTo(72, 111);
  ctx.quadraticCurveTo(70, 96, 66, 84);
  ctx.closePath();
  strokeFill(ctx, makeLinGrad(ctx, 48, 84, 72, 111, [[0, '#334155'], [1, '#17202e']]), 3.2);

  // Massive foreground arm & planted knuckle fist
  ctx.beginPath();
  ctx.moveTo(34, 46);
  ctx.bezierCurveTo(10, 54, 8, 78, 16, 102);
  ctx.quadraticCurveTo(20, 114, 38, 112);
  ctx.quadraticCurveTo(49, 108, 46, 94);
  ctx.bezierCurveTo(42, 82, 39, 72, 48, 60);
  ctx.closePath();
  strokeFill(
    ctx,
    makeLinGrad(ctx, 12, 46, 48, 112, [
      [0, '#64748b'],
      [0.45, '#334155'],
      [1, '#182230'],
    ]),
    3.5
  );

  // Emerald carved bracer on foreground arm
  ctx.beginPath();
  ctx.moveTo(15, 86);
  ctx.quadraticCurveTo(29, 82, 44, 87);
  ctx.lineTo(43, 97);
  ctx.quadraticCurveTo(29, 93, 17, 97);
  ctx.closePath();
  strokeFill(ctx, makeLinGrad(ctx, 15, 84, 44, 98, [[0, '#4ade80'], [1, '#15803d']]), 2.5);
  // Knuckle ridges
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(22, 106);
  ctx.lineTo(22, 112);
  ctx.moveTo(30, 106);
  ctx.lineTo(30, 112);
  ctx.moveTo(38, 105);
  ctx.lineTo(38, 111);
  ctx.stroke();

  // Heavy fierce gorilla head (3/4 turned toward right)
  ctx.beginPath();
  ctx.moveTo(47, 36);
  ctx.bezierCurveTo(45, 22, 57, 13, 72, 17);
  ctx.bezierCurveTo(86, 20, 91, 32, 89, 44);
  ctx.quadraticCurveTo(86, 56, 70, 56);
  ctx.quadraticCurveTo(54, 55, 47, 36);
  ctx.closePath();
  strokeFill(
    ctx,
    makeLinGrad(ctx, 48, 16, 88, 56, [
      [0, '#475569'],
      [0.5, '#273446'],
      [1, '#141c27'],
    ]),
    3.4
  );

  // Small rounded ear
  ctx.beginPath();
  ctx.ellipse(50, 31, 5.2, 6.2, -0.2, 0, Math.PI * 2);
  strokeFill(ctx, '#475569', 2.4);

  // Armored brow crest & muzzle
  ctx.beginPath();
  ctx.moveTo(61, 34);
  ctx.quadraticCurveTo(76, 30, 88, 37);
  ctx.quadraticCurveTo(91, 47, 81, 53);
  ctx.quadraticCurveTo(68, 54, 60, 46);
  ctx.closePath();
  strokeFill(ctx, makeLinGrad(ctx, 60, 32, 88, 53, [[0, '#cbd5e1'], [1, '#64748b']]), 2.4);

  // Snarling jaw & fangs
  ctx.beginPath();
  ctx.moveTo(66, 44);
  ctx.quadraticCurveTo(76, 42, 86, 44);
  ctx.quadraticCurveTo(82, 49, 70, 48);
  ctx.closePath();
  strokeFill(ctx, '#0f172a', 1.7);
  ctx.fillStyle = '#fffbeb';
  ctx.beginPath();
  ctx.moveTo(71, 44);
  ctx.lineTo(73, 47.5);
  ctx.lineTo(75, 44);
  ctx.moveTo(79, 44);
  ctx.lineTo(81, 47.5);
  ctx.lineTo(83, 44);
  ctx.fill();

  // Sharp glowing amber eyes under scowl
  drawEye(ctx, 67, 31, 3.6, 2.7, '#fde047', '#0f172a', '#ffffff', -0.15);
  drawEye(ctx, 81, 31, 3.1, 2.5, '#fde047', '#0f172a', '#ffffff', 0.12);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.moveTo(60, 26.5);
  ctx.quadraticCurveTo(72, 29, 86, 26);
  ctx.stroke();

  // Crisp upper rim highlights
  drawRimArc(ctx, () => {
    ctx.moveTo(31, 40);
    ctx.quadraticCurveTo(45, 28, 63, 27);
    ctx.moveTo(57, 20);
    ctx.quadraticCurveTo(68, 15, 79, 20);
    ctx.moveTo(18, 64);
    ctx.quadraticCurveTo(22, 51, 34, 48);
  }, 'rgba(226, 232, 240, 0.72)', 2.4);
}

function drawOwl(ctx: CanvasRenderingContext2D): void {
  // Back sweeping feathered wing (spread high)
  ctx.beginPath();
  ctx.moveTo(54, 52);
  ctx.bezierCurveTo(28, 30, 14, 34, 9, 54);
  ctx.lineTo(22, 56);
  ctx.lineTo(13, 68);
  ctx.lineTo(29, 66);
  ctx.lineTo(22, 79);
  ctx.quadraticCurveTo(42, 76, 56, 68);
  ctx.closePath();
  strokeFill(
    ctx,
    makeLinGrad(ctx, 10, 34, 54, 78, [
      [0, '#5eead4'],
      [0.45, '#0d9488'],
      [1, '#115e59'],
    ]),
    3.2
  );
  // Wing feather cel striations
  ctx.strokeStyle = 'rgba(204, 251, 241, 0.45)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(16, 50);
  ctx.quadraticCurveTo(32, 50, 48, 56);
  ctx.moveTo(20, 62);
  ctx.quadraticCurveTo(34, 62, 50, 63);
  ctx.stroke();

  // Layered tail feathers
  ctx.beginPath();
  ctx.moveTo(46, 86);
  ctx.lineTo(36, 108);
  ctx.lineTo(48, 104);
  ctx.lineTo(54, 111);
  ctx.lineTo(62, 102);
  ctx.lineTo(64, 86);
  ctx.closePath();
  strokeFill(ctx, '#0f766e', 3.0);

  // Foreground right swept wing
  ctx.beginPath();
  ctx.moveTo(72, 48);
  ctx.bezierCurveTo(96, 30, 110, 34, 114, 54);
  ctx.lineTo(100, 56);
  ctx.lineTo(108, 67);
  ctx.lineTo(91, 66);
  ctx.lineTo(98, 77);
  ctx.quadraticCurveTo(80, 75, 70, 68);
  ctx.closePath();
  strokeFill(
    ctx,
    makeLinGrad(ctx, 112, 34, 72, 76, [
      [0, '#2dd4bf'],
      [0.5, '#0f766e'],
      [1, '#134e4a'],
    ]),
    3.1
  );

  // Talons
  ctx.strokeStyle = INK;
  ctx.fillStyle = '#f59e0b';
  ctx.lineWidth = 2.6;
  for (const fx of [53, 68]) {
    ctx.beginPath();
    ctx.moveTo(fx - 5, 101);
    ctx.lineTo(fx, 109);
    ctx.lineTo(fx + 5, 101);
    ctx.closePath();
    strokeFill(ctx, '#fbbf24', 2.2);
  }

  // Flowing arcane robe / plump owl torso
  ctx.beginPath();
  ctx.moveTo(42, 64);
  ctx.bezierCurveTo(38, 46, 48, 36, 62, 36);
  ctx.bezierCurveTo(78, 36, 86, 48, 84, 70);
  ctx.bezierCurveTo(83, 90, 76, 103, 60, 104);
  ctx.bezierCurveTo(46, 103, 40, 88, 42, 64);
  ctx.closePath();
  strokeFill(
    ctx,
    makeLinGrad(ctx, 42, 36, 84, 104, [
      [0, '#2dd4bf'],
      [0.5, '#0f766e'],
      [1, '#134e4a'],
    ]),
    3.4
  );

  // Cream scalloped chest plumage
  ctx.beginPath();
  ctx.moveTo(48, 56);
  ctx.quadraticCurveTo(63, 50, 77, 58);
  ctx.quadraticCurveTo(79, 82, 64, 96);
  ctx.quadraticCurveTo(49, 86, 48, 56);
  ctx.closePath();
  strokeFill(
    ctx,
    makeLinGrad(ctx, 50, 54, 76, 94, [
      [0, '#ecfeff'],
      [1, '#99f6e4'],
    ]),
    2.2
  );
  // Feather chevron marks on chest
  ctx.strokeStyle = '#0f766e';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(54, 65);
  ctx.lineTo(59, 69);
  ctx.lineTo(64, 65);
  ctx.moveTo(64, 65);
  ctx.lineTo(69, 69);
  ctx.lineTo(73, 65);
  ctx.moveTo(56, 76);
  ctx.lineTo(62, 80);
  ctx.lineTo(68, 76);
  ctx.stroke();

  // Head + prominent horned ear-tufts
  ctx.beginPath();
  ctx.moveTo(42, 36);
  ctx.lineTo(34, 17);
  ctx.lineTo(52, 24);
  ctx.quadraticCurveTo(62, 18, 72, 24);
  ctx.lineTo(88, 16);
  ctx.lineTo(81, 36);
  ctx.quadraticCurveTo(84, 54, 62, 54);
  ctx.quadraticCurveTo(41, 54, 42, 36);
  ctx.closePath();
  strokeFill(
    ctx,
    makeLinGrad(ctx, 36, 16, 86, 54, [
      [0, '#5eead4'],
      [0.45, '#0d9488'],
      [1, '#0f766e'],
    ]),
    3.4
  );

  // Facial feather disc
  ctx.beginPath();
  ctx.ellipse(54, 38, 11.5, 11, -0.1, 0, Math.PI * 2);
  ctx.ellipse(72, 38, 10.5, 10.5, 0.1, 0, Math.PI * 2);
  ctx.fillStyle = '#ccfbf1';
  ctx.fill();
  ctx.strokeStyle = '#0f766e';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Wise luminous amber eyes
  drawEye(ctx, 55, 37, 5.4, 5.2, '#fde047', '#0f172a', '#ffffff');
  drawEye(ctx, 72, 37, 4.9, 4.8, '#fde047', '#0f172a', '#ffffff');

  // Sharp hooked golden beak
  ctx.beginPath();
  ctx.moveTo(61, 40);
  ctx.lineTo(68, 43);
  ctx.lineTo(63, 52);
  ctx.lineTo(59, 44);
  ctx.closePath();
  strokeFill(ctx, makeLinGrad(ctx, 60, 40, 68, 52, [[0, '#fde047'], [1, '#d97706']]), 2.2);

  // Carved crystal arcane staff held on right
  ctx.beginPath();
  ctx.moveTo(96, 110);
  ctx.quadraticCurveTo(100, 68, 104, 30);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 7.4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 4.0;
  ctx.stroke();

  // Glowing diamond crystal head on staff
  const cg = makeRadGrad(ctx, 105, 22, 2, 18, [
    [0, 'rgba(103, 232, 249, 0.85)'],
    [1, 'rgba(103, 232, 249, 0)'],
  ]);
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.arc(105, 22, 18, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(105, 8);
  ctx.lineTo(114, 22);
  ctx.lineTo(105, 36);
  ctx.lineTo(96, 22);
  ctx.closePath();
  strokeFill(
    ctx,
    makeLinGrad(ctx, 96, 8, 114, 36, [
      [0, '#e0f2fe'],
      [0.45, '#38bdf8'],
      [1, '#0284c7'],
    ]),
    2.6
  );
  // Crystal inner facet highlight
  ctx.beginPath();
  ctx.moveTo(105, 11);
  ctx.lineTo(109, 22);
  ctx.lineTo(105, 31);
  ctx.lineTo(101, 22);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fill();

  drawRimArc(ctx, () => {
    ctx.moveTo(14, 46);
    ctx.quadraticCurveTo(28, 36, 46, 46);
    ctx.moveTo(49, 22);
    ctx.quadraticCurveTo(62, 17, 74, 22);
  }, 'rgba(236, 254, 255, 0.78)', 2.2);
}

function drawLynx(ctx: CanvasRenderingContext2D): void {
  // Trailing dark assassin scarf
  ctx.beginPath();
  ctx.moveTo(52, 48);
  ctx.quadraticCurveTo(28, 42, 12, 54);
  ctx.lineTo(19, 60);
  ctx.quadraticCurveTo(32, 51, 50, 56);
  ctx.closePath();
  strokeFill(ctx, makeLinGrad(ctx, 12, 46, 52, 58, [[0, '#7f1d1d'], [1, '#dc2626']]), 2.8);

  // Curved bobtail
  ctx.beginPath();
  ctx.moveTo(27, 68);
  ctx.quadraticCurveTo(15, 62, 16, 50);
  ctx.quadraticCurveTo(23, 52, 31, 62);
  ctx.closePath();
  strokeFill(ctx, '#b45309', 2.9);

  // Dynamic leaping hind leg
  ctx.beginPath();
  ctx.moveTo(30, 74);
  ctx.quadraticCurveTo(16, 86, 18, 108);
  ctx.lineTo(31, 108);
  ctx.quadraticCurveTo(34, 92, 46, 84);
  ctx.closePath();
  strokeFill(ctx, makeLinGrad(ctx, 18, 74, 46, 108, [[0, '#b45309'], [1, '#78350f']]), 3.2);

  // Sleek crouched 3/4 leaping torso
  ctx.beginPath();
  ctx.moveTo(28, 66);
  ctx.bezierCurveTo(38, 48, 60, 42, 78, 48);
  ctx.bezierCurveTo(88, 52, 92, 62, 82, 72);
  ctx.bezierCurveTo(68, 84, 44, 86, 28, 78);
  ctx.closePath();
  strokeFill(
    ctx,
    makeLinGrad(ctx, 28, 46, 88, 84, [
      [0, '#fbbf24'],
      [0.45, '#d97706'],
      [1, '#92400e'],
    ]),
    3.4
  );

  // Dark stealth harness sash
  ctx.beginPath();
  ctx.moveTo(46, 48);
  ctx.lineTo(66, 78);
  ctx.lineTo(57, 81);
  ctx.lineTo(38, 51);
  ctx.closePath();
  strokeFill(ctx, '#334155', 2.4);

  // Back slashing paw holding rear dagger
  ctx.beginPath();
  ctx.moveTo(74, 62);
  ctx.quadraticCurveTo(96, 68, 102, 84);
  ctx.lineTo(90, 90);
  ctx.quadraticCurveTo(82, 76, 68, 70);
  ctx.closePath();
  strokeFill(ctx, '#b45309', 3.0);

  // Rear curved steel dagger
  ctx.beginPath();
  ctx.moveTo(96, 80);
  ctx.quadraticCurveTo(116, 74, 120, 62);
  ctx.quadraticCurveTo(110, 82, 96, 88);
  ctx.closePath();
  strokeFill(ctx, makeLinGrad(ctx, 96, 62, 120, 88, [[0, '#f8fafc'], [1, '#64748b']]), 2.5);

  // Front leaping paw
  ctx.beginPath();
  ctx.moveTo(58, 66);
  ctx.quadraticCurveTo(78, 84, 80, 106);
  ctx.lineTo(66, 108);
  ctx.quadraticCurveTo(60, 88, 48, 76);
  ctx.closePath();
  strokeFill(ctx, makeLinGrad(ctx, 48, 66, 80, 108, [[0, '#f59e0b'], [1, '#b45309']]), 3.2);

  // Foreground dagger & bright golden claw swipe arc
  ctx.beginPath();
  ctx.moveTo(76, 92);
  ctx.lineTo(106, 98);
  ctx.lineTo(94, 105);
  ctx.lineTo(72, 99);
  ctx.closePath();
  strokeFill(ctx, makeLinGrad(ctx, 72, 92, 106, 105, [[0, '#fef08a'], [1, '#d97706']]), 2.4);

  // Swift claw slash arc
  ctx.save();
  ctx.strokeStyle = 'rgba(254, 240, 138, 0.78)';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(90, 74, 26, -0.9, 0.65);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(94, 72, 22, -0.7, 0.5);
  ctx.stroke();
  ctx.restore();

  // Lynx head with dramatic tufted ears & cheek ruffs
  ctx.beginPath();
  ctx.moveTo(52, 34);
  ctx.lineTo(44, 10); // tall ear tuft
  ctx.lineTo(63, 22);
  ctx.quadraticCurveTo(72, 19, 80, 23);
  ctx.lineTo(92, 9); // far ear tuft
  ctx.lineTo(88, 32);
  ctx.lineTo(98, 42); // snout
  ctx.lineTo(86, 51);
  ctx.lineTo(72, 54);
  ctx.lineTo(54, 48); // cheek ruff spike
  ctx.closePath();
  strokeFill(
    ctx,
    makeLinGrad(ctx, 48, 10, 96, 54, [
      [0, '#fcd34d'],
      [0.5, '#d97706'],
      [1, '#92400e'],
    ]),
    3.4
  );

  // Black lynx ear tips
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.moveTo(47, 20);
  ctx.lineTo(44, 10);
  ctx.lineTo(52, 15);
  ctx.closePath();
  ctx.moveTo(86, 17);
  ctx.lineTo(92, 9);
  ctx.lineTo(91, 20);
  ctx.closePath();
  ctx.fill();

  // Dark stealth bandana mask across eyes
  ctx.beginPath();
  ctx.moveTo(55, 31);
  ctx.quadraticCurveTo(76, 28, 92, 33);
  ctx.lineTo(90, 41);
  ctx.quadraticCurveTo(72, 38, 54, 40);
  ctx.closePath();
  strokeFill(ctx, '#0f172a', 1.8);

  // Fierce sharp crimson/gold predator eyes
  drawEye(ctx, 68, 35, 3.8, 2.5, '#f87171', '#0f172a', '#fffbeb', 0.14);
  drawEye(ctx, 84, 35, 3.4, 2.4, '#f87171', '#0f172a', '#fffbeb', -0.1);

  // Pale muzzle tuft & dark nose
  ctx.beginPath();
  ctx.moveTo(84, 41);
  ctx.lineTo(97, 43);
  ctx.lineTo(87, 49);
  ctx.closePath();
  ctx.fillStyle = '#fef3c7';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(94, 41.5);
  ctx.lineTo(98, 43);
  ctx.lineTo(93, 45);
  ctx.closePath();
  ctx.fillStyle = INK;
  ctx.fill();

  drawRimArc(ctx, () => {
    ctx.moveTo(35, 58);
    ctx.quadraticCurveTo(56, 44, 78, 48);
    ctx.moveTo(64, 22);
    ctx.quadraticCurveTo(74, 19, 82, 23);
  }, 'rgba(254, 243, 199, 0.78)', 2.2);
}

function drawArmadillo(ctx: CanvasRenderingContext2D): void {
  // Glowing cyan crystal ridge spikes protruding from carapace
  const spikes: Array<[number, number, number, number, number, number]> = [
    [34, 46, 26, 26, 44, 38],
    [48, 36, 46, 14, 61, 32],
    [66, 33, 72, 14, 79, 36],
  ];
  for (const [x1, y1, tx, ty, x2, y2] of spikes) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(tx, ty);
    ctx.lineTo(x2, y2);
    ctx.closePath();
    strokeFill(
      ctx,
      makeLinGrad(ctx, tx, ty, x2, y1, [
        [0, '#e0f2fe'],
        [0.45, '#38bdf8'],
        [1, '#0369a1'],
      ]),
      2.6
    );
  }

  // Segmented armored tail
  ctx.beginPath();
  ctx.moveTo(28, 78);
  ctx.quadraticCurveTo(10, 86, 10, 104);
  ctx.lineTo(28, 92);
  ctx.closePath();
  strokeFill(ctx, '#475569', 3.0);

  // Rear stout clawed leg
  ctx.beginPath();
  ctx.moveTo(28, 84);
  ctx.lineTo(24, 108);
  ctx.lineTo(42, 108);
  ctx.lineTo(42, 86);
  ctx.closePath();
  strokeFill(ctx, '#334155', 3.1);

  // Heavy domed segmented carapace shell
  ctx.beginPath();
  ctx.moveTo(18, 84);
  ctx.bezierCurveTo(16, 46, 38, 28, 66, 30);
  ctx.bezierCurveTo(92, 32, 104, 52, 98, 84);
  ctx.quadraticCurveTo(58, 96, 18, 84);
  ctx.closePath();
  strokeFill(
    ctx,
    makeLinGrad(ctx, 20, 30, 96, 90, [
      [0, '#cbd5e1'],
      [0.45, '#64748b'],
      [1, '#334155'],
    ]),
    3.6
  );

  // Overlapping armored plate bands & rivets
  const bandXs = [36, 52, 68, 82];
  for (let i = 0; i < bandXs.length; i++) {
    const bx = bandXs[i];
    ctx.beginPath();
    ctx.moveTo(bx, 34 + Math.abs(i - 1.5) * 4);
    ctx.quadraticCurveTo(bx - 6, 62, bx + 4, 88);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.9;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(bx + 3, 35 + Math.abs(i - 1.5) * 4);
    ctx.quadraticCurveTo(bx - 3, 62, bx + 7, 86);
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  // Front armored shoulder & heavy claws
  ctx.beginPath();
  ctx.moveTo(64, 82);
  ctx.lineTo(62, 109);
  ctx.lineTo(84, 109);
  ctx.lineTo(82, 82);
  ctx.closePath();
  strokeFill(ctx, makeLinGrad(ctx, 62, 82, 84, 109, [[0, '#64748b'], [1, '#1e293b']]), 3.2);
  // Claws
  ctx.fillStyle = '#f1f5f9';
  for (const cx of [66, 73, 80]) {
    ctx.beginPath();
    ctx.moveTo(cx - 2.5, 107);
    ctx.lineTo(cx + 1.5, 113);
    ctx.lineTo(cx + 4, 106);
    ctx.closePath();
    strokeFill(ctx, '#f1f5f9', 1.6);
  }

  // Armored conical snout head sticking forward in 3/4 view
  ctx.beginPath();
  ctx.moveTo(74, 62);
  ctx.quadraticCurveTo(96, 54, 116, 68);
  ctx.quadraticCurveTo(116, 78, 94, 82);
  ctx.quadraticCurveTo(78, 82, 74, 72);
  ctx.closePath();
  strokeFill(
    ctx,
    makeLinGrad(ctx, 74, 58, 116, 82, [
      [0, '#e2e8f0'],
      [0.5, '#94a3b8'],
      [1, '#475569'],
    ]),
    3.2
  );

  // Armored ear pointing up
  ctx.beginPath();
  ctx.moveTo(81, 60);
  ctx.lineTo(83, 46);
  ctx.lineTo(92, 57);
  ctx.closePath();
  strokeFill(ctx, '#64748b', 2.6);

  // Glowing cyan crystal crest gem on brow
  ctx.beginPath();
  ctx.moveTo(91, 62);
  ctx.lineTo(96, 57);
  ctx.lineTo(99, 64);
  ctx.lineTo(94, 67);
  ctx.closePath();
  strokeFill(ctx, '#38bdf8', 1.8);

  drawEye(ctx, 97, 68, 3.2, 2.5, '#7dd3fc', '#0f172a', '#ffffff');

  drawRimArc(ctx, () => {
    ctx.moveTo(26, 64);
    ctx.bezierCurveTo(32, 38, 52, 31, 74, 34);
    ctx.moveTo(86, 60);
    ctx.quadraticCurveTo(100, 58, 111, 66);
  }, 'rgba(241, 245, 249, 0.78)', 2.4);
}

function drawSalamander(ctx: CanvasRenderingContext2D): void {
  // Long curving S-tail tipped with vibrant cel-shaded flame
  ctx.beginPath();
  ctx.moveTo(42, 82);
  ctx.bezierCurveTo(16, 94, 6, 70, 20, 48);
  ctx.bezierCurveTo(26, 58, 22, 72, 42, 74);
  ctx.closePath();
  strokeFill(
    ctx,
    makeLinGrad(ctx, 10, 48, 42, 92, [
      [0, '#f97316'],
      [0.5, '#dc2626'],
      [1, '#7f1d1d'],
    ]),
    3.2
  );

  // Layered tail flame burst
  ctx.beginPath();
  ctx.moveTo(19, 54);
  ctx.bezierCurveTo(2, 44, 6, 24, 18, 18);
  ctx.quadraticCurveTo(15, 32, 24, 30);
  ctx.quadraticCurveTo(32, 44, 19, 54);
  ctx.closePath();
  strokeFill(
    ctx,
    makeLinGrad(ctx, 6, 18, 26, 54, [
      [0, '#fef08a'],
      [0.5, '#f97316'],
      [1, '#dc2626'],
    ]),
    2.4
  );
  ctx.beginPath();
  ctx.ellipse(16, 38, 4.5, 8, -0.25, 0, Math.PI * 2);
  ctx.fillStyle = '#fef9c3';
  ctx.fill();

  // Rear leg
  ctx.beginPath();
  ctx.moveTo(40, 84);
  ctx.lineTo(36, 108);
  ctx.lineTo(52, 108);
  ctx.lineTo(54, 86);
  ctx.closePath();
  strokeFill(ctx, '#991b1b', 3.0);

  // Sleek curving reptilian torso in 3/4 stance
  ctx.beginPath();
  ctx.moveTo(36, 76);
  ctx.bezierCurveTo(34, 48, 48, 34, 68, 36);
  ctx.bezierCurveTo(84, 38, 90, 56, 84, 78);
  ctx.quadraticCurveTo(68, 94, 48, 92);
  ctx.closePath();
  strokeFill(
    ctx,
    makeLinGrad(ctx, 36, 36, 88, 92, [
      [0, '#fb923c'],
      [0.45, '#dc2626'],
      [1, '#7f1d1d'],
    ]),
    3.4
  );

  // Dorsal fiery fin ridge
  ctx.beginPath();
  ctx.moveTo(40, 58);
  ctx.lineTo(34, 46);
  ctx.lineTo(44, 48);
  ctx.lineTo(44, 34);
  ctx.lineTo(54, 40);
  ctx.lineTo(59, 26);
  ctx.lineTo(66, 36);
  ctx.closePath();
  strokeFill(ctx, makeLinGrad(ctx, 36, 26, 66, 58, [[0, '#fde047'], [1, '#f97316']]), 2.2);

  // Cream/gold belly scales
  ctx.beginPath();
  ctx.moveTo(54, 54);
  ctx.quadraticCurveTo(72, 52, 82, 62);
  ctx.quadraticCurveTo(80, 82, 64, 90);
  ctx.quadraticCurveTo(50, 80, 54, 54);
  ctx.closePath();
  strokeFill(ctx, makeLinGrad(ctx, 54, 54, 82, 90, [[0, '#fef3c7'], [1, '#f59e0b']]), 2.1);

  // Foreground leg
  ctx.beginPath();
  ctx.moveTo(58, 86);
  ctx.lineTo(60, 110);
  ctx.lineTo(78, 110);
  ctx.lineTo(74, 84);
  ctx.closePath();
  strokeFill(ctx, '#b91c1c', 3.1);

  // Forearm & glowing ember curved blade
  ctx.beginPath();
  ctx.moveTo(74, 54);
  ctx.quadraticCurveTo(92, 60, 96, 72);
  ctx.lineTo(84, 78);
  ctx.quadraticCurveTo(76, 68, 66, 64);
  ctx.closePath();
  strokeFill(ctx, '#dc2626', 2.9);

  ctx.beginPath();
  ctx.moveTo(90, 74);
  ctx.quadraticCurveTo(116, 48, 116, 24);
  ctx.quadraticCurveTo(100, 48, 84, 68);
  ctx.closePath();
  strokeFill(
    ctx,
    makeLinGrad(ctx, 84, 74, 116, 24, [
      [0, '#ef4444'],
      [0.5, '#f97316'],
      [1, '#fef08a'],
    ]),
    2.6
  );

  // Sharp reptilian head with flame brow horns
  ctx.beginPath();
  ctx.moveTo(52, 34);
  ctx.lineTo(44, 18); // swept horn
  ctx.lineTo(62, 23);
  ctx.quadraticCurveTo(78, 18, 92, 26);
  ctx.lineTo(102, 34); // pointed snout
  ctx.lineTo(90, 44);
  ctx.quadraticCurveTo(72, 48, 56, 42);
  ctx.closePath();
  strokeFill(
    ctx,
    makeLinGrad(ctx, 48, 18, 102, 46, [
      [0, '#f97316'],
      [0.5, '#ef4444'],
      [1, '#991b1b'],
    ]),
    3.3
  );

  drawEye(ctx, 78, 30, 4.0, 2.8, '#fef08a', '#0f172a', '#ffffff', -0.1);
  // Fiery smile & tiny fang
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(78, 39);
  ctx.quadraticCurveTo(88, 38, 97, 35);
  ctx.stroke();

  drawRimArc(ctx, () => {
    ctx.moveTo(56, 25);
    ctx.quadraticCurveTo(76, 19, 92, 27);
    ctx.moveTo(14, 70);
    ctx.quadraticCurveTo(18, 56, 22, 48);
  }, 'rgba(254, 240, 138, 0.8)', 2.2);
}

function drawToad(ctx: CanvasRenderingContext2D): void {
  // Stout wooden club (pentungan) studded with arcane violet runes raised behind shoulder
  ctx.beginPath();
  ctx.moveTo(86, 68);
  ctx.lineTo(106, 24);
  ctx.quadraticCurveTo(116, 16, 118, 28);
  ctx.lineTo(98, 72);
  ctx.closePath();
  strokeFill(
    ctx,
    makeLinGrad(ctx, 86, 72, 116, 18, [
      [0, '#78350f'],
      [0.5, '#92400e'],
      [1, '#451a03'],
    ]),
    3.2
  );
  // Glowing violet rune gems embedded on club
  ctx.fillStyle = '#c084fc';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  for (const [rx, ry] of [[106, 30], [111, 36], [103, 44]]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Squatting strong rear frog leg
  ctx.beginPath();
  ctx.moveTo(30, 76);
  ctx.bezierCurveTo(12, 74, 8, 96, 18, 108);
  ctx.lineTo(42, 109);
  ctx.quadraticCurveTo(42, 92, 40, 78);
  ctx.closePath();
  strokeFill(ctx, makeLinGrad(ctx, 12, 76, 42, 109, [[0, '#7e22ce'], [1, '#4c1d95']]), 3.3);

  // Squatting foreground frog leg
  ctx.beginPath();
  ctx.moveTo(64, 78);
  ctx.bezierCurveTo(92, 78, 98, 96, 86, 109);
  ctx.lineTo(64, 109);
  ctx.quadraticCurveTo(64, 92, 64, 78);
  ctx.closePath();
  strokeFill(ctx, makeLinGrad(ctx, 64, 78, 96, 109, [[0, '#9333ea'], [1, '#581c87']]), 3.3);

  // Wide crouching toad torso
  ctx.beginPath();
  ctx.moveTo(24, 62);
  ctx.bezierCurveTo(22, 36, 40, 26, 64, 28);
  ctx.bezierCurveTo(88, 28, 98, 46, 94, 74);
  ctx.quadraticCurveTo(62, 96, 28, 82);
  ctx.closePath();
  strokeFill(
    ctx,
    makeLinGrad(ctx, 26, 28, 94, 92, [
      [0, '#a855f7'],
      [0.5, '#7e22ce'],
      [1, '#4c1d95'],
    ]),
    3.5
  );

  // Puffed pale throat vocal sac
  ctx.beginPath();
  ctx.ellipse(65, 62, 23, 18, 0.08, 0, Math.PI * 2);
  strokeFill(
    ctx,
    makeRadGrad(ctx, 62, 56, 4, 24, [
      [0, '#faf5ff'],
      [0.7, '#e9d5ff'],
      [1, '#c084fc'],
    ]),
    2.4
  );

  // Layered woven leaf skirt around waist
  const leaves: Array<[number, number, number, number, number]> = [
    [28, 76, 22, 96, 38],
    [40, 79, 40, 102, 56],
    [54, 80, 60, 102, 74],
    [70, 78, 82, 98, 92],
  ];
  for (let i = 0; i < leaves.length; i++) {
    const [lx, ly, tx, ty, rx] = leaves[i];
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.quadraticCurveTo((lx + tx) * 0.5 - 4, ty - 4, tx, ty);
    ctx.quadraticCurveTo((rx + tx) * 0.5 + 3, ty - 4, rx, ly);
    ctx.closePath();
    strokeFill(
      ctx,
      makeLinGrad(ctx, lx, ly, tx, ty, [
        [0, i % 2 === 0 ? '#4ade80' : '#22c55e'],
        [1, '#14532d'],
      ]),
      2.4
    );
  }
  // Vine belt cord
  ctx.beginPath();
  ctx.moveTo(27, 75);
  ctx.quadraticCurveTo(60, 84, 92, 75);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6.2;
  ctx.stroke();
  ctx.strokeStyle = '#84cc16';
  ctx.lineWidth = 2.8;
  ctx.stroke();

  // Gripping forearm holding the club
  ctx.beginPath();
  ctx.moveTo(76, 54);
  ctx.quadraticCurveTo(96, 56, 98, 70);
  ctx.lineTo(84, 72);
  ctx.quadraticCurveTo(78, 64, 72, 62);
  ctx.closePath();
  strokeFill(ctx, '#9333ea', 3.0);

  // Bulging hooded golden eyes perched atop broad toad head
  for (const [ex, ey, er] of [[46, 26, 11.5], [76, 26, 11]] as const) {
    ctx.beginPath();
    ctx.arc(ex, ey, er, 0, Math.PI * 2);
    strokeFill(ctx, makeLinGrad(ctx, ex - er, ey - er, ex + er, ey + er, [[0, '#c084fc'], [1, '#6b21a8']]), 3.1);
    drawEye(ctx, ex + 2, ey + 1, 5.2, 4.6, '#fde047', '#0f172a', '#ffffff');
  }

  // Broad grin line
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(40, 48);
  ctx.quadraticCurveTo(65, 58, 90, 47);
  ctx.stroke();

  // Arcane wart highlights
  ctx.fillStyle = '#e879f9';
  for (const [wx, wy, wr] of [[31, 50, 3.2], [35, 62, 2.5], [84, 42, 2.6]]) {
    ctx.beginPath();
    ctx.arc(wx, wy, wr, 0, Math.PI * 2);
    ctx.fill();
  }

  drawRimArc(ctx, () => {
    ctx.moveTo(39, 17);
    ctx.quadraticCurveTo(46, 14, 53, 18);
    ctx.moveTo(69, 17);
    ctx.quadraticCurveTo(76, 14, 83, 18);
  }, 'rgba(243, 232, 255, 0.78)', 2.2);
}

/* ========================================================================== */
/*  REMAINING 20 HEROES — SHARPER 3/4 LINE-ART + CEL/GRADIENT SHADING         */
/* ========================================================================== */

function drawGenericHero(ctx: CanvasRenderingContext2D, heroId: HeroId): void {
  switch (heroId) {
    case 'orangutan': {
      // Sweeping long arms
      ctx.beginPath();
      ctx.moveTo(32, 48);
      ctx.quadraticCurveTo(10, 62, 16, 106);
      ctx.lineTo(34, 106);
      ctx.quadraticCurveTo(32, 74, 44, 62);
      ctx.closePath();
      strokeFill(ctx, makeLinGrad(ctx, 14, 48, 36, 106, [[0, '#f97316'], [1, '#9a3412']]), 3.3);
      ctx.beginPath();
      ctx.moveTo(82, 48);
      ctx.quadraticCurveTo(108, 60, 104, 104);
      ctx.lineTo(86, 104);
      ctx.quadraticCurveTo(86, 72, 74, 62);
      ctx.closePath();
      strokeFill(ctx, makeLinGrad(ctx, 82, 48, 106, 104, [[0, '#ea580c'], [1, '#7c2d12']]), 3.3);
      // Leaf gauntlets
      ctx.fillStyle = '#16a34a';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.6;
      for (const gx of [15, 86]) {
        ctx.beginPath();
        ctx.roundRect(gx, 92, 20, 17, 5);
        strokeFill(ctx, makeLinGrad(ctx, gx, 92, gx + 20, 109, [[0, '#4ade80'], [1, '#15803d']]), 2.6);
      }
      // Broad furry body
      ctx.beginPath();
      ctx.ellipse(64, 70, 28, 30, 0, 0, Math.PI * 2);
      strokeFill(ctx, makeLinGrad(ctx, 36, 40, 90, 100, [[0, '#fb923c'], [0.55, '#c2410c'], [1, '#7c2d12']]), 3.4);
      // Wide cheek-flanged head
      ctx.beginPath();
      ctx.ellipse(64, 38, 24, 18, 0, 0, Math.PI * 2);
      strokeFill(ctx, makeLinGrad(ctx, 42, 20, 88, 56, [[0, '#ea580c'], [1, '#7c2d12']]), 3.4);
      ctx.beginPath();
      ctx.ellipse(65, 41, 14, 11.5, 0, 0, Math.PI * 2);
      strokeFill(ctx, '#fdba74', 2.2);
      drawEye(ctx, 59, 37, 3.2, 2.8, '#fef08a');
      drawEye(ctx, 72, 37, 3.2, 2.8, '#fef08a');
      ctx.strokeStyle = '#7c2d12';
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.moveTo(58, 46);
      ctx.quadraticCurveTo(65, 50, 72, 46);
      ctx.stroke();
      break;
    }
    case 'chameleon': {
      // Spiral tail
      ctx.beginPath();
      ctx.moveTo(40, 84);
      ctx.bezierCurveTo(10, 86, 6, 56, 26, 52);
      ctx.bezierCurveTo(36, 52, 34, 66, 24, 66);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 13;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.strokeStyle = '#16a34a';
      ctx.lineWidth = 7;
      ctx.stroke();
      // Body & legs
      ctx.beginPath();
      ctx.ellipse(62, 74, 24, 20, -0.15, 0, Math.PI * 2);
      strokeFill(ctx, makeLinGrad(ctx, 38, 54, 86, 94, [[0, '#4ade80'], [1, '#15803d']]), 3.3);
      // Leaf-bow spear
      ctx.beginPath();
      ctx.moveTo(74, 60);
      ctx.lineTo(116, 42);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 7.5;
      ctx.stroke();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(112, 34);
      ctx.lineTo(123, 39);
      ctx.lineTo(115, 49);
      ctx.closePath();
      strokeFill(ctx, '#fde047', 2.2);
      // Casque helmet head
      ctx.beginPath();
      ctx.moveTo(44, 52);
      ctx.lineTo(58, 16);
      ctx.lineTo(78, 32);
      ctx.lineTo(96, 46);
      ctx.lineTo(66, 58);
      ctx.closePath();
      strokeFill(ctx, makeLinGrad(ctx, 44, 16, 96, 58, [[0, '#86efac'], [1, '#15803d']]), 3.3);
      drawEye(ctx, 76, 42, 7.2, 7.2, '#fef08a');
      break;
    }
    case 'phoenix': {
      // Sweeping fire wings
      ctx.beginPath();
      ctx.moveTo(56, 56);
      ctx.bezierCurveTo(22, 24, 8, 34, 12, 62);
      ctx.lineTo(28, 60);
      ctx.lineTo(20, 78);
      ctx.quadraticCurveTo(42, 76, 56, 68);
      ctx.closePath();
      strokeFill(ctx, makeLinGrad(ctx, 10, 26, 56, 78, [[0, '#fde047'], [0.45, '#f97316'], [1, '#b91c1c']]), 3.1);
      ctx.beginPath();
      ctx.moveTo(72, 54);
      ctx.bezierCurveTo(106, 22, 120, 34, 114, 62);
      ctx.lineTo(98, 60);
      ctx.lineTo(106, 78);
      ctx.quadraticCurveTo(86, 76, 72, 68);
      ctx.closePath();
      strokeFill(ctx, makeLinGrad(ctx, 114, 26, 72, 78, [[0, '#fde047'], [0.45, '#ea580c'], [1, '#991b1b']]), 3.1);
      // Radiant crest
      ctx.beginPath();
      ctx.moveTo(52, 26);
      ctx.lineTo(60, 8);
      ctx.lineTo(68, 22);
      ctx.lineTo(76, 12);
      ctx.lineTo(76, 30);
      ctx.closePath();
      strokeFill(ctx, '#facc15', 2.4);
      // Streamlined bird body
      ctx.beginPath();
      ctx.ellipse(64, 64, 17, 26, 0, 0, Math.PI * 2);
      strokeFill(ctx, makeLinGrad(ctx, 48, 38, 82, 92, [[0, '#fb923c'], [0.55, '#ea580c'], [1, '#9a3412']]), 3.3);
      ctx.beginPath();
      ctx.ellipse(64, 34, 13.5, 13, 0, 0, Math.PI * 2);
      strokeFill(ctx, makeLinGrad(ctx, 50, 21, 78, 47, [[0, '#fef08a'], [0.6, '#f97316'], [1, '#dc2626']]), 3.2);
      // Beak
      ctx.beginPath();
      ctx.moveTo(64, 34);
      ctx.lineTo(76, 38);
      ctx.lineTo(64, 43);
      ctx.closePath();
      strokeFill(ctx, '#fde047', 2.0);
      drawEye(ctx, 60, 32, 3.6, 3.2, '#fffbeb', '#0f172a');
      // Solar orb
      const og = makeRadGrad(ctx, 98, 86, 2, 16, [[0, '#ffffff'], [0.45, '#fde047'], [1, 'rgba(249,115,22,0)']]);
      ctx.fillStyle = og;
      ctx.beginPath();
      ctx.arc(98, 86, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(98, 86, 9, 0, Math.PI * 2);
      strokeFill(ctx, '#fef08a', 2.2, '#dc2626');
      break;
    }
    case 'basilisk': {
      // Crown of golden spikes
      ctx.beginPath();
      ctx.moveTo(42, 32);
      ctx.lineTo(30, 12);
      ctx.lineTo(52, 22);
      ctx.lineTo(64, 8);
      ctx.lineTo(76, 22);
      ctx.lineTo(96, 12);
      ctx.lineTo(84, 32);
      ctx.closePath();
      strokeFill(ctx, '#f59e0b', 2.6);
      // Robed torso
      ctx.beginPath();
      ctx.moveTo(36, 106);
      ctx.lineTo(44, 48);
      ctx.lineTo(84, 48);
      ctx.lineTo(94, 106);
      ctx.closePath();
      strokeFill(ctx, makeLinGrad(ctx, 36, 48, 94, 106, [[0, '#dc2626'], [1, '#7f1d1d']]), 3.3);
      // Reptile skull head
      ctx.beginPath();
      ctx.roundRect(42, 26, 44, 28, 10);
      strokeFill(ctx, makeLinGrad(ctx, 42, 26, 86, 54, [[0, '#ef4444'], [1, '#991b1b']]), 3.3);
      drawEye(ctx, 56, 39, 4.0, 3.0, '#fef08a');
      drawEye(ctx, 74, 39, 4.0, 3.0, '#fef08a');
      // Ember staff
      ctx.strokeStyle = INK;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(92, 108);
      ctx.lineTo(106, 42);
      ctx.stroke();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 3.8;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(106, 38, 11, 0, Math.PI * 2);
      strokeFill(ctx, makeRadGrad(ctx, 104, 35, 2, 11, [[0, '#fef08a'], [1, '#ea580c']]), 2.6);
      break;
    }
    case 'falcon': {
      // Razor sky wings
      ctx.beginPath();
      ctx.moveTo(56, 52);
      ctx.lineTo(12, 34);
      ctx.lineTo(28, 68);
      ctx.lineTo(54, 72);
      ctx.closePath();
      strokeFill(ctx, makeLinGrad(ctx, 12, 34, 56, 72, [[0, '#7dd3fc'], [1, '#0369a1']]), 3.1);
      ctx.beginPath();
      ctx.moveTo(72, 52);
      ctx.lineTo(114, 32);
      ctx.lineTo(98, 66);
      ctx.lineTo(74, 72);
      ctx.closePath();
      strokeFill(ctx, makeLinGrad(ctx, 114, 32, 72, 72, [[0, '#38bdf8'], [1, '#0c4a6e']]), 3.1);
      ctx.beginPath();
      ctx.ellipse(64, 68, 18, 25, 0, 0, Math.PI * 2);
      strokeFill(ctx, makeLinGrad(ctx, 46, 44, 82, 92, [[0, '#38bdf8'], [1, '#0369a1']]), 3.3);
      ctx.beginPath();
      ctx.arc(64, 36, 15, 0, Math.PI * 2);
      strokeFill(ctx, makeLinGrad(ctx, 49, 21, 79, 51, [[0, '#0ea5e9'], [1, '#075985']]), 3.3);
      ctx.beginPath();
      ctx.moveTo(62, 36);
      ctx.lineTo(78, 41);
      ctx.lineTo(62, 46);
      ctx.closePath();
      strokeFill(ctx, '#facc15', 2.2);
      drawEye(ctx, 60, 34, 3.8, 3.2, '#ffffff', '#0f172a');
      // Curved wind bow
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.arc(82, 66, 22, -1.0, 1.0);
      ctx.stroke();
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 3.2;
      ctx.stroke();
      break;
    }
    case 'sylph': {
      // Flowing wind ribbon
      ctx.beginPath();
      ctx.moveTo(22, 86);
      ctx.bezierCurveTo(38, 108, 92, 108, 104, 72);
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 6.5;
      ctx.lineCap = 'round';
      ctx.stroke();
      // Airy cloak dress
      ctx.beginPath();
      ctx.moveTo(40, 102);
      ctx.lineTo(52, 44);
      ctx.lineTo(76, 44);
      ctx.lineTo(88, 102);
      ctx.closePath();
      strokeFill(ctx, makeLinGrad(ctx, 40, 44, 88, 102, [[0, '#7dd3fc'], [1, '#0284c7']]), 3.2);
      // Head + sky crest
      ctx.beginPath();
      ctx.arc(64, 34, 15, 0, Math.PI * 2);
      strokeFill(ctx, '#e0f2fe', 3.1);
      ctx.beginPath();
      ctx.moveTo(47, 29);
      ctx.lineTo(64, 10);
      ctx.lineTo(81, 29);
      ctx.closePath();
      strokeFill(ctx, '#38bdf8', 2.5);
      drawEye(ctx, 59, 35, 3.0, 3.2, '#0284c7');
      drawEye(ctx, 71, 35, 3.0, 3.2, '#0284c7');
      // Wind orb staff
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(96, 106);
      ctx.lineTo(96, 30);
      ctx.stroke();
      ctx.strokeStyle = '#0369a1';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(96, 26, 9, 0, Math.PI * 2);
      strokeFill(ctx, '#bae6fd', 2.4);
      break;
    }
    case 'swallow': {
      // Forked tail
      ctx.beginPath();
      ctx.moveTo(52, 80);
      ctx.lineTo(28, 108);
      ctx.lineTo(56, 94);
      ctx.lineTo(70, 110);
      ctx.lineTo(74, 80);
      ctx.closePath();
      strokeFill(ctx, '#0369a1', 2.8);
      // Darting wings
      ctx.beginPath();
      ctx.moveTo(52, 56);
      ctx.lineTo(14, 34);
      ctx.lineTo(34, 68);
      ctx.closePath();
      strokeFill(ctx, '#38bdf8', 2.8);
      ctx.beginPath();
      ctx.moveTo(76, 56);
      ctx.lineTo(114, 34);
      ctx.lineTo(94, 68);
      ctx.closePath();
      strokeFill(ctx, '#0284c7', 2.8);
      ctx.beginPath();
      ctx.ellipse(64, 68, 18, 22, 0, 0, Math.PI * 2);
      strokeFill(ctx, makeLinGrad(ctx, 46, 46, 82, 90, [[0, '#38bdf8'], [1, '#075985']]), 3.2);
      ctx.beginPath();
      ctx.ellipse(64, 72, 11, 14, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#f8fafc';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(64, 38, 14.5, 0, Math.PI * 2);
      strokeFill(ctx, '#0369a1', 3.2);
      ctx.beginPath();
      ctx.moveTo(64, 38);
      ctx.lineTo(76, 41);
      ctx.lineTo(64, 44);
      ctx.closePath();
      strokeFill(ctx, '#fbbf24', 1.8);
      drawEye(ctx, 60, 36, 3.2, 3.0, '#ffffff');
      break;
    }
    case 'turtle': {
      // Heavy hexagonal shell
      ctx.beginPath();
      ctx.ellipse(58, 70, 34, 30, 0, Math.PI, 0, false);
      ctx.lineTo(92, 94);
      ctx.lineTo(24, 94);
      ctx.closePath();
      strokeFill(ctx, makeLinGrad(ctx, 24, 40, 92, 94, [[0, '#94a3b8'], [1, '#334155']]), 3.5);
      // Shell scute pattern
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(42, 62);
      ctx.lineTo(58, 52);
      ctx.lineTo(74, 62);
      ctx.lineTo(70, 82);
      ctx.lineTo(46, 82);
      ctx.closePath();
      ctx.stroke();
      // Turtle head
      ctx.beginPath();
      ctx.arc(32, 60, 14, 0, Math.PI * 2);
      strokeFill(ctx, makeLinGrad(ctx, 18, 46, 46, 74, [[0, '#94a3b8'], [1, '#475569']]), 3.2);
      drawEye(ctx, 28, 57, 3.2, 2.8, '#fef08a');
      // Tower shield
      ctx.beginPath();
      ctx.roundRect(78, 52, 28, 44, 6);
      strokeFill(ctx, makeLinGrad(ctx, 78, 52, 106, 96, [[0, '#e2e8f0'], [1, '#64748b']]), 3.3);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.moveTo(92, 60);
      ctx.lineTo(92, 88);
      ctx.moveTo(84, 73);
      ctx.lineTo(100, 73);
      ctx.stroke();
      break;
    }
    case 'golem': {
      // Massive angular floating boulder fists
      ctx.beginPath();
      ctx.moveTo(12, 62);
      ctx.lineTo(34, 34);
      ctx.lineTo(40, 88);
      ctx.lineTo(18, 96);
      ctx.closePath();
      strokeFill(ctx, makeLinGrad(ctx, 12, 34, 40, 96, [[0, '#64748b'], [1, '#1e293b']]), 3.5);
      ctx.beginPath();
      ctx.moveTo(116, 62);
      ctx.lineTo(94, 34);
      ctx.lineTo(88, 88);
      ctx.lineTo(110, 96);
      ctx.closePath();
      strokeFill(ctx, makeLinGrad(ctx, 88, 34, 116, 96, [[0, '#64748b'], [1, '#1e293b']]), 3.5);
      // Monolith body
      ctx.beginPath();
      ctx.moveTo(42, 24);
      ctx.lineTo(86, 24);
      ctx.lineTo(94, 102);
      ctx.lineTo(34, 102);
      ctx.closePath();
      strokeFill(ctx, makeLinGrad(ctx, 34, 24, 94, 102, [[0, '#94a3b8'], [0.5, '#64748b'], [1, '#334155']]), 3.6);
      // Glowing cyan rune core
      ctx.beginPath();
      ctx.moveTo(64, 48);
      ctx.lineTo(78, 66);
      ctx.lineTo(64, 84);
      ctx.lineTo(50, 66);
      ctx.closePath();
      strokeFill(ctx, '#38bdf8', 2.6, '#e0f2fe');
      // Visor eyes
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(48, 32, 11, 5.5);
      ctx.fillRect(70, 32, 11, 5.5);
      break;
    }
    case 'wolf': {
      // Pointed ears
      ctx.beginPath();
      ctx.moveTo(40, 36);
      ctx.lineTo(44, 10);
      ctx.lineTo(60, 28);
      ctx.closePath();
      strokeFill(ctx, '#475569', 3.0);
      ctx.beginPath();
      ctx.moveTo(88, 36);
      ctx.lineTo(84, 10);
      ctx.lineTo(68, 28);
      ctx.closePath();
      strokeFill(ctx, '#475569', 3.0);
      // Crimson warrior cloak
      ctx.beginPath();
      ctx.moveTo(32, 104);
      ctx.lineTo(46, 52);
      ctx.lineTo(82, 52);
      ctx.lineTo(96, 104);
      ctx.closePath();
      strokeFill(ctx, makeLinGrad(ctx, 32, 52, 96, 104, [[0, '#dc2626'], [1, '#7f1d1d']]), 3.4);
      // Fierce wolf head
      ctx.beginPath();
      ctx.arc(64, 40, 19, 0, Math.PI * 2);
      strokeFill(ctx, makeLinGrad(ctx, 45, 21, 83, 59, [[0, '#94a3b8'], [1, '#334155']]), 3.4);
      ctx.beginPath();
      ctx.moveTo(56, 44);
      ctx.lineTo(76, 44);
      ctx.lineTo(66, 56);
      ctx.closePath();
      ctx.fillStyle = '#e2e8f0';
      ctx.fill();
      drawEye(ctx, 56, 36, 3.6, 2.7, '#fca5a5');
      drawEye(ctx, 73, 36, 3.6, 2.7, '#fca5a5');
      // Greatsword over shoulder
      ctx.beginPath();
      ctx.moveTo(84, 92);
      ctx.lineTo(116, 26);
      ctx.lineTo(122, 32);
      ctx.lineTo(92, 96);
      ctx.closePath();
      strokeFill(ctx, makeLinGrad(ctx, 84, 92, 120, 26, [[0, '#94a3b8'], [1, '#ffffff']]), 2.6);
      break;
    }
    case 'badger': {
      // Heavy brawler body
      ctx.beginPath();
      ctx.ellipse(64, 76, 34, 28, 0, 0, Math.PI * 2);
      strokeFill(ctx, makeLinGrad(ctx, 30, 48, 98, 104, [[0, '#334155'], [1, '#0f172a']]), 3.4);
      // Crimson boxing fists
      for (const fx of [24, 104]) {
        ctx.beginPath();
        ctx.arc(fx, 86, 12, 0, Math.PI * 2);
        strokeFill(ctx, makeLinGrad(ctx, fx - 12, 74, fx + 12, 98, [[0, '#ef4444'], [1, '#7f1d1d']]), 3.0);
      }
      // Classic black-white badger striped head
      ctx.beginPath();
      ctx.ellipse(64, 40, 23, 19, 0, 0, Math.PI * 2);
      strokeFill(ctx, '#f8fafc', 3.4);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 8.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(50, 24);
      ctx.lineTo(54, 54);
      ctx.moveTo(78, 24);
      ctx.lineTo(74, 54);
      ctx.stroke();
      drawEye(ctx, 54, 38, 3.3, 2.8, '#ef4444');
      drawEye(ctx, 74, 38, 3.3, 2.8, '#ef4444');
      break;
    }
    case 'axolotl': {
      // Pink feathery gill fronds
      for (const [dx, dir] of [[36, -1], [92, 1]] as const) {
        ctx.strokeStyle = '#ec4899';
        ctx.lineWidth = 6.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(dx, 32);
        ctx.lineTo(dx + dir * 18, 22);
        ctx.moveTo(dx, 42);
        ctx.lineTo(dx + dir * 20, 42);
        ctx.moveTo(dx, 52);
        ctx.lineTo(dx + dir * 18, 60);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.ellipse(64, 78, 22, 22, 0, 0, Math.PI * 2);
      strokeFill(ctx, makeLinGrad(ctx, 42, 56, 86, 100, [[0, '#5eead4'], [1, '#0d9488']]), 3.3);
      ctx.beginPath();
      ctx.ellipse(64, 42, 24, 18, 0, 0, Math.PI * 2);
      strokeFill(ctx, makeLinGrad(ctx, 40, 24, 88, 60, [[0, '#fce7f3'], [1, '#f9a8d4']]), 3.2);
      drawEye(ctx, 55, 40, 3.3, 3.3, '#0f172a', '#0f172a', '#ffffff');
      drawEye(ctx, 73, 40, 3.3, 3.3, '#0f172a', '#0f172a', '#ffffff');
      ctx.strokeStyle = '#9d174d';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(57, 49);
      ctx.quadraticCurveTo(64, 54, 71, 49);
      ctx.stroke();
      // Aqua bubble shield
      ctx.beginPath();
      ctx.moveTo(82, 60);
      ctx.lineTo(110, 68);
      ctx.lineTo(110, 88);
      ctx.quadraticCurveTo(96, 104, 96, 106);
      ctx.quadraticCurveTo(82, 96, 82, 84);
      ctx.closePath();
      strokeFill(ctx, makeLinGrad(ctx, 82, 60, 110, 104, [[0, '#ccfbf1'], [1, '#14b8a6']]), 2.8);
      break;
    }
    case 'mantis': {
      // Scythe blade arms
      ctx.beginPath();
      ctx.moveTo(46, 58);
      ctx.lineTo(14, 34);
      ctx.lineTo(24, 78);
      ctx.lineTo(44, 68);
      ctx.closePath();
      strokeFill(ctx, makeLinGrad(ctx, 14, 34, 46, 78, [[0, '#f0fdfa'], [1, '#2dd4bf']]), 3.1);
      ctx.beginPath();
      ctx.moveTo(82, 58);
      ctx.lineTo(114, 34);
      ctx.lineTo(104, 78);
      ctx.lineTo(84, 68);
      ctx.closePath();
      strokeFill(ctx, makeLinGrad(ctx, 114, 34, 82, 78, [[0, '#f0fdfa'], [1, '#14b8a6']]), 3.1);
      // Slim torso
      ctx.beginPath();
      ctx.moveTo(48, 106);
      ctx.lineTo(56, 56);
      ctx.lineTo(72, 56);
      ctx.lineTo(80, 106);
      ctx.closePath();
      strokeFill(ctx, makeLinGrad(ctx, 48, 56, 80, 106, [[0, '#2dd4bf'], [1, '#0f766e']]), 3.2);
      // Triangular mantis head
      ctx.beginPath();
      ctx.moveTo(42, 28);
      ctx.lineTo(86, 28);
      ctx.lineTo(64, 58);
      ctx.closePath();
      strokeFill(ctx, '#5eead4', 3.2);
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(52, 34, 5.2, 0, Math.PI * 2);
      ctx.arc(76, 34, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#115e59';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(56, 28);
      ctx.lineTo(44, 12);
      ctx.moveTo(72, 28);
      ctx.lineTo(84, 12);
      ctx.stroke();
      break;
    }
    case 'kitsune': {
      // Sweeping golden spirit tails
      ctx.beginPath();
      ctx.moveTo(40, 88);
      ctx.bezierCurveTo(10, 74, 12, 42, 32, 34);
      ctx.quadraticCurveTo(36, 58, 48, 86);
      ctx.closePath();
      strokeFill(ctx, makeLinGrad(ctx, 14, 34, 48, 88, [[0, '#fef08a'], [1, '#f59e0b']]), 3.0);
      ctx.beginPath();
      ctx.moveTo(88, 88);
      ctx.bezierCurveTo(118, 74, 116, 42, 96, 34);
      ctx.quadraticCurveTo(92, 58, 80, 86);
      ctx.closePath();
      strokeFill(ctx, makeLinGrad(ctx, 114, 34, 80, 88, [[0, '#fef08a'], [1, '#d97706']]), 3.0);
      // Crimson shrine robe
      ctx.beginPath();
      ctx.moveTo(38, 106);
      ctx.lineTo(50, 52);
      ctx.lineTo(78, 52);
      ctx.lineTo(90, 106);
      ctx.closePath();
      strokeFill(ctx, makeLinGrad(ctx, 38, 52, 90, 106, [[0, '#ec4899'], [1, '#9d174d']]), 3.3);
      // Fox ears & head
      ctx.beginPath();
      ctx.moveTo(44, 36);
      ctx.lineTo(38, 10);
      ctx.lineTo(60, 26);
      ctx.closePath();
      strokeFill(ctx, '#f59e0b', 2.8);
      ctx.beginPath();
      ctx.moveTo(84, 36);
      ctx.lineTo(90, 10);
      ctx.lineTo(68, 26);
      ctx.closePath();
      strokeFill(ctx, '#f59e0b', 2.8);
      ctx.beginPath();
      ctx.ellipse(64, 40, 20, 16, 0, 0, Math.PI * 2);
      strokeFill(ctx, '#fef3c7', 3.2);
      drawEye(ctx, 56, 38, 3.4, 2.5, '#db2777');
      drawEye(ctx, 73, 38, 3.4, 2.5, '#db2777');
      break;
    }
    case 'griffin': {
      ctx.beginPath();
      ctx.moveTo(54, 52);
      ctx.lineTo(10, 32);
      ctx.lineTo(28, 74);
      ctx.lineTo(52, 76);
      ctx.closePath();
      strokeFill(ctx, makeLinGrad(ctx, 10, 32, 54, 76, [[0, '#fde047'], [1, '#d97706']]), 3.2);
      ctx.beginPath();
      ctx.moveTo(74, 52);
      ctx.lineTo(118, 32);
      ctx.lineTo(100, 74);
      ctx.lineTo(76, 76);
      ctx.closePath();
      strokeFill(ctx, makeLinGrad(ctx, 118, 32, 74, 76, [[0, '#facc15'], [1, '#b45309']]), 3.2);
      ctx.beginPath();
      ctx.moveTo(42, 104);
      ctx.lineTo(50, 48);
      ctx.lineTo(78, 48);
      ctx.lineTo(86, 104);
      ctx.closePath();
      strokeFill(ctx, makeLinGrad(ctx, 42, 48, 86, 104, [[0, '#fbbf24'], [1, '#b45309']]), 3.3);
      ctx.beginPath();
      ctx.arc(64, 36, 16, 0, Math.PI * 2);
      strokeFill(ctx, '#fef3c7', 3.2);
      ctx.beginPath();
      ctx.moveTo(64, 36);
      ctx.lineTo(79, 41);
      ctx.lineTo(64, 46);
      ctx.closePath();
      strokeFill(ctx, '#d97706', 2.2);
      drawEye(ctx, 60, 33, 3.6, 3.0, '#be185d');
      break;
    }
    case 'peacock': {
      // Fan of shimmering peacock tail feathers
      ctx.beginPath();
      ctx.arc(64, 66, 46, Math.PI * 1.04, Math.PI * 1.96, false);
      ctx.lineTo(78, 86);
      ctx.lineTo(50, 86);
      ctx.closePath();
      strokeFill(ctx, makeRadGrad(ctx, 64, 62, 12, 48, [[0, '#f472b6'], [0.65, '#ec4899'], [1, '#9d174d']]), 3.0);
      for (const [ex, ey] of [[30, 50], [44, 32], [64, 24], [84, 32], [98, 50]]) {
        ctx.beginPath();
        ctx.arc(ex, ey, 6.2, 0, Math.PI * 2);
        strokeFill(ctx, '#38bdf8', 2.0, '#fde047');
        ctx.fillStyle = '#1e1b4b';
        ctx.beginPath();
        ctx.arc(ex, ey, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.moveTo(46, 106);
      ctx.lineTo(54, 56);
      ctx.lineTo(74, 56);
      ctx.lineTo(82, 106);
      ctx.closePath();
      strokeFill(ctx, '#be185d', 3.2);
      ctx.beginPath();
      ctx.arc(64, 46, 13.5, 0, Math.PI * 2);
      strokeFill(ctx, '#db2777', 3.1);
      ctx.beginPath();
      ctx.moveTo(64, 46);
      ctx.lineTo(77, 49);
      ctx.lineTo(64, 52);
      ctx.closePath();
      strokeFill(ctx, '#facc15', 2.0);
      drawEye(ctx, 60, 44, 3.2, 2.8, '#fef08a');
      // Radiant bow
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.arc(82, 72, 20, -1.0, 1.0);
      ctx.stroke();
      break;
    }
    case 'kodiak': {
      // Round bear ears
      for (const ex of [42, 86]) {
        ctx.beginPath();
        ctx.arc(ex, 24, 9.5, 0, Math.PI * 2);
        strokeFill(ctx, '#92400e', 3.0);
      }
      ctx.beginPath();
      ctx.ellipse(64, 76, 36, 32, 0, 0, Math.PI * 2);
      strokeFill(ctx, makeLinGrad(ctx, 28, 44, 100, 108, [[0, '#92400e'], [1, '#451a03']]), 3.6);
      // Forest armor vest
      ctx.beginPath();
      ctx.moveTo(46, 60);
      ctx.lineTo(82, 60);
      ctx.lineTo(78, 96);
      ctx.lineTo(50, 96);
      ctx.closePath();
      strokeFill(ctx, '#15803d', 2.6);
      // Bear head
      ctx.beginPath();
      ctx.arc(64, 40, 21, 0, Math.PI * 2);
      strokeFill(ctx, makeLinGrad(ctx, 43, 19, 85, 61, [[0, '#b45309'], [1, '#78350f']]), 3.4);
      ctx.beginPath();
      ctx.ellipse(64, 47, 11.5, 8.5, 0, 0, Math.PI * 2);
      strokeFill(ctx, '#fde68a', 2.0);
      drawEye(ctx, 56, 36, 3.2, 2.8, '#fef08a');
      drawEye(ctx, 72, 36, 3.2, 2.8, '#fef08a');
      // Blue heater shield
      ctx.beginPath();
      ctx.moveTo(84, 62);
      ctx.lineTo(114, 70);
      ctx.lineTo(114, 90);
      ctx.quadraticCurveTo(99, 108, 99, 110);
      ctx.quadraticCurveTo(84, 98, 84, 86);
      ctx.closePath();
      strokeFill(ctx, makeLinGrad(ctx, 84, 62, 114, 108, [[0, '#3b82f6'], [1, '#1e3a8a']]), 3.0);
      break;
    }
    case 'drake': {
      // Twin elemental dragon wings (ice & fire)
      ctx.beginPath();
      ctx.moveTo(54, 54);
      ctx.lineTo(8, 34);
      ctx.lineTo(28, 76);
      ctx.closePath();
      strokeFill(ctx, makeLinGrad(ctx, 8, 34, 54, 76, [[0, '#7dd3fc'], [1, '#0284c7']]), 3.2);
      ctx.beginPath();
      ctx.moveTo(74, 54);
      ctx.lineTo(120, 34);
      ctx.lineTo(100, 76);
      ctx.closePath();
      strokeFill(ctx, makeLinGrad(ctx, 120, 34, 74, 76, [[0, '#fde047'], [1, '#ea580c']]), 3.2);
      // Curved golden horns
      ctx.beginPath();
      ctx.moveTo(48, 28);
      ctx.lineTo(36, 8);
      ctx.lineTo(58, 22);
      ctx.closePath();
      strokeFill(ctx, '#f59e0b', 2.6);
      ctx.beginPath();
      ctx.moveTo(80, 28);
      ctx.lineTo(92, 8);
      ctx.lineTo(70, 22);
      ctx.closePath();
      strokeFill(ctx, '#f59e0b', 2.6);
      ctx.beginPath();
      ctx.moveTo(44, 104);
      ctx.lineTo(52, 50);
      ctx.lineTo(76, 50);
      ctx.lineTo(84, 104);
      ctx.closePath();
      strokeFill(ctx, makeLinGrad(ctx, 44, 50, 84, 104, [[0, '#7c3aed'], [1, '#4c1d95']]), 3.3);
      ctx.beginPath();
      ctx.ellipse(64, 38, 19, 15, 0, 0, Math.PI * 2);
      strokeFill(ctx, '#dc2626', 3.2);
      drawEye(ctx, 57, 36, 3.6, 3.0, '#7dd3fc');
      drawEye(ctx, 72, 36, 3.6, 3.0, '#fde047');
      break;
    }
    case 'beetle': {
      // Insect legs
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(32, 64);
      ctx.lineTo(14, 54);
      ctx.moveTo(32, 82);
      ctx.lineTo(14, 92);
      ctx.moveTo(96, 64);
      ctx.lineTo(114, 54);
      ctx.moveTo(96, 82);
      ctx.lineTo(114, 92);
      ctx.stroke();
      // Horned purple carapace
      ctx.beginPath();
      ctx.ellipse(64, 74, 30, 28, 0, 0, Math.PI * 2);
      strokeFill(ctx, makeLinGrad(ctx, 34, 46, 94, 102, [[0, '#a855f7'], [1, '#4c1d95']]), 3.5);
      ctx.strokeStyle = '#e9d5ff';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(64, 46);
      ctx.lineTo(64, 102);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(64, 40, 17, 0, Math.PI * 2);
      strokeFill(ctx, '#581c87', 3.2);
      // Giant golden rhino horn
      ctx.beginPath();
      ctx.moveTo(58, 28);
      ctx.lineTo(64, 6);
      ctx.lineTo(70, 28);
      ctx.closePath();
      strokeFill(ctx, '#fde047', 2.6);
      drawEye(ctx, 56, 38, 3.2, 2.8, '#fde047');
      drawEye(ctx, 72, 38, 3.2, 2.8, '#fde047');
      break;
    }
    case 'raven': {
      // Dark tattered wings
      ctx.beginPath();
      ctx.moveTo(56, 56);
      ctx.lineTo(14, 42);
      ctx.lineTo(28, 92);
      ctx.lineTo(54, 84);
      ctx.closePath();
      strokeFill(ctx, '#3b0764', 3.2);
      ctx.beginPath();
      ctx.moveTo(72, 56);
      ctx.lineTo(114, 42);
      ctx.lineTo(100, 92);
      ctx.lineTo(74, 84);
      ctx.closePath();
      strokeFill(ctx, '#3b0764', 3.2);
      ctx.beginPath();
      ctx.moveTo(42, 106);
      ctx.lineTo(50, 50);
      ctx.lineTo(78, 50);
      ctx.lineTo(86, 106);
      ctx.closePath();
      strokeFill(ctx, makeLinGrad(ctx, 42, 50, 86, 106, [[0, '#6b21a8'], [1, '#1e1b4b']]), 3.3);
      ctx.beginPath();
      ctx.arc(64, 38, 16, 0, Math.PI * 2);
      strokeFill(ctx, '#1e1b4b', 3.2);
      // Long raven beak
      ctx.beginPath();
      ctx.moveTo(64, 38);
      ctx.lineTo(86, 44);
      ctx.lineTo(64, 49);
      ctx.closePath();
      strokeFill(ctx, '#f59e0b', 2.2);
      drawEye(ctx, 59, 35, 3.5, 3.0, '#e879f9');
      // Soul orb staff
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(98, 106);
      ctx.lineTo(98, 30);
      ctx.stroke();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(98, 24, 10, 0, Math.PI * 2);
      strokeFill(ctx, makeRadGrad(ctx, 96, 22, 2, 10, [[0, '#fef08a'], [1, '#a855f7']]), 2.5);
      break;
    }
    default:
      break;
  }
}

/**
 * Unified 100% Canvas 2D vector hero renderer used across:
 * - Roster previews & Hero Matrix modal
 * - Shop cards
 * - Drag ghosts
 * - 2D Arena board & Bench
 * - 3D Arena board (via cached THREE.CanvasTexture sprites)
 */
export function drawHeroVector(
  ctx: CanvasRenderingContext2D,
  hero: HeroId | HeroDef,
  state: HeroVectorState = {}
): void {
  const heroId: HeroId = typeof hero === 'string' ? hero : hero.id;
  const team = state.team ?? 'neutral';
  const star: StarLevel = state.star ?? 1;
  const facing = state.facing ?? (team === 'bot' ? 'left' : 'right');
  const showShadow = state.shadow !== false;

  ctx.save();
  // Normalized 128x128 artboard coordinates
  if (showShadow) {
    drawGroundShadow(ctx, team);
  }
  drawStarAura(ctx, star);

  if (facing === 'left') {
    ctx.translate(128, 0);
    ctx.scale(-1, 1);
  }

  // Subtle idle breathing offset when animated time is supplied
  if (typeof state.time === 'number' && state.time > 0) {
    const bob = Math.sin(state.time * 3.2) * 1.4;
    ctx.translate(0, bob);
  }

  switch (heroId) {
    case 'gorilla':
      drawGorilla(ctx);
      break;
    case 'owl':
      drawOwl(ctx);
      break;
    case 'lynx':
      drawLynx(ctx);
      break;
    case 'armadillo':
      drawArmadillo(ctx);
      break;
    case 'salamander':
      drawSalamander(ctx);
      break;
    case 'toad':
      drawToad(ctx);
      break;
    default:
      drawGenericHero(ctx, heroId);
      break;
  }

  if (state.isHitFlash) {
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
    ctx.fillRect(0, 0, 128, 128);
  }

  ctx.restore();
}

/**
 * Unified 100% Canvas 2D vector renderer for special units (creeps, boss,
 * archer tower, and summoned minions) matching the hero art style.
 */
export function drawSpecialUnitVector(
  ctx: CanvasRenderingContext2D,
  kind: SpecialUnitId,
  state: HeroVectorState & { factionId?: FactionId } = {}
): void {
  const team = state.team ?? 'neutral';
  const facing = state.facing ?? (team === 'bot' ? 'left' : 'right');
  const accentHex = state.factionId ? FACTIONS[state.factionId].colorHex : '#0f766e';

  ctx.save();
  if (state.shadow !== false) {
    drawGroundShadow(ctx, team, kind === 'creep_boss' ? 44 : 36);
  }

  if (facing === 'left') {
    ctx.translate(128, 0);
    ctx.scale(-1, 1);
  }

  switch (kind) {
    case 'creep_imp': {
      ctx.beginPath();
      ctx.moveTo(42, 42);
      ctx.lineTo(28, 14);
      ctx.lineTo(54, 32);
      ctx.closePath();
      strokeFill(ctx, '#65a30d', 3.0);
      ctx.beginPath();
      ctx.moveTo(86, 42);
      ctx.lineTo(100, 14);
      ctx.lineTo(74, 32);
      ctx.closePath();
      strokeFill(ctx, '#65a30d', 3.0);
      ctx.beginPath();
      ctx.moveTo(40, 104);
      ctx.lineTo(48, 56);
      ctx.lineTo(80, 56);
      ctx.lineTo(88, 104);
      ctx.closePath();
      strokeFill(ctx, '#4d7c0f', 3.3);
      ctx.beginPath();
      ctx.arc(64, 44, 19, 0, Math.PI * 2);
      strokeFill(ctx, makeLinGrad(ctx, 45, 25, 83, 63, [[0, '#a3e635'], [1, '#4d7c0f']]), 3.3);
      drawEye(ctx, 56, 42, 3.6, 3.0, '#dc2626');
      drawEye(ctx, 72, 42, 3.6, 3.0, '#dc2626');
      ctx.strokeStyle = INK;
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(86, 94);
      ctx.lineTo(112, 54);
      ctx.stroke();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 3.5;
      ctx.stroke();
      break;
    }
    case 'creep_boar': {
      ctx.beginPath();
      ctx.ellipse(64, 72, 34, 26, 0, 0, Math.PI * 2);
      strokeFill(ctx, makeLinGrad(ctx, 30, 46, 98, 98, [[0, '#92400e'], [1, '#451a03']]), 3.5);
      ctx.beginPath();
      ctx.arc(64, 52, 20, 0, Math.PI * 2);
      strokeFill(ctx, '#b45309', 3.3);
      ctx.beginPath();
      ctx.ellipse(64, 60, 12, 8.5, 0, 0, Math.PI * 2);
      strokeFill(ctx, '#fdba74', 2.4);
      // Tusks
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 4.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(46, 62);
      ctx.quadraticCurveTo(32, 54, 40, 38);
      ctx.moveTo(82, 62);
      ctx.quadraticCurveTo(96, 54, 88, 38);
      ctx.stroke();
      drawEye(ctx, 55, 46, 3.2, 2.8, '#ef4444');
      drawEye(ctx, 73, 46, 3.2, 2.8, '#ef4444');
      break;
    }
    case 'creep_boss': {
      // Spiked golden crown
      ctx.beginPath();
      ctx.moveTo(40, 30);
      ctx.lineTo(46, 12);
      ctx.lineTo(64, 24);
      ctx.lineTo(82, 12);
      ctx.lineTo(88, 30);
      ctx.closePath();
      strokeFill(ctx, '#fbbf24', 3.0);
      // Armored shoulder pauldrons
      ctx.beginPath();
      ctx.moveTo(16, 58);
      ctx.lineTo(44, 38);
      ctx.lineTo(42, 84);
      ctx.closePath();
      strokeFill(ctx, '#991b1b', 3.4);
      ctx.beginPath();
      ctx.moveTo(112, 58);
      ctx.lineTo(84, 38);
      ctx.lineTo(86, 84);
      ctx.closePath();
      strokeFill(ctx, '#991b1b', 3.4);
      // Huge boss torso
      ctx.beginPath();
      ctx.moveTo(22, 108);
      ctx.quadraticCurveTo(22, 46, 64, 42);
      ctx.quadraticCurveTo(106, 46, 106, 108);
      ctx.closePath();
      strokeFill(ctx, makeLinGrad(ctx, 22, 42, 106, 108, [[0, '#b91c1c'], [1, '#450a0a']]), 3.8);
      // Helmet head
      ctx.beginPath();
      ctx.roundRect(42, 26, 44, 34, 10);
      strokeFill(ctx, '#dc2626', 3.5);
      drawEye(ctx, 54, 42, 4.4, 3.4, '#fef08a');
      drawEye(ctx, 74, 42, 4.4, 3.4, '#fef08a');
      // Glowing molten core
      ctx.beginPath();
      ctx.arc(64, 78, 12, 0, Math.PI * 2);
      strokeFill(ctx, makeRadGrad(ctx, 62, 75, 2, 12, [[0, '#fef08a'], [1, '#ea580c']]), 2.6, '#fef08a');
      break;
    }
    case 'archer_tower': {
      // Tapered stone tower shaft
      ctx.beginPath();
      ctx.moveTo(38, 108);
      ctx.lineTo(44, 46);
      ctx.lineTo(84, 46);
      ctx.lineTo(90, 108);
      ctx.closePath();
      strokeFill(ctx, makeLinGrad(ctx, 38, 46, 90, 108, [[0, '#cbd5e1'], [0.6, '#94a3b8'], [1, '#475569']]), 3.5);
      // Parapet battlements
      ctx.beginPath();
      ctx.roundRect(34, 34, 60, 16, 4);
      strokeFill(ctx, '#e2e8f0', 3.2);
      for (const mx of [40, 58, 76]) {
        ctx.beginPath();
        ctx.rect(mx, 22, 12, 12);
        strokeFill(ctx, '#cbd5e1', 2.8);
      }
      // Banner flag
      ctx.beginPath();
      ctx.moveTo(54, 56);
      ctx.lineTo(74, 56);
      ctx.lineTo(74, 88);
      ctx.lineTo(64, 80);
      ctx.lineTo(54, 88);
      ctx.closePath();
      strokeFill(ctx, accentHex, 2.4, '#f8fafc');
      // Mounted golden bow crest
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 4.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(64, 24, 16, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(64, 32);
      ctx.lineTo(64, 8);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(64, 4);
      ctx.lineTo(57, 14);
      ctx.lineTo(71, 14);
      ctx.closePath();
      strokeFill(ctx, '#fde047', 1.8);
      break;
    }
    case 'summon_beetle': {
      ctx.beginPath();
      ctx.ellipse(64, 80, 22, 18, 0, 0, Math.PI * 2);
      strokeFill(ctx, '#9333ea', 3.0);
      ctx.beginPath();
      ctx.arc(64, 56, 13, 0, Math.PI * 2);
      strokeFill(ctx, '#6b21a8', 2.8);
      ctx.beginPath();
      ctx.moveTo(60, 44);
      ctx.lineTo(64, 28);
      ctx.lineTo(68, 44);
      ctx.closePath();
      strokeFill(ctx, '#fde047', 2.0);
      drawEye(ctx, 59, 55, 2.4, 2.2, '#fef08a');
      drawEye(ctx, 69, 55, 2.4, 2.2, '#fef08a');
      break;
    }
    case 'summon_tadpole': {
      ctx.strokeStyle = '#7e22ce';
      ctx.lineWidth = 8.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(58, 86);
      ctx.quadraticCurveTo(86, 98, 102, 74);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(54, 72, 20, 0, Math.PI * 2);
      strokeFill(ctx, makeLinGrad(ctx, 34, 52, 74, 92, [[0, '#c084fc'], [1, '#7e22ce']]), 3.0);
      drawEye(ctx, 47, 68, 3.6, 3.2, '#fef08a');
      drawEye(ctx, 61, 68, 3.6, 3.2, '#fef08a');
      break;
    }
    case 'summon_crow': {
      ctx.beginPath();
      ctx.moveTo(54, 68);
      ctx.lineTo(24, 56);
      ctx.lineTo(38, 92);
      ctx.closePath();
      strokeFill(ctx, '#581c87', 2.6);
      ctx.beginPath();
      ctx.moveTo(74, 68);
      ctx.lineTo(104, 56);
      ctx.lineTo(90, 92);
      ctx.closePath();
      strokeFill(ctx, '#581c87', 2.6);
      ctx.beginPath();
      ctx.ellipse(64, 76, 17, 19, 0, 0, Math.PI * 2);
      strokeFill(ctx, '#312e81', 3.0);
      ctx.beginPath();
      ctx.arc(64, 50, 14, 0, Math.PI * 2);
      strokeFill(ctx, '#1e1b4b', 3.0);
      ctx.beginPath();
      ctx.moveTo(64, 50);
      ctx.lineTo(79, 54);
      ctx.lineTo(64, 58);
      ctx.closePath();
      strokeFill(ctx, '#fbbf24', 1.8);
      drawEye(ctx, 60, 48, 2.8, 2.6, '#e879f9');
      break;
    }
  }

  if (state.isHitFlash) {
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
    ctx.fillRect(0, 0, 128, 128);
  }

  ctx.restore();
}

export function getHeroCanvasSize(size: number): number {
  const dpr = typeof window !== 'undefined' ? clamp(window.devicePixelRatio || 1, 1, 2) : 1;
  return Math.max(24, Math.round(size * dpr));
}

export function getHeroPaletteAccent(heroId: HeroId): string {
  const hero = HERO_BY_ID[heroId];
  return hero ? FACTIONS[hero.faction].colorHex : '#0f766e';
}
