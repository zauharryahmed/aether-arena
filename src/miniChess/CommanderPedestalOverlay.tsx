import React, { useEffect, useState } from 'react';
import { COMMANDER_BY_ID } from './constants';
import {
  COMMANDER_SPRITE_BASE_PATH,
  getCommanderSpriteUrl,
} from './commanderSpriteCache';
import { CommanderVectorIcon } from './assets';
import type { CommanderId } from './types';

export interface CommanderPedestalOverlayProps {
  commanderId: CommanderId;
  reaction?: 'idle' | 'win' | 'loss';
  /** Adjusts resting bottom clearance between 3D full-bleed stage and 2D framed board */
  mode?: '3d' | '2d';
  className?: string;
}

/**
 * All 4 bundled Commander sprites natively face 3/4 toward the right, which
 * points straight inward toward the battle arena from the bottom-left pedestal.
 */
const COMMANDER_NATURAL_FACING: Readonly<Record<CommanderId, 'right' | 'left'>> = {
  brave: 'right',
  lovely: 'right',
  genius: 'right',
  hardy: 'right',
};

const PEDESTAL_THEME: Readonly<
  Record<CommanderId, { glow: string; trim: string; top: string; rim: string }>
> = {
  brave: {
    glow: 'rgba(239, 68, 68, 0.42)',
    trim: '#f59e0b',
    top: '#4a201e',
    rim: '#fca5a5',
  },
  lovely: {
    glow: 'rgba(236, 72, 153, 0.42)',
    trim: '#fbbf24',
    top: '#4a1d35',
    rim: '#f9a8d4',
  },
  genius: {
    glow: 'rgba(139, 92, 246, 0.44)',
    trim: '#93c5fd',
    top: '#2e1a4a',
    rim: '#c4b5fd',
  },
  hardy: {
    glow: 'rgba(20, 184, 166, 0.42)',
    trim: '#5eead4',
    top: '#163834',
    rim: '#99f6e4',
  },
};

// Session cache for GIFs known to be present vs missing so switching commanders never flickers
const gifStatusCache = new Map<CommanderId, 'ready' | 'missing'>();

function getCommanderGifUrl(commanderId: CommanderId): string {
  return `${COMMANDER_SPRITE_BASE_PATH}/${commanderId}.gif`;
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    setReduced(mq.matches);
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', handleChange);
      return () => mq.removeEventListener('change', handleChange);
    }
    return undefined;
  }, []);

  return reduced;
}

/**
 * Bottom-left corner pedestal overlay placing the active Commander outside the
 * battle grid, angled inward toward the arena.
 *
 * Asset priority:
 * 1) Animated GIF (`/assets/commanders/<id>.gif`) when available and motion is allowed.
 * 2) Static PNG (`/assets/commanders/<id>.png`) with lightweight CSS micro-motion.
 * 3) Existing vector avatar fallback if PNG fails to load.
 *
 * Uses `pointer-events-none` and container-relative `absolute` positioning so
 * board, unit, and bench interactions are never obstructed across resizes.
 */
