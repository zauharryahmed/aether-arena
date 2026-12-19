import React from 'react';
import { MiniChessHeroVector, SpecialUnitVector } from './assets';

/**
 * Hand-painted 2.5D animated battle arena backdrop for the Mode Select screen.
 * Uses only inline SVG and existing cel-shaded game vectors (zero external assets).
 */
export const ModeArenaBackdrop: React.FC = () => {
  const rows = 6;
  const cols = 6;

  // Perspective trapezoid helpers for a crisp 6x6 stone chessboard dais
  const topY = 278;
  const botY = 528;
  const topHalfW = 246;
  const botHalfW = 438;
  const cx = 500;

  const project = (r: number, c: number) => {
    const t = r / rows;
    // Slight perspective easing so front rows are taller than back rows
    const pt = t * (0.72 + 0.28 * t);
    const y = topY + (botY - topY) * pt;
    const halfW = topHalfW + (botHalfW - topHalfW) * pt;
    const x = cx - halfW + (halfW * 2 * c) / cols;
    return { x, y };
  };

  const tiles: Array<{
    key: string;
    points: string;
    isPlayerSide: boolean;
    isAlt: boolean;
  }> = [];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const p1 = project(r, c);
      const p2 = project(r, c + 1);
      const p3 = project(r + 1, c + 1);
      const p4 = project(r + 1, c);
      tiles.push({
        key: `${r}-${c}`,
        points: `${p1.x.toFixed(1)},${p1.y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)} ${p3.x.toFixed(1)},${p3.y.toFixed(1)} ${p4.x.toFixed(1)},${p4.y.toFixed(1)}`,
        isPlayerSide: c < 3,
        isAlt: (r + c) % 2 === 0,
      });
    }
  }

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden select-none z-0"
    >
      {/* Full-bleed Hand-Painted Arena Environment SVG */}
      <svg
        viewBox="0 0 1000 620"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full block"
      >
        <defs>
          <linearGradient id="mab-sky" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#142d2b" />
            <stop offset="42%" stopColor="#26332a" />
            <stop offset="72%" stopColor="#35261e" />
            <stop offset="100%" stopColor="#1a1c19" />
          </linearGradient>

          <radialGradient id="mab-horizon-glow" cx="50%" cy="44%" r="48%">
            <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.34" />
            <stop offset="45%" stopColor="#14b8a6" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#0f1b19" stopOpacity="0" />
          </radialGradient>

          <linearGradient id="mab-ray-gold" x1="50%" y1="0%" x2="50%" y2="100%">
            <stop offset="0%" stopColor="#fde68a" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#fde68a" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="mab-ray-teal" x1="50%" y1="0%" x2="50%" y2="100%">
            <stop offset="0%" stopColor="#5eead4" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#5eead4" stopOpacity="0" />
          </linearGradient>

          <linearGradient id="mab-board-rim" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#6b5038" />
            <stop offset="55%" stopColor="#433123" />
            <stop offset="100%" stopColor="#261c14" />
          </linearGradient>

          <linearGradient id="mab-clash-orb" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fef08a" stopOpacity="0.95" />
            <stop offset="48%" stopColor="#f59e0b" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#0f766e" stopOpacity="0.1" />
          </linearGradient>

          <filter id="mab-soft-glow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="8" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Twilight sky backdrop */}
        <rect x="0" y="0" width="1000" height="620" fill="url(#mab-sky)" />
        <ellipse cx="500" cy="272" rx="480" ry="260" fill="url(#mab-horizon-glow)" />

        {/* Subtle warm & teal light shafts */}
        <g opacity="0.7">
          <polygon points="160,0 310,0 440,390 250,390" fill="url(#mab-ray-teal)" />
          <polygon points="430,0 590,0 540,420 410,420" fill="url(#mab-ray-gold)" />
          <polygon points="710,0 850,0 740,400 570,400" fill="url(#mab-ray-gold)" />
        </g>

        {/* Distant painted mountains */}
        <path
          d="M0 315 L95 190 L195 255 L315 162 L440 246 L560 156 L685 240 L815 170 L930 232 L1000 185 L1000 620 L0 620 Z"
          fill="#1b2622"
          opacity="0.72"
        />
        <path
          d="M0 345 L140 242 L255 292 L375 215 L500 268 L625 212 L755 288 L880 235 L1000 296 L1000 620 L0 620 Z"
          fill="#202a23"
          opacity="0.88"
        />

        {/* Colosseum Stone Arches & Flanking Parapets */}
        <g fill="#2b251e" stroke="#181410" strokeWidth="2.5">
          {/* Far left pillar & arch */}
          <rect x="64" y="138" width="44" height="190" rx="4" />
          <rect x="56" y="128" width="60" height="18" rx="4" fill="#3a3126" />
          <path d="M108 178 Q170 128 232 178 L232 225 Q170 175 108 225 Z" fill="#25201a" />
          <rect x="228" y="150" width="38" height="175" rx="4" />
          <rect x="222" y="140" width="50" height="16" rx="4" fill="#3a3126" />

          {/* Far right pillar & arch */}
          <rect x="734" y="150" width="38" height="175" rx="4" />
          <rect x="728" y="140" width="50" height="16" rx="4" fill="#3a3126" />
          <path d="M768 178 Q830 128 892 178 L892 225 Q830 175 768 225 Z" fill="#25201a" />
          <rect x="892" y="138" width="44" height="190" rx="4" />
          <rect x="884" y="128" width="60" height="18" rx="4" fill="#3a3126" />
        </g>

        {/* Swaying Team Banners */}
        <g className="mab-banner">
          {/* Teal Allied Banner (left) */}
          <rect x="82" y="76" width="5" height="90" fill="#5c4635" />
          <path
            d="M87 82 L134 94 L126 112 L136 128 L87 136 Z"
            fill="#0f766e"
            stroke="#1b241f"
            strokeWidth="2"
          />
          <circle cx="105" cy="110" r="7" fill="#fbbf24" opacity="0.9" />
        </g>
        <g className="mab-banner-delay">
          {/* Crimson Enemy Banner (right) */}
          <rect x="913" y="76" width="5" height="90" fill="#5c4635" />
          <path
            d="M913 82 L866 94 L874 112 L864 128 L913 136 Z"
            fill="#b91c1c"
            stroke="#241614"
            strokeWidth="2"
          />
          <path d="M895 103 L902 115 L888 115 Z" fill="#fde68a" opacity="0.9" />
        </g>

        {/* Braziers with Warm Flickering Flames */}
        {[
          { x: 247, y: 138, color: '#38bdf8' },
          { x: 753, y: 138, color: '#f97316' },
        ].map((b, i) => (
          <g key={i} className="mab-pulse">
            <ellipse cx={b.x} cy={b.y - 4} rx="24" ry="18" fill={b.color} opacity="0.24" filter="url(#mab-soft-glow)" />
            <path
              d={`M${b.x - 10} ${b.y} Q${b.x} ${b.y - 26} ${b.x + 10} ${b.y} Z`}
              fill={b.color}
              opacity="0.92"
            />
            <path
              d={`M${b.x - 5} ${b.y} Q${b.x} ${b.y - 16} ${b.x + 5} ${b.y} Z`}
              fill="#fef9c3"
            />
          </g>
        ))}

        {/* Floating Stone Ground / Base Dais */}
        <polygon
          points="240,268 760,268 958,538 958,572 42,572 42,538"
          fill="url(#mab-board-rim)"
          stroke="#1c1510"
          strokeWidth="3.5"
        />
        <polygon
          points="42,538 958,538 958,554 42,554"
          fill="#5c4635"
          opacity="0.65"
        />

        {/* Perspective 6x6 Painted Chessboard */}
        <g>
          {tiles.map((t) => {
            const fill = t.isPlayerSide
              ? t.isAlt
                ? '#396f5f'
                : '#2e5d4f'
              : t.isAlt
                ? '#78443b'
                : '#643730';
            return (
              <polygon
                key={t.key}
                points={t.points}
                fill={fill}
                stroke="#1d1814"
                strokeWidth="1.6"
                opacity="0.94"
              />
            );
          })}

          {/* Crisp Dividing Battle Line in Center */}
          <line
            x1="500"
            y1="278"
            x2="500"
            y2="528"
            stroke="#fbbf24"
            strokeWidth="3"
            strokeDasharray="10 7"
            opacity="0.62"
          />

          {/* Glowing Center Rune Circle */}
          <ellipse
            cx="500"
            cy="392"
            rx="68"
            ry="26"
            fill="none"
            stroke="#fde68a"
            strokeWidth="2.5"
            opacity="0.58"
          />
          <ellipse
            cx="500"
            cy="392"
            rx="42"
            ry="16"
            fill="url(#mab-clash-orb)"
            opacity="0.28"
            className="mab-pulse"
          />
        </g>

        {/* Battle Projectile Arcs & Clash Energy */}
        <g fill="none" strokeLinecap="round">
          <path
            d="M210 315 Q380 185 605 322"
            stroke="#5eead4"
            strokeWidth="3.5"
            strokeDasharray="24 44"
            className="mab-shot"
            opacity="0.88"
          />
          <path
            d="M782 292 Q595 162 372 342"
            stroke="#fb923c"
            strokeWidth="3.5"
            strokeDasharray="24 48"
            className="mab-shot-rev"
            opacity="0.88"
          />
          <path
            d="M250 385 Q420 278 585 376"
            stroke="#fde047"
            strokeWidth="3"
            strokeDasharray="18 36"
            className="mab-shot"
            opacity="0.8"
          />
        </g>

        {/* Mid-Board Clash Impact Rings */}
        <g transform="translate(500 370)">
          <ellipse
            cx="0"
            cy="0"
            rx="44"
            ry="20"
            fill="none"
            stroke="#fef08a"
            strokeWidth="3"
            className="mab-ring"
          />
          <circle
            cx="0"
            cy="-16"
            r="10"
            fill="#fef08a"
            opacity="0.85"
            filter="url(#mab-soft-glow)"
            className="mab-pulse"
          />
        </g>

        {/* Floating Golden Embers / Fireflies */}
        {[
          { x: 140, y: 420, r: 3, c: '#5eead4', d: '0s' },
          { x: 280, y: 260, r: 2.5, c: '#fde68a', d: '0.8s' },
          { x: 390, y: 310, r: 2.2, c: '#99f6e4', d: '1.5s' },
          { x: 520, y: 220, r: 3.4, c: '#fbbf24', d: '0.4s' },
          { x: 650, y: 280, r: 2.6, c: '#fdba74', d: '1.1s' },
          { x: 790, y: 360, r: 3, c: '#fb923c', d: '0.2s' },
          { x: 870, y: 245, r: 2.4, c: '#fde68a', d: '1.9s' },
          { x: 335, y: 465, r: 2.8, c: '#5eead4', d: '1.3s' },
          { x: 695, y: 455, r: 2.8, c: '#fbbf24', d: '0.7s' },
        ].map((m, idx) => (
          <circle
            key={idx}
            cx={m.x}
            cy={m.y}
            r={m.r}
            fill={m.c}
            opacity="0.75"
            className="mab-ember"
            style={{ animationDelay: m.d }}
          />
        ))}
      </svg>

      {/* Positioned Real In-Game Cel-Shaded Heroes & Towers Clashing on Both Flanks */}
      <div className="absolute inset-0 overflow-hidden">
        {/* Left Allied Flank */}
        <div className="hidden sm:flex absolute left-[3%] lg:left-[6%] bottom-[16%] lg:bottom-[18%] flex-col items-center mab-bob-slow opacity-95">
          <SpecialUnitVector kind="archer_tower" team="player" size={108} className="w-20 h-20 lg:w-28 lg:h-28 drop-shadow-[0_10px_14px_rgba(0,0,0,0.45)]" />
          <div className="w-16 h-3 -mt-2 rounded-full bg-black/45 blur-[2px]" />
        </div>

        <div className="absolute left-[4%] sm:left-[12%] lg:left-[15%] bottom-[9%] sm:bottom-[12%] lg:bottom-[13%] flex flex-col items-center mab-bob opacity-95">
          <MiniChessHeroVector heroId="gorilla" team="player" size={96} className="w-16 h-16 sm:w-20 sm:h-20 lg:w-24 lg:h-24 drop-shadow-[0_10px_14px_rgba(0,0,0,0.45)]" />
          <div className="w-14 h-3 -mt-1.5 rounded-full bg-black/45 blur-[2px]" />
        </div>

        <div className="absolute left-[18%] sm:left-[20%] lg:left-[23%] bottom-[26%] sm:bottom-[30%] flex flex-col items-center mab-float opacity-90">
          <MiniChessHeroVector heroId="phoenix" team="player" size={88} className="w-14 h-14 sm:w-18 sm:h-18 lg:w-22 lg:h-22 drop-shadow-[0_12px_18px_rgba(251,146,60,0.4)]" />
          <div className="w-12 h-2.5 mt-1 rounded-full bg-black/35 blur-[2px]" />
        </div>

        <div className="hidden md:flex absolute left-[24%] lg:left-[27%] bottom-[7%] flex-col items-center mab-bob-delay opacity-90">
          <MiniChessHeroVector heroId="salamander" team="player" size={76} className="w-16 h-16 lg:w-20 lg:h-20 drop-shadow-[0_8px_12px_rgba(0,0,0,0.45)]" />
          <div className="w-12 h-2.5 -mt-1 rounded-full bg-black/40 blur-[2px]" />
        </div>

        {/* Right Enemy Flank */}
        <div className="hidden sm:flex absolute right-[3%] lg:right-[6%] bottom-[16%] lg:bottom-[18%] flex-col items-center mab-bob-slow opacity-95">
          <SpecialUnitVector kind="archer_tower" team="bot" size={108} className="w-20 h-20 lg:w-28 lg:h-28 drop-shadow-[0_10px_14px_rgba(0,0,0,0.45)]" />
          <div className="w-16 h-3 -mt-2 rounded-full bg-black/45 blur-[2px]" />
        </div>

        <div className="absolute right-[4%] sm:right-[11%] lg:right-[14%] bottom-[8%] sm:bottom-[11%] lg:bottom-[12%] flex flex-col items-center mab-bob-delay opacity-95">
          <SpecialUnitVector kind="creep_boss" team="bot" size={104} className="w-16 h-16 sm:w-22 sm:h-22 lg:w-26 lg:h-26 drop-shadow-[0_12px_18px_rgba(185,28,28,0.4)]" />
          <div className="w-16 h-3 -mt-1.5 rounded-full bg-black/50 blur-[2px]" />
        </div>

        <div className="absolute right-[18%] sm:right-[21%] lg:right-[24%] bottom-[27%] sm:bottom-[31%] flex flex-col items-center mab-float-delay opacity-90">
          <MiniChessHeroVector heroId="drake" team="bot" size={88} className="w-14 h-14 sm:w-18 sm:h-18 lg:w-22 lg:h-22 drop-shadow-[0_12px_18px_rgba(249,115,22,0.4)]" />
          <div className="w-12 h-2.5 mt-1 rounded-full bg-black/35 blur-[2px]" />
        </div>

        <div className="hidden md:flex absolute right-[25%] lg:right-[28%] bottom-[7%] flex-col items-center mab-bob opacity-90">
          <MiniChessHeroVector heroId="wolf" team="bot" size={76} className="w-16 h-16 lg:w-20 lg:h-20 drop-shadow-[0_8px_12px_rgba(0,0,0,0.45)]" />
          <div className="w-12 h-2.5 -mt-1 rounded-full bg-black/40 blur-[2px]" />
        </div>
      </div>

      {/* Balanced Soft Vignette so Mode Select Cards Remain Ultra-Readable */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(20, 26, 23, 0.18) 0%, rgba(18, 22, 19, 0.42) 64%, rgba(10, 14, 12, 0.72) 100%)',
        }}
      />
    </div>
  );
};
