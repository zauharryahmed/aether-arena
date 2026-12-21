import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  drawCommanderSprite,
  getCommanderSpriteCacheGeneration,
  getCommanderSpriteEntry,
  isCommanderSpriteReady,
  loadCommanderSprite,
  registerCommanderCacheResetListener,
  subscribeCommanderSprite,
} from './commanderSpriteCache';
import type { CommanderId } from './types';

interface CommanderCardSceneProps {
  commanderId: CommanderId;
  isSelected: boolean;
}

const CARD_THEME: Record<
  CommanderId,
  { bg: string; glow: string; ring: string; accent: string }
> = {
  brave: {
    bg: 'linear-gradient(155deg, #fff5f5 0%, #fecaca 44%, #7f1d1d 100%)',
    glow: 'radial-gradient(circle at 56% 38%, rgba(254,240,138,0.88) 0%, rgba(249,115,22,0.42) 44%, rgba(220,38,38,0) 72%)',
    ring: 'rgba(254, 202, 202, 0.55)',
    accent: '#ef4444',
  },
  lovely: {
    bg: 'linear-gradient(155deg, #fff5fa 0%, #fbcfe8 44%, #831843 100%)',
    glow: 'radial-gradient(circle at 56% 38%, rgba(254,240,138,0.88) 0%, rgba(244,114,182,0.42) 44%, rgba(219,39,119,0) 72%)',
    ring: 'rgba(251, 207, 232, 0.55)',
    accent: '#ec4899',
  },
  genius: {
    bg: 'linear-gradient(155deg, #f5f3ff 0%, #ddd6fe 44%, #3b0764 100%)',
    glow: 'radial-gradient(circle at 56% 38%, rgba(186,230,253,0.86) 0%, rgba(139,92,246,0.42) 44%, rgba(91,33,182,0) 72%)',
    ring: 'rgba(221, 214, 254, 0.55)',
    accent: '#8b5cf6',
  },
  hardy: {
    bg: 'linear-gradient(155deg, #f0fdfa 0%, #99f6e4 44%, #134e4a 100%)',
    glow: 'radial-gradient(circle at 56% 38%, rgba(204,251,241,0.88) 0%, rgba(20,184,166,0.42) 44%, rgba(15,118,110,0) 72%)',
    ring: 'rgba(153, 246, 228, 0.55)',
    accent: '#14b8a6',
  },
};

/**
 * Hand-painted 2.5D Commander & Passive-Skill Aura scene rendered inside each
 * Commander card on the Commander Select screen. Places the Commander sprite
 * strictly in the upper visual stage above the bottom dark scrim so passive
 * copy never collides with the character, and preserves canvas state across
 * selection transitions without unmounting.
 */
