import React from 'react';
import type { CommanderId } from './types';

interface CommanderCardSceneProps {
  commanderId: CommanderId;
  isSelected: boolean;
}

/**
 * Hand-painted 2.5D inline SVG passive-skill backdrop rendered inside each
 * Commander card on the Commander Select screen.
 */
export const CommanderCardScene: React.FC<CommanderCardSceneProps> = ({
  commanderId,
  isSelected,
}) => {
  const sceneOpacity = isSelected ? 'opacity-95' : 'opacity-80 group-hover:opacity-95';

  if (commanderId === 'brave') {
    return (
      <div
        aria-hidden="true"
        className={`absolute inset-0 pointer-events-none overflow-hidden transition-opacity ${sceneOpacity}`}
      >
        <svg viewBox="0 0 240 220" preserveAspectRatio="xMidYMid slice" className="w-full h-full block">
          <defs>
            <linearGradient id="cmd-brave-sky" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fff1f2" />
              <stop offset="48%" stopColor="#fecaca" />
              <stop offset="100%" stopColor="#dc2626" stopOpacity="0.88" />
            </linearGradient>
            <radialGradient id="cmd-brave-glow" cx="78%" cy="74%" r="55%">
              <stop offset="0%" stopColor="#fef08a" stopOpacity="0.8" />
              <stop offset="50%" stopColor="#f97316" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#991b1b" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="240" height="220" fill="url(#cmd-brave-sky)" />
          <circle cx="190" cy="166" r="110" fill="url(#cmd-brave-glow)" className="mab-pulse" />

          {/* Diagonal speed streaks for Attack Speed */}
          <g stroke="#ef4444" strokeLinecap="round" opacity="0.34">
            <line x1="120" y1="18" x2="235" y2="-10" strokeWidth="4" />
            <line x1="100" y1="54" x2="242" y2="14" strokeWidth="3" />
            <line x1="138" y1="90" x2="245" y2="58" strokeWidth="5" />
            <line x1="115" y1="128" x2="240" y2="92" strokeWidth="2.5" />
          </g>

          {/* Rugged crimson battlefield ridge */}
          <path d="M0 182 L48 156 L92 174 L145 142 L198 164 L240 138 L240 220 L0 220 Z" fill="#991b1b" opacity="0.28" />
          <path d="M0 198 L65 178 L128 194 L188 168 L240 184 L240 220 L0 220 Z" fill="#7f1d1d" opacity="0.38" />

          {/* Crossed War Blades & Slash Arc */}
          <g transform="translate(178 156)">
            <path d="M-38 22 Q0 -34 46 -18" fill="none" stroke="#fef08a" strokeWidth="5" strokeLinecap="round" opacity="0.88" className="mab-shot" strokeDasharray="34 42" />
            <g transform="rotate(-38)">
              <rect x="-4" y="-44" width="8" height="58" rx="3" fill="#f8fafc" stroke="#7f1d1d" strokeWidth="2" />
              <polygon points="-4,-44 0,-56 4,-44" fill="#fff" stroke="#7f1d1d" strokeWidth="2" />
              <rect x="-14" y="10" width="28" height="6" rx="2" fill="#f59e0b" stroke="#7f1d1d" strokeWidth="1.5" />
              <rect x="-3" y="16" width="6" height="14" rx="2" fill="#7c2d12" />
            </g>
            <g transform="rotate(34)">
              <rect x="-4" y="-40" width="8" height="54" rx="3" fill="#fee2e2" stroke="#7f1d1d" strokeWidth="2" />
              <polygon points="-4,-40 0,-52 4,-40" fill="#fff7ed" stroke="#7f1d1d" strokeWidth="2" />
              <rect x="-13" y="10" width="26" height="6" rx="2" fill="#fbbf24" stroke="#7f1d1d" strokeWidth="1.5" />
              <rect x="-3" y="16" width="6" height="13" rx="2" fill="#7c2d12" />
            </g>
          </g>

          {/* Rising battle embers */}
          <circle cx="136" cy="148" r="3" fill="#fde047" className="mab-ember" />
          <circle cx="206" cy="108" r="2.6" fill="#fb923c" className="mab-ember" style={{ animationDelay: '0.8s' }} />
          <circle cx="164" cy="96" r="2.2" fill="#fef08a" className="mab-ember" style={{ animationDelay: '1.4s' }} />
          <circle cx="222" cy="158" r="3" fill="#fef08a" className="mab-ember" style={{ animationDelay: '0.4s' }} />
        </svg>
        <div className="absolute inset-0 bg-gradient-to-b from-[#fffaf8]/85 via-[#fff4f2]/62 to-transparent" />
      </div>
    );
  }

  if (commanderId === 'lovely') {
    return (
      <div
        aria-hidden="true"
        className={`absolute inset-0 pointer-events-none overflow-hidden transition-opacity ${sceneOpacity}`}
      >
        <svg viewBox="0 0 240 220" preserveAspectRatio="xMidYMid slice" className="w-full h-full block">
          <defs>
            <linearGradient id="cmd-lovely-sky" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fdf2f8" />
              <stop offset="52%" stopColor="#fbcfe8" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.62" />
            </linearGradient>
            <radialGradient id="cmd-lovely-glow" cx="76%" cy="72%" r="54%">
              <stop offset="0%" stopColor="#fef08a" stopOpacity="0.95" />
              <stop offset="55%" stopColor="#f472b6" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#db2777" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="240" height="220" fill="url(#cmd-lovely-sky)" />
          <circle cx="182" cy="158" r="108" fill="url(#cmd-lovely-glow)" className="mab-pulse" />

          {/* Sunburst Royal Rays */}
          <g fill="#fde68a" opacity="0.35">
            <polygon points="182,158 100,0 132,0" />
            <polygon points="182,158 175,0 206,0" />
            <polygon points="182,158 240,36 240,76" />
          </g>

          {/* Soft golden treasury mounds */}
          <path d="M0 190 Q70 166 135 186 Q190 158 240 176 L240 220 L0 220 Z" fill="#db2777" opacity="0.18" />
          <path d="M88 220 Q168 156 240 184 L240 220 Z" fill="#f59e0b" opacity="0.45" />

          {/* Floating Golden Crown */}
          <g transform="translate(178 148)" className="mab-float">
            <path
              d="M-34 18 L-40 -14 L-16 2 L0 -26 L16 2 L40 -14 L34 18 Z"
              fill="#fbbf24"
              stroke="#92400e"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <rect x="-34" y="14" width="68" height="10" rx="4" fill="#f59e0b" stroke="#92400e" strokeWidth="2" />
            <circle cx="0" cy="-26" r="4.5" fill="#ec4899" stroke="#831843" strokeWidth="1.5" />
            <circle cx="-18" cy="19" r="3" fill="#fef08a" />
            <circle cx="0" cy="19" r="3.5" fill="#ec4899" />
            <circle cx="18" cy="19" r="3" fill="#fef08a" />
          </g>

          {/* Cascading Gold Coins */}
          {[
            { x: 126, y: 178, r: 9, d: '0.2s' },
            { x: 148, y: 194, r: 10, d: '0.9s' },
            { x: 212, y: 186, r: 9.5, d: '0.5s' },
            { x: 142, y: 112, r: 6.5, d: '1.1s' },
            { x: 216, y: 106, r: 7, d: '1.6s' },
          ].map((c, i) => (
            <g key={i} className="mab-ember" style={{ animationDelay: c.d }}>
              <circle cx={c.x} cy={c.y} r={c.r} fill="#fbbf24" stroke="#92400e" strokeWidth="1.8" />
              <circle cx={c.x - 1.5} cy={c.y - 1.5} r={c.r * 0.45} fill="#fef9c3" opacity="0.85" />
            </g>
          ))}

          {/* Sparkles & Rose Petals */}
          <path d="M118 82 L121 74 L124 82 L132 85 L124 88 L121 96 L118 88 L110 85 Z" fill="#f472b6" opacity="0.7" className="mab-pulse" />
          <path d="M214 66 L216 60 L218 66 L224 68 L218 70 L216 76 L214 70 L208 68 Z" fill="#f59e0b" opacity="0.8" className="mab-pulse" />
        </svg>
        <div className="absolute inset-0 bg-gradient-to-b from-[#fff9fc]/85 via-[#fdf0f6]/60 to-transparent" />
      </div>
    );
  }

  if (commanderId === 'genius') {
    return (
      <div
        aria-hidden="true"
        className={`absolute inset-0 pointer-events-none overflow-hidden transition-opacity ${sceneOpacity}`}
      >
        <svg viewBox="0 0 240 220" preserveAspectRatio="xMidYMid slice" className="w-full h-full block">
          <defs>
            <linearGradient id="cmd-genius-sky" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f5f3ff" />
              <stop offset="48%" stopColor="#ddd6fe" />
              <stop offset="100%" stopColor="#6d28d9" stopOpacity="0.86" />
            </linearGradient>
            <radialGradient id="cmd-genius-glow" cx="76%" cy="68%" r="52%">
              <stop offset="0%" stopColor="#e9d5ff" stopOpacity="0.95" />
              <stop offset="50%" stopColor="#8b5cf6" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#4c1d95" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="240" height="220" fill="url(#cmd-genius-sky)" />
          <circle cx="182" cy="148" r="105" fill="url(#cmd-genius-glow)" className="mab-pulse" />

          {/* Arcane Geometric Magic Circle */}
          <g transform="translate(182 152)" opacity="0.72">
            <ellipse cx="0" cy="0" rx="56" ry="26" fill="none" stroke="#7c3aed" strokeWidth="2" strokeDasharray="8 5" />
            <ellipse cx="0" cy="0" rx="40" ry="18" fill="none" stroke="#c4b5fd" strokeWidth="1.6" />
            <circle cx="0" cy="0" r="38" fill="none" stroke="#a78bfa" strokeWidth="1.4" opacity="0.55" className="mab-ring" />
          </g>

          {/* Arcane Energy Arcs */}
          <path d="M98 118 Q138 92 178 134" fill="none" stroke="#a855f7" strokeWidth="2.8" strokeDasharray="16 26" className="mab-shot" opacity="0.82" />
          <path d="M186 134 Q212 96 238 118" fill="none" stroke="#fde047" strokeWidth="2.4" strokeDasharray="14 22" className="mab-shot-rev" opacity="0.82" />

          {/* Floating Arcane Crystal Core */}
          <g transform="translate(182 138)" className="mab-float">
            <polygon points="0,-42 22,-8 0,34 -22,-8" fill="#8b5cf6" stroke="#3b0764" strokeWidth="2.2" />
            <polygon points="0,-42 22,-8 0,-2" fill="#ddd6fe" opacity="0.92" />
            <polygon points="0,-42 -22,-8 0,-2" fill="#a78bfa" opacity="0.9" />
            <polygon points="0,-2 22,-8 0,34" fill="#6d28d9" opacity="0.9" />
            <polygon points="0,-2 -22,-8 0,34" fill="#c4b5fd" opacity="0.72" />
          </g>

          {/* Subtle Starting Gold Coin Gleam */}
          <g transform="translate(128 178)" className="mab-bob-delay">
            <circle cx="0" cy="0" r="10" fill="#fbbf24" stroke="#92400e" strokeWidth="1.8" />
            <circle cx="-2" cy="-2" r="4" fill="#fef9c3" opacity="0.8" />
          </g>

          {/* Stardust motes */}
          <circle cx="144" cy="96" r="2.6" fill="#fef08a" className="mab-ember" />
          <circle cx="218" cy="84" r="2.4" fill="#e9d5ff" className="mab-ember" style={{ animationDelay: '0.9s' }} />
          <circle cx="156" cy="184" r="2.2" fill="#c4b5fd" className="mab-ember" style={{ animationDelay: '1.5s' }} />
        </svg>
        <div className="absolute inset-0 bg-gradient-to-b from-[#fbfaff]/85 via-[#f2edff]/60 to-transparent" />
      </div>
    );
  }

  // Hardy — Iron Bastion (+16% HP & +90 Battle Shield)
  return (
    <div
      aria-hidden="true"
      className={`absolute inset-0 pointer-events-none overflow-hidden transition-opacity ${sceneOpacity}`}
    >
      <svg viewBox="0 0 240 220" preserveAspectRatio="xMidYMid slice" className="w-full h-full block">
        <defs>
          <linearGradient id="cmd-hardy-sky" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f0fdfa" />
            <stop offset="50%" stopColor="#99f6e4" />
            <stop offset="100%" stopColor="#0f766e" stopOpacity="0.88" />
          </linearGradient>
          <radialGradient id="cmd-hardy-glow" cx="76%" cy="70%" r="54%">
            <stop offset="0%" stopColor="#ccfbf1" stopOpacity="0.92" />
            <stop offset="52%" stopColor="#14b8a6" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#115e59" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="240" height="220" fill="url(#cmd-hardy-sky)" />
        <circle cx="182" cy="154" r="108" fill="url(#cmd-hardy-glow)" className="mab-pulse" />

        {/* Stone Fortress Battlements Silhouette */}
        <path
          d="M0 176 H26 V164 H44 V176 H66 V160 H84 V176 H112 V220 H0 Z"
          fill="#115e59"
          opacity="0.22"
        />
        <path
          d="M120 182 H148 V162 H166 V174 H196 V158 H216 V172 H240 V220 H120 Z"
          fill="#0f766e"
          opacity="0.34"
        />

        {/* Expanding Aegis Energy Dome */}
        <path
          d="M120 212 A66 66 0 0 1 244 212"
          fill="none"
          stroke="#5eead4"
          strokeWidth="3"
          opacity="0.72"
          className="mab-pulse"
        />

        {/* Iron Bastion Great Shield */}
        <g transform="translate(182 152)" className="mab-bob-slow">
          <path
            d="M0 -42 L34 -26 L30 14 Q22 38 0 48 Q-22 38 -30 14 L-34 -26 Z"
            fill="#0d9488"
            stroke="#134e4a"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path
            d="M0 -34 L26 -21 L23 11 Q16 30 0 38 Q-16 30 -23 11 L-26 -21 Z"
            fill="#14b8a6"
            opacity="0.92"
          />
          <path d="M0 -34 L0 38" stroke="#ccfbf1" strokeWidth="3" opacity="0.65" />
          <path d="M-24 -6 L24 -6" stroke="#ccfbf1" strokeWidth="3" opacity="0.55" />
          {/* Vitality Cross / Crest */}
          <path
            d="M-5 -18 H5 V-9 H14 V1 H5 V10 H-5 V1 H-14 V-9 H-5 Z"
            fill="#f0fdfa"
            stroke="#0f766e"
            strokeWidth="1.5"
          />
        </g>

        {/* Rising Vitality HP Motes */}
        <g fill="#10b981" opacity="0.82" className="mab-ember">
          <rect x="132" y="138" width="4" height="12" rx="1" />
          <rect x="128" y="142" width="12" height="4" rx="1" />
        </g>
        <circle cx="218" cy="112" r="2.8" fill="#99f6e4" className="mab-ember" style={{ animationDelay: '0.8s' }} />
        <circle cx="152" cy="96" r="2.4" fill="#ccfbf1" className="mab-ember" style={{ animationDelay: '1.3s' }} />
      </svg>
      <div className="absolute inset-0 bg-gradient-to-b from-[#f6fffd]/85 via-[#ebfbf7]/60 to-transparent" />
    </div>
  );
};