export const CommanderPedestalOverlay: React.FC<CommanderPedestalOverlayProps> = ({
  commanderId,
  reaction = 'idle',
  mode = '3d',
  className = '',
}) => {
  const prefersReducedMotion = usePrefersReducedMotion();
  const [gifReadyId, setGifReadyId] = useState<CommanderId | null>(() =>
    !prefersReducedMotion && gifStatusCache.get(commanderId) === 'ready'
      ? commanderId
      : null
  );
  const [pngFailedMap, setPngFailedMap] = useState<Partial<Record<CommanderId, boolean>>>({});

  const gifUrl = getCommanderGifUrl(commanderId);
  const pngUrl =
    getCommanderSpriteUrl(commanderId) ?? `${COMMANDER_SPRITE_BASE_PATH}/${commanderId}.png`;
  const cmd = COMMANDER_BY_ID[commanderId];
  const theme = PEDESTAL_THEME[commanderId];
  const facing = COMMANDER_NATURAL_FACING[commanderId];
  const flipClass = facing === 'left' ? '-scale-x-100' : '';

  // Probe optional GIF offscreen so PNG remains visible with zero broken-image flash
  useEffect(() => {
    if (prefersReducedMotion) {
      setGifReadyId(null);
      return;
    }

    const cached = gifStatusCache.get(commanderId);
    if (cached === 'ready') {
      setGifReadyId(commanderId);
      return;
    }
    if (cached === 'missing') {
      setGifReadyId(null);
      return;
    }

    setGifReadyId(null);
    if (typeof Image === 'undefined') return;

    let cancelled = false;
    const probe = new Image();
    probe.decoding = 'async';
    probe.onload = () => {
      if (cancelled) return;
      if (probe.naturalWidth > 0) {
        gifStatusCache.set(commanderId, 'ready');
        setGifReadyId(commanderId);
      } else {
        gifStatusCache.set(commanderId, 'missing');
      }
    };
    probe.onerror = () => {
      if (cancelled) return;
      gifStatusCache.set(commanderId, 'missing');
    };
    probe.src = gifUrl;

    return () => {
      cancelled = true;
      probe.onload = null;
      probe.onerror = null;
    };
  }, [commanderId, gifUrl, prefersReducedMotion]);

  const useAnimatedGif = !prefersReducedMotion && gifReadyId === commanderId;
  const pngFailed = Boolean(pngFailedMap[commanderId]);

  const motionClass = prefersReducedMotion
    ? ''
    : reaction === 'win'
      ? 'ssm-cmd-pedestal-win'
      : reaction === 'loss'
        ? 'ssm-cmd-pedestal-loss'
        : useAnimatedGif
          ? ''
          : 'ssm-cmd-pedestal-idle';

  const positionClass =
    mode === '3d'
      ? 'bottom-[90px] left-1.5 sm:bottom-2.5 sm:left-2.5 md:bottom-3 md:left-3 lg:bottom-3.5 lg:left-5 xl:bottom-4 xl:left-7 [@media(max-height:500px)]:bottom-1.5 [@media(max-height:500px)]:left-2'
      : 'bottom-[52px] left-1 sm:bottom-2 sm:left-2 md:bottom-3 md:left-3 lg:bottom-4 lg:left-5 [@media(max-height:500px)]:bottom-1.5 [@media(max-height:500px)]:left-2';

  const sizeClass =
    'w-[62px] sm:w-[82px] md:w-[96px] lg:w-[116px] xl:w-[132px] [@media(max-height:500px)]:w-[66px]';

  return (
    <div
      aria-hidden="true"
      data-mc-commander-pedestal={commanderId}
      className={`pointer-events-none absolute z-[15] select-none flex flex-col items-center ${positionClass} ${sizeClass} ${className}`}
    >
      {/* Standing Commander anchored bottom-center onto the diamond pedestal face */}
      <div className="relative w-full aspect-square flex items-end justify-center -mb-[26%] z-10">
        {/* Soft ambient aura glow behind feet/body */}
        <div
          className={`pointer-events-none absolute bottom-[6%] left-1/2 -translate-x-1/2 w-[78%] h-[30%] rounded-full blur-md ${
            prefersReducedMotion ? 'opacity-65' : 'ssm-cmd-pedestal-aura'
          }`}
          style={{ background: theme.glow }}
        />

        <div
          className={`relative w-[96%] h-[96%] flex items-end justify-center origin-bottom ${motionClass}`}
        >
          {useAnimatedGif ? (
            <img
              src={gifUrl}
              alt=""
              draggable={false}
              onError={() => {
                gifStatusCache.set(commanderId, 'missing');
                setGifReadyId(null);
              }}
              className={`w-full h-full object-contain object-bottom drop-shadow-[0_6px_10px_rgba(12,10,8,0.58)] ${flipClass}`}
            />
          ) : !pngFailed ? (
            <img
              src={pngUrl}
              alt=""
              draggable={false}
              onError={() =>
                setPngFailedMap((prev) => ({ ...prev, [commanderId]: true }))
              }
              className={`w-full h-full object-contain object-bottom drop-shadow-[0_6px_10px_rgba(12,10,8,0.58)] ${flipClass}`}
            />
          ) : (
            <div className="pb-[8%] drop-shadow-[0_4px_8px_rgba(12,10,8,0.5)]">
              <CommanderVectorIcon
                commanderId={commanderId}
                size={60}
                reaction={reaction}
                animated={!prefersReducedMotion}
              />
            </div>
          )}
        </div>
      </div>

      {/* Isometric Diamond Stone Pedestal (matches arena stone & brass rim) */}
      <div className="relative w-[96%] aspect-[120/56] z-0">
        <svg
          viewBox="0 0 120 56"
          className="w-full h-full block overflow-visible drop-shadow-[0_5px_8px_rgba(0,0,0,0.62)]"
        >
          <defs>
            <linearGradient id={`cmd-ped-side-l-${commanderId}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#5a4533" />
              <stop offset="100%" stopColor="#2e231a" />
            </linearGradient>
            <linearGradient id={`cmd-ped-side-r-${commanderId}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#3e3024" />
              <stop offset="100%" stopColor="#1e1712" />
            </linearGradient>
            <radialGradient id={`cmd-ped-top-${commanderId}`} cx="50%" cy="46%" r="58%">
              <stop offset="0%" stopColor={theme.top} />
              <stop offset="100%" stopColor="#261f18" />
            </radialGradient>
          </defs>

          {/* Left bevel face */}
          <polygon
            points="8,24 60,44 60,54 8,34"
            fill={`url(#cmd-ped-side-l-${commanderId})`}
            stroke="#1b1510"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {/* Right bevel face */}
          <polygon
            points="112,24 60,44 60,54 112,34"
            fill={`url(#cmd-ped-side-r-${commanderId})`}
            stroke="#1b1510"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {/* Top diamond slab */}
          <polygon
            points="60,4 112,24 60,44 8,24"
            fill={`url(#cmd-ped-top-${commanderId})`}
            stroke={theme.trim}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Inner glowing rune diamond */}
          <polygon
            points="60,10 98,24 60,38 22,24"
            fill="none"
            stroke={theme.rim}
            strokeOpacity="0.68"
            strokeWidth="1.3"
          />
          {/* Contact shadow right under Commander feet */}
          <ellipse cx="60" cy="24" rx="22" ry="7.5" fill="rgba(8,6,4,0.48)" />
        </svg>
      </div>

      {/* Compact Nameplate under front bevel (hidden on very small heights) */}
      <span className="mt-0.5 hidden sm:inline-flex [@media(max-height:500px)]:hidden items-center px-1.5 py-[1px] rounded-full bg-[#1a1510]/85 border border-[#c8a97e]/50 text-[9px] lg:text-[10px] font-extrabold text-[#f7f0e2] leading-tight shadow-md tracking-wide">
        {cmd.name}
      </span>
    </div>
  );
};