export const CommanderCardScene: React.FC<CommanderCardSceneProps> = ({
  commanderId,
  isSelected,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [spriteTick, setSpriteTick] = useState(0);

  useEffect(() => {
    const entry = getCommanderSpriteEntry(commanderId);
    if (entry.status === 'idle') {
      loadCommanderSprite(commanderId);
    }
    const unsubSprite = subscribeCommanderSprite((loadedId) => {
      if (loadedId === commanderId) {
        setSpriteTick((t) => t + 1);
      }
    });
    const unsubReset = registerCommanderCacheResetListener(() => {
      loadCommanderSprite(commanderId);
      setSpriteTick((t) => t + 1);
    });
    return () => {
      unsubSprite();
      unsubReset();
    };
  }, [commanderId]);

  const cacheGeneration = getCommanderSpriteCacheGeneration();
  const isReady = isCommanderSpriteReady(commanderId);

  useLayoutEffect(() => {
    if (!isReady) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const pixelSize = 360;
    if (canvas.width !== pixelSize || canvas.height !== pixelSize) {
      canvas.width = pixelSize;
      canvas.height = pixelSize;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    drawCommanderSprite(ctx, commanderId, pixelSize, {
      headroomRatio: 0.1,
      framing: 'full',
    });
  }, [commanderId, isReady, isSelected, spriteTick, cacheGeneration]);

  const sceneOpacity = isSelected
    ? 'opacity-100'
    : 'opacity-92 group-hover:opacity-100';

  if (isReady) {
    const theme = CARD_THEME[commanderId];
    return (
      <div
        aria-hidden="true"
        className={`absolute inset-0 pointer-events-none overflow-hidden transition-opacity ${sceneOpacity}`}
      >
        {/* Base painted sky & radial aura behind Commander */}
        <div className="absolute inset-0 z-0" style={{ background: theme.bg }} />
        <div className="absolute inset-0 z-0" style={{ background: theme.glow }} />

        {/* Upper Visual Stage: strictly positioned above bottom description dock */}
        <div className="absolute left-[10%] right-[4%] top-[4%] bottom-[44%] sm:bottom-[42%] [@media(max-height:520px)]:bottom-[46%] z-[4] flex items-end justify-center">
          {/* Decorative aura ring under character feet */}
          <div
            className="absolute bottom-[2%] left-1/2 -translate-x-1/2 w-[66%] h-[16%] rounded-full border-2 shadow-[0_0_16px_rgba(255,255,255,0.35)]"
            style={{
              borderColor: theme.ring,
              background:
                'radial-gradient(ellipse at center, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0) 75%)',
            }}
          />
          {/* Outer wrapper handles hover lift; inner wrapper preserves canvas across select toggle */}
          <div className="w-full h-full flex items-end justify-center ssm-cmd-hover-lift">
            <div
              className={`w-full h-full flex items-end justify-center ${
                isSelected ? 'ssm-cmd-selected' : 'ssm-cmd-idle'
              }`}
            >
              <canvas
                ref={canvasRef}
                width={360}
                height={360}
                className="w-full h-full object-contain object-bottom drop-shadow-[0_6px_12px_rgba(22,16,12,0.36)]"
              />
            </div>
          </div>
        </div>

        {/* Bottom dark gradient scrim behind description dock (z-10) */}
        <div
          className="absolute inset-x-0 bottom-0 h-[54%] sm:h-[52%] [@media(max-height:520px)]:h-[56%] z-10"
          style={{
            background:
              'linear-gradient(to top, rgba(20,16,12,0.96) 0%, rgba(24,19,15,0.92) 64%, rgba(24,19,15,0.52) 86%, rgba(24,19,15,0) 100%)',
          }}
        />
      </div>
    );
  }

  const ink = '#1E1813';
  const skin = '#FFE4CC';

  if (commanderId === 'brave') {
    return (
      <div
        aria-hidden="true"
        className={`absolute inset-0 pointer-events-none overflow-hidden transition-opacity ${sceneOpacity}`}
      >
        <div className="absolute inset-0 z-0" style={{ background: CARD_THEME.brave.bg }} />
        <svg
          viewBox="0 0 240 220"
          preserveAspectRatio="xMaxYMid meet"
          className="absolute inset-x-0 top-0 h-[62%] w-full block z-[4]"
        >
          <defs>
            <linearGradient id="cmd-brave-sky" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fff5f5" />
              <stop offset="50%" stopColor="#fecaca" />
              <stop offset="100%" stopColor="#dc2626" stopOpacity="0.88" />
            </linearGradient>
            <radialGradient id="cmd-brave-glow" cx="76%" cy="74%" r="54%">
              <stop offset="0%" stopColor="#fef08a" stopOpacity="0.85" />
              <stop offset="50%" stopColor="#f97316" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#991b1b" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="240" height="220" fill="url(#cmd-brave-sky)" />
          <circle cx="184" cy="164" r="105" fill="url(#cmd-brave-glow)" className="mab-pulse" />

          {/* Attack Tempo Speed Streaks */}
          <g stroke="#ef4444" strokeLinecap="round" opacity="0.34">
            <line x1="112" y1="24" x2="236" y2="-8" strokeWidth="4" />
            <line x1="94" y1="62" x2="244" y2="20" strokeWidth="3" />
            <line x1="128" y1="98" x2="244" y2="62" strokeWidth="5" />
            <line x1="110" y1="136" x2="242" y2="102" strokeWidth="2.8" />
          </g>

          {/* Battlefield ridge */}
          <path d="M0 188 L56 164 L118 182 L176 154 L240 172 L240 220 L0 220 Z" fill="#991b1b" opacity="0.28" />

          {/* Chibi Brave Character (Big head, fierce grin, small blade, tempo slash) */}
          <g transform="translate(182 152)">
            {/* Contact shadow */}
            <ellipse cx="0" cy="54" rx="28" ry="6.5" fill={ink} fillOpacity="0.24" />
            {/* Attack tempo slash trail */}
            <path
              d="M-38 20 Q4 -30 48 -14"
              fill="none"
              stroke="#fef08a"
              strokeWidth="5"
              strokeLinecap="round"
              opacity="0.9"
              className="mab-shot"
              strokeDasharray="34 42"
            />
            <g className="mab-bob-slow">
              {/* Fluttering red scarf */}
              <path
                d="M-10 8 Q-32 4 -40 16 Q-26 22 -12 18 Z"
                fill="#B91C1C"
                stroke={ink}
                strokeWidth="2"
                strokeLinejoin="round"
              />
              {/* Compact chibi armor body */}
              <path
                d="M-13 10 L13 10 L16 38 L-16 38 Z"
                fill="#DC2626"
                stroke={ink}
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              <path d="M-8 12 L0 21 L8 12" fill="none" stroke="#FACC15" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
              {/* Boots */}
              <rect x="-12" y="38" width="9" height="12" rx="3.5" fill="#451A03" stroke={ink} strokeWidth="2.1" />
              <rect x="3" y="38" width="9" height="12" rx="3.5" fill="#451A03" stroke={ink} strokeWidth="2.1" />
              {/* Belt */}
              <rect x="-15" y="29" width="30" height="5" rx="2" fill="#78350F" stroke={ink} strokeWidth="1.8" />
              <rect x="-3.5" y="28.5" width="7" height="6" rx="1.5" fill="#FBBF24" stroke={ink} strokeWidth="1.5" />

              {/* Big Chibi Head */}
              <path
                d="M-24 -18 L-28 -33 L-15 -28 L-8 -44 L1 -33 L12 -45 L16 -30 L28 -34 L24 -17 Z"
                fill="#EF4444"
                stroke={ink}
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              <ellipse cx="0" cy="-12" rx="22" ry="20" fill={skin} stroke={ink} strokeWidth="2.4" />
              {/* Warrior headband */}
              <path
                d="M-21 -22 Q0 -29 21 -22 L20 -16 Q0 -22 -20 -16 Z"
                fill="#991B1B"
                stroke={ink}
                strokeWidth="2"
              />
              <circle cx="0" cy="-22" r="4.2" fill="#FDE047" stroke={ink} strokeWidth="1.5" />
              {/* Aggressive slanted brows & fierce eyes */}
              <path d="M-13 -14.5 L-4.5 -10.8 M13 -14.5 L4.5 -10.8" stroke={ink} strokeWidth="2.5" strokeLinecap="round" />
              <ellipse cx="-8.5" cy="-8.5" rx="3.2" ry="3.8" fill={ink} />
              <ellipse cx="8.5" cy="-8.5" rx="3.2" ry="3.8" fill={ink} />
              <circle cx="-9.5" cy="-9.8" r="1.3" fill="#FEF08A" />
              <circle cx="7.5" cy="-9.8" r="1.3" fill="#FEF08A" />
              {/* Fierce grin */}
              <path d="M-6 -1 Q0 4.5 7 -1.5" fill="#FFFFFF" stroke={ink} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

              {/* Raised small war blade in hand */}
              <g transform="translate(26 4) rotate(24)">
                <path d="M-4 10 L-3.5 -24 L0 -32 L3.5 -24 L4 10 Z" fill="#F8FAFC" stroke={ink} strokeWidth="2.1" strokeLinejoin="round" />
                <path d="M0 -27 V8" stroke="#94A3B8" strokeWidth="1.6" strokeLinecap="round" />
                <rect x="-8" y="9" width="16" height="4.5" rx="1.8" fill="#F59E0B" stroke={ink} strokeWidth="1.7" />
                <rect x="-2.5" y="13.5" width="5" height="9" rx="1.5" fill="#7C2D12" stroke={ink} strokeWidth="1.6" />
              </g>
              <circle cx="20" cy="20" r="5" fill={skin} stroke={ink} strokeWidth="2" />
            </g>
          </g>

          {/* Rising embers */}
          <circle cx="134" cy="146" r="3" fill="#fde047" className="mab-ember" />
          <circle cx="212" cy="96" r="2.6" fill="#fb923c" className="mab-ember" style={{ animationDelay: '0.7s' }} />
          <circle cx="158" cy="88" r="2.2" fill="#fef08a" className="mab-ember" style={{ animationDelay: '1.3s' }} />
        </svg>
        <div
          className="absolute inset-x-0 bottom-0 h-[54%] sm:h-[52%] [@media(max-height:520px)]:h-[56%] z-10"
          style={{
            background:
              'linear-gradient(to top, rgba(20,16,12,0.96) 0%, rgba(24,19,15,0.92) 64%, rgba(24,19,15,0.52) 86%, rgba(24,19,15,0) 100%)',
          }}
        />
      </div>
    );
  }

  if (commanderId === 'lovely') {
    return (
      <div
        aria-hidden="true"
        className={`absolute inset-0 pointer-events-none overflow-hidden transition-opacity ${sceneOpacity}`}
      >
        <div className="absolute inset-0 z-0" style={{ background: CARD_THEME.lovely.bg }} />
        <svg
          viewBox="0 0 240 220"
          preserveAspectRatio="xMaxYMid meet"
          className="absolute inset-x-0 top-0 h-[62%] w-full block z-[4]"
        >
          <defs>
            <linearGradient id="cmd-lovely-sky" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fdf2f8" />
              <stop offset="52%" stopColor="#fbcfe8" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.68" />
            </linearGradient>
            <radialGradient id="cmd-lovely-glow" cx="76%" cy="72%" r="54%">
              <stop offset="0%" stopColor="#fef08a" stopOpacity="0.95" />
              <stop offset="55%" stopColor="#f472b6" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#db2777" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="240" height="220" fill="url(#cmd-lovely-sky)" />
          <circle cx="184" cy="158" r="108" fill="url(#cmd-lovely-glow)" className="mab-pulse" />

          {/* Sunburst economy rays */}
          <g fill="#fde68a" opacity="0.36">
            <polygon points="184,158 98,0 132,0" />
            <polygon points="184,158 175,0 206,0" />
            <polygon points="184,158 240,38 240,80" />
          </g>
          <path d="M90 220 Q168 164 240 186 L240 220 Z" fill="#f59e0b" opacity="0.4" />

          {/* Chibi Lovely Character (Big head, golden crown, warm cheerful smile, gold coins & stars) */}
          <g transform="translate(182 152)">
            <ellipse cx="0" cy="54" rx="28" ry="6.5" fill={ink} fillOpacity="0.22" />
            <g className="mab-bob-slow">
              {/* Back wavy rose hair */}
              <path
                d="M-24 -8 C-28 8 -20 20 -12 18 L12 18 C20 20 28 8 24 -8 Z"
                fill="#DB2777"
                stroke={ink}
                strokeWidth="2.2"
              />
              {/* Royal dress & gold collar */}
              <path
                d="M-12 10 L12 10 L20 39 L-20 39 Z"
                fill="#EC4899"
                stroke={ink}
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              <path d="M-11 11 Q0 20 11 11 L8 16 Q0 22 -8 16 Z" fill="#FDE68A" stroke={ink} strokeWidth="1.6" />
              {/* Shoes */}
              <ellipse cx="-7" cy="43" rx="5.5" ry="4" fill="#9D174D" stroke={ink} strokeWidth="1.9" />
              <ellipse cx="7" cy="43" rx="5.5" ry="4" fill="#9D174D" stroke={ink} strokeWidth="1.9" />

              {/* Big Chibi Head */}
              <ellipse cx="0" cy="-12" rx="21.5" ry="19.5" fill={skin} stroke={ink} strokeWidth="2.4" />
              {/* Rose bangs */}
              <path
                d="M-21.5 -14 C-19 -29 -9 -33 0 -33 C9 -33 19 -29 21.5 -14 C15 -22 7 -22 0 -18 C-7 -22 -15 -22 -21.5 -14 Z"
                fill="#F472B6"
                stroke={ink}
                strokeWidth="2.1"
                strokeLinejoin="round"
              />
              {/* Jeweled Golden Crown */}
              <g transform="translate(0 -32)">
                <path
                  d="M-13 5 L-15 -8 L-6 -1 L0 -12 L6 -1 L15 -8 L13 5 Z"
                  fill="#FBBF24"
                  stroke={ink}
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                <circle cx="0" cy="-2" r="2.6" fill="#EC4899" stroke={ink} strokeWidth="1.2" />
              </g>

              {/* Cheerful expression: happy brows, sparkling eyes, rosy blush */}
              <path d="M-12 -14.5 Q-8.5 -17.5 -5 -14.5 M5 -14.5 Q8.5 -17.5 12 -14.5" stroke={ink} strokeWidth="1.9" strokeLinecap="round" />
              <circle cx="-8.5" cy="-9" r="3.4" fill={ink} />
              <circle cx="8.5" cy="-9" r="3.4" fill={ink} />
              <circle cx="-9.5" cy="-10.3" r="1.4" fill="#FFFFFF" />
              <circle cx="7.5" cy="-10.3" r="1.4" fill="#FFFFFF" />
              <ellipse cx="-14" cy="-4.5" rx="3.4" ry="1.8" fill="#FB7185" opacity="0.72" />
              <ellipse cx="14" cy="-4.5" rx="3.4" ry="1.8" fill="#FB7185" opacity="0.72" />
              <path d="M-4.5 -2.5 Q0 2.5 4.5 -2.5" stroke={ink} strokeWidth="2" strokeLinecap="round" />

              {/* Raised hand tossing Gold Coin */}
              <circle cx="-21" cy="14" r="4.5" fill={skin} stroke={ink} strokeWidth="1.9" />
              <circle cx="22" cy="12" r="4.5" fill={skin} stroke={ink} strokeWidth="1.9" />
            </g>
          </g>

          {/* Floating Gold Coins & Stars (Early-Round Economy Aura) */}
          {[
            { x: 140, y: 174, r: 9.5, d: '0.2s' },
            { x: 218, y: 136, r: 9, d: '0.7s' },
            { x: 222, y: 190, r: 10, d: '0.4s' },
          ].map((c, i) => (
            <g key={i} className="mab-ember" style={{ animationDelay: c.d }}>
              <circle cx={c.x} cy={c.y} r={c.r} fill="#fbbf24" stroke={ink} strokeWidth="2" />
              <circle cx={c.x} cy={c.y} r={c.r * 0.56} fill="#fef08a" stroke="#b45309" strokeWidth="1.1" />
            </g>
          ))}
          <path d="M134 114 L137 105 L140 114 L149 117 L140 120 L137 129 L134 120 L125 117 Z" fill="#FBBF24" stroke={ink} strokeWidth="1.2" className="mab-pulse" />
          <path d="M214 82 L216.5 75 L219 82 L226 84.5 L219 87 L216.5 94 L214 87 L207 84.5 Z" fill="#F472B6" stroke={ink} strokeWidth="1" className="mab-pulse" />
        </svg>
        <div
          className="absolute inset-x-0 bottom-0 h-[54%] sm:h-[52%] [@media(max-height:520px)]:h-[56%] z-10"
          style={{
            background:
              'linear-gradient(to top, rgba(20,16,12,0.96) 0%, rgba(24,19,15,0.92) 64%, rgba(24,19,15,0.52) 86%, rgba(24,19,15,0) 100%)',
          }}
        />
      </div>
    );
  }

  if (commanderId === 'genius') {
    return (
      <div
        aria-hidden="true"
        className={`absolute inset-0 pointer-events-none overflow-hidden transition-opacity ${sceneOpacity}`}
      >
        <div className="absolute inset-0 z-0" style={{ background: CARD_THEME.genius.bg }} />
        <svg
          viewBox="0 0 240 220"
          preserveAspectRatio="xMaxYMid meet"
          className="absolute inset-x-0 top-0 h-[62%] w-full block z-[4]"
        >
          <defs>
            <linearGradient id="cmd-genius-sky" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f5f3ff" />
              <stop offset="48%" stopColor="#ddd6fe" />
              <stop offset="100%" stopColor="#6d28d9" stopOpacity="0.88" />
            </linearGradient>
            <radialGradient id="cmd-genius-glow" cx="76%" cy="68%" r="54%">
              <stop offset="0%" stopColor="#e9d5ff" stopOpacity="0.95" />
              <stop offset="50%" stopColor="#8b5cf6" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#4c1d95" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="240" height="220" fill="url(#cmd-genius-sky)" />
          <circle cx="184" cy="150" r="106" fill="url(#cmd-genius-glow)" className="mab-pulse" />

          {/* Arcane Magic Rune Circle on floor */}
          <g transform="translate(182 198)" opacity="0.78">
            <ellipse cx="0" cy="0" rx="52" ry="15" fill="none" stroke="#7c3aed" strokeWidth="2.2" strokeDasharray="7 4" />
            <ellipse cx="0" cy="0" rx="34" ry="9.5" fill="none" stroke="#fde047" strokeWidth="1.6" />
          </g>

          {/* Skill Burst Energy Arcs */}
          <path d="M122 128 Q154 98 182 134" fill="none" stroke="#a855f7" strokeWidth="2.8" strokeDasharray="14 22" className="mab-shot" opacity="0.85" />
          <path d="M186 130 Q216 96 238 122" fill="none" stroke="#fde047" strokeWidth="2.5" strokeDasharray="14 20" className="mab-shot-rev" opacity="0.85" />

          {/* Chibi Genius Character (Big head, sharp clever expression, arcane glasses, floating mana crystal) */}
          <g transform="translate(182 152)">
            <ellipse cx="0" cy="52" rx="26" ry="6" fill={ink} fillOpacity="0.24" />
            <g className="mab-bob-slow">
              {/* Scholar-Mage Cloak */}
              <path
                d="M-13 10 L13 10 L19 39 L-19 39 Z"
                fill="#5B21B6"
                stroke={ink}
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
              {/* High gold-trimmed arcane collar */}
              <path d="M-16 6 L-12 18 L0 12 L12 18 L16 6 L10 10 L-10 10 Z" fill="#8B5CF6" stroke="#FBBF24" strokeWidth="1.6" strokeLinejoin="round" />
              {/* Shoes */}
              <rect x="-11" y="39" width="8.5" height="9" rx="3" fill="#3B0764" stroke={ink} strokeWidth="1.9" />
              <rect x="2.5" y="39" width="8.5" height="9" rx="3" fill="#3B0764" stroke={ink} strokeWidth="1.9" />

              {/* Big Chibi Head */}
              <ellipse cx="0" cy="-12" rx="21.5" ry="19.5" fill={skin} stroke={ink} strokeWidth="2.4" />
              {/* Sleek Indigo-Violet Hair */}
              <path
                d="M-22 -14 C-22 -31 -10 -35 0 -35 C10 -35 22 -31 22 -15 C16 -24 7 -24 1 -17 C-4 -24 -14 -23 -22 -14 Z"
                fill="#4C1D95"
                stroke={ink}
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              {/* Clever sharp brows */}
              <path d="M-14 -16.5 L-5 -14.5 M14 -16.5 L5 -14.5" stroke={ink} strokeWidth="2" strokeLinecap="round" />
              {/* Signature Arcane Glasses */}
              <rect x="-16" y="-13.5" width="13.5" height="10" rx="3" fill="#E0F2FE" fillOpacity="0.82" stroke={ink} strokeWidth="2.1" />
              <rect x="2.5" y="-13.5" width="13.5" height="10" rx="3" fill="#E0F2FE" fillOpacity="0.82" stroke={ink} strokeWidth="2.1" />
              <path d="M-2.5 -9 H2.5" stroke={ink} strokeWidth="2" />
              <circle cx="-9.2" cy="-8.5" r="2.2" fill="#4C1D95" />
              <circle cx="9.2" cy="-8.5" r="2.2" fill="#4C1D95" />
              <line x1="-13.5" y1="-11.5" x2="-9.5" y2="-7.5" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" opacity="0.9" />
              <line x1="5" y1="-11.5" x2="9" y2="-7.5" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" opacity="0.9" />
              {/* Confident clever smirk */}
              <path d="M-4 -0.5 Q2 2 7 -2" stroke={ink} strokeWidth="1.9" strokeLinecap="round" />

              {/* Channeling hand + Floating Mana Crystal */}
              <circle cx="20" cy="14" r="4.5" fill={skin} stroke={ink} strokeWidth="1.9" />
              <g transform="translate(26 -8)" className="mab-float">
                <polygon points="0,-19 10,-3 0,15 -10,-3" fill="#7C3AED" stroke={ink} strokeWidth="2" strokeLinejoin="round" />
                <polygon points="0,-19 10,-3 0,-1" fill="#BAE6FD" opacity="0.95" />
                <polygon points="0,-19 -10,-3 0,-1" fill="#A78BFA" opacity="0.9" />
                <polygon points="0,-1 -10,-3 0,15" fill="#DDD6FE" opacity="0.8" />
              </g>
            </g>
          </g>

          {/* Starting Gold +4 Coin Gleam */}
          <g transform="translate(142 184)" className="mab-bob-delay">
            <circle cx="0" cy="0" r="10" fill="#fbbf24" stroke={ink} strokeWidth="2" />
            <circle cx="0" cy="0" r="5.5" fill="#fef08a" stroke="#b45309" strokeWidth="1.1" />
          </g>
          <circle cx="146" cy="96" r="2.6" fill="#fef08a" className="mab-ember" />
          <circle cx="222" cy="86" r="2.4" fill="#e9d5ff" className="mab-ember" style={{ animationDelay: '0.8s' }} />
        </svg>
        <div
          className="absolute inset-x-0 bottom-0 h-[54%] sm:h-[52%] [@media(max-height:520px)]:h-[56%] z-10"
          style={{
            background:
              'linear-gradient(to top, rgba(20,16,12,0.96) 0%, rgba(24,19,15,0.92) 64%, rgba(24,19,15,0.52) 86%, rgba(24,19,15,0) 100%)',
          }}
        />
      </div>
    );
  }

  // Hardy — Iron Bastion (+16% HP & +90 Battle Shield)
  return (
    <div
      aria-hidden="true"
      className={`absolute inset-0 pointer-events-none overflow-hidden transition-opacity ${sceneOpacity}`}
    >
      <div className="absolute inset-0 z-0" style={{ background: CARD_THEME.hardy.bg }} />
      <svg
        viewBox="0 0 240 220"
        preserveAspectRatio="xMaxYMid meet"
        className="absolute inset-x-0 top-0 h-[62%] w-full block z-[4]"
      >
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
        <circle cx="184" cy="156" r="108" fill="url(#cmd-hardy-glow)" className="mab-pulse" />

        {/* Fortress Battlements & Protective Dome Aura */}
        <path
          d="M118 188 H146 V168 H164 V180 H196 V164 H216 V178 H240 V220 H118 Z"
          fill="#0f766e"
          opacity="0.32"
        />
        <path
          d="M126 212 A62 62 0 0 1 242 212"
          fill="none"
          stroke="#5eead4"
          strokeWidth="3.2"
          opacity="0.78"
          className="mab-pulse"
        />

        {/* Chibi Hardy Character (Big head, crested steel helm, calm resolute gaze, tower shield) */}
        <g transform="translate(182 152)">
          <ellipse cx="0" cy="54" rx="28" ry="6.5" fill={ink} fillOpacity="0.24" />
          <g className="mab-bob-slow">
            {/* Heavy Bastion Armor & Pauldrons */}
            <path
              d="M-15 9 L15 9 L18 39 L-18 39 Z"
              fill="#0F766E"
              stroke={ink}
              strokeWidth="2.3"
              strokeLinejoin="round"
            />
            <rect x="-21" y="9" width="12" height="11" rx="4" fill="#94A3B8" stroke={ink} strokeWidth="2.1" />
            <rect x="9" y="9" width="12" height="11" rx="4" fill="#94A3B8" stroke={ink} strokeWidth="2.1" />
            {/* Armored greaves */}
            <rect x="-12" y="39" width="9.5" height="11" rx="3" fill="#475569" stroke={ink} strokeWidth="2" />
            <rect x="2.5" y="39" width="9.5" height="11" rx="3" fill="#475569" stroke={ink} strokeWidth="2" />

            {/* Big Chibi Head */}
            <ellipse cx="0" cy="-12" rx="21.5" ry="19" fill="#F5D6BA" stroke={ink} strokeWidth="2.4" />
            {/* Open-face Crested Bastion Helm */}
            <path
              d="M-22 -14 C-22 -31 -11 -35 0 -35 C11 -35 22 -31 22 -14 L17 -19 H-17 Z"
              fill="#64748B"
              stroke={ink}
              strokeWidth="2.3"
              strokeLinejoin="round"
            />
            {/* Teal helm crest & cheek plates */}
            <path d="M-4.5 -35 L0 -44 L4.5 -35 V-18 H-4.5 Z" fill="#14B8A6" stroke={ink} strokeWidth="2" strokeLinejoin="round" />
            <path d="M-21 -14 L-17 -5 L-13 -14 Z" fill="#94A3B8" stroke={ink} strokeWidth="1.6" />
            <path d="M21 -14 L17 -5 L13 -14 Z" fill="#94A3B8" stroke={ink} strokeWidth="1.6" />

            {/* Calm, steadfast expression */}
            <path d="M-12 -13.5 H-5 M5 -13.5 H12" stroke={ink} strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="-8.5" cy="-8.5" r="2.9" fill={ink} />
            <circle cx="8.5" cy="-8.5" r="2.9" fill={ink} />
            <circle cx="-9.4" cy="-9.5" r="1.1" fill="#FFFFFF" />
            <circle cx="7.6" cy="-9.5" r="1.1" fill="#FFFFFF" />
            <path d="M-5 -1.5 H5" stroke={ink} strokeWidth="2" strokeLinecap="round" />

            {/* Prominent Iron Bastion Tower Shield */}
            <g transform="translate(22 14)">
              <path
                d="M0 -24 L19 -15 L17 10 Q12 24 0 30 Q-12 24 -17 10 L-19 -15 Z"
                fill="#0D9488"
                stroke={ink}
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              <path
                d="M0 -19 L14 -12 L12.5 8 Q9 19 0 24 Q-9 19 -12.5 8 L-14 -12 Z"
                fill="#14B8A6"
              />
              <path d="M-3 -10 H3 V-4 H9 V2 H3 V8 H-3 V2 H-9 V-4 H-3 Z" fill="#F0FDFA" stroke="#0F766E" strokeWidth="1.2" />
            </g>
          </g>
        </g>

        {/* Rising Vitality HP Cross Motes */}
        <g fill="#10b981" opacity="0.88" className="mab-ember">
          <rect x="134" y="138" width="4" height="12" rx="1" />
          <rect x="130" y="142" width="12" height="4" rx="1" />
        </g>
        <circle cx="220" cy="108" r="2.8" fill="#99f6e4" className="mab-ember" style={{ animationDelay: '0.8s' }} />
        <circle cx="152" cy="94" r="2.4" fill="#ccfbf1" className="mab-ember" style={{ animationDelay: '1.3s' }} />
      </svg>
      <div
        className="absolute inset-x-0 bottom-0 h-[54%] sm:h-[52%] [@media(max-height:520px)]:h-[56%] z-10"
        style={{
          background:
            'linear-gradient(to top, rgba(20,16,12,0.96) 0%, rgba(24,19,15,0.92) 64%, rgba(24,19,15,0.52) 86%, rgba(24,19,15,0) 100%)',
        }}
      />
    </div>
  );
};
