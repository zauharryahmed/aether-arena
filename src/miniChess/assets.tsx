import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { FACTIONS, ROLES } from './constants';
import { getHeroCanvasSize } from './heroVectorCanvas';
import {
  drawHeroSpriteOrFallback,
  drawSpecialUnitSpriteOrFallback,
  getHeroSpriteCacheGeneration,
  resolveSpriteHeroId,
  subscribeHeroSprite,
} from './heroSpriteCache';
import {
  drawCommanderSprite,
  getCommanderSpriteCacheGeneration,
  getCommanderSpriteEntry,
  isCommanderSpriteReady,
  loadCommanderSprite,
  registerCommanderCacheResetListener,
  subscribeCommanderSprite,
} from './commanderSpriteCache';
import type {
  CommanderId,
  FactionId,
  HeroId,
  RoleId,
  SpecialUnitId,
  StarLevel,
  UnitTeam,
} from './types';

export { drawHeroVector, drawSpecialUnitVector } from './heroVectorCanvas';
export {
  clearHeroSpriteCache,
  drawHeroSpriteOrFallback,
  drawSpecialUnitSpriteOrFallback,
  hasHeroSprite,
  HERO_SPRITE_IDS,
  preloadAllHeroSprites,
  resolveSpriteHeroId,
  SPECIAL_UNIT_SPRITE_HERO_MAP,
  SUMMON_SPRITE_HERO_MAP,
  VECTOR_FALLBACK_HERO_IDS,
} from './heroSpriteCache';
export {
  clearCommanderSpriteCache,
  COMMANDER_SPRITE_BASE_PATH,
  COMMANDER_SPRITE_IDS,
  COMMANDER_SPRITE_MAP,
  drawCommanderSprite,
  getCommanderSpriteEntry,
  getCommanderSpriteUrl,
  loadCommanderSprite,
  preloadAllCommanderSprites,
  subscribeCommanderSprite,
} from './commanderSpriteCache';

export const CoinVectorIcon: React.FC<{ className?: string }> = ({
  className = 'w-4 h-4',
}) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <circle cx="12" cy="13" r="9" fill="#451A03" fillOpacity="0.35" />
    <circle cx="12" cy="11.5" r="9" fill="#F59E0B" stroke="#241B14" strokeWidth="1.9" />
    <circle cx="12" cy="11.5" r="6.3" fill="#FDE68A" stroke="#B45309" strokeWidth="1.2" />
    <path d="M6.8 8.2C8.5 6.3 11.4 5.8 14 6.5" stroke="#FFFBEB" strokeWidth="1.4" strokeLinecap="round" opacity="0.85" />
    <path
      d="M12 7.4V15.6M14 9.5C13.5 8.9 12.8 8.6 12 8.6C10.8 8.6 10 9.3 10 10.1C10 11 10.8 11.4 12 11.7C13.2 12 14.1 12.4 14.1 13.3C14.1 14.2 13.2 14.9 12 14.9C11.1 14.9 10.2 14.5 9.8 13.9"
      stroke="#78350F"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
  </svg>
);

export const SwordVectorIcon: React.FC<{ className?: string }> = ({
  className = 'w-4 h-4',
}) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <path
      d="M19.5 3.5L13.2 5.2L6.8 14.4L9.6 17.2L18.8 10.8L19.5 3.5Z"
      fill="#F1F5F9"
      stroke="#1F1914"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path d="M18.8 4.2L9.2 14.2" stroke="#94A3B8" strokeWidth="1.3" strokeLinecap="round" />
    <path d="M17 5L12 10.5" stroke="#FFFFFF" strokeWidth="1" strokeLinecap="round" opacity="0.9" />
    <path
      d="M5.2 13.4L10.6 18.8M7.1 16.9L4.2 19.8"
      stroke="#78350F"
      strokeWidth="2.3"
      strokeLinecap="round"
    />
  </svg>
);

export const TrophyVectorIcon: React.FC<{ className?: string }> = ({
  className = 'w-5 h-5',
}) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <path
      d="M7 4H17V9.5C17 12.5 14.8 14.8 12 14.8C9.2 14.8 7 12.5 7 9.5V4Z"
      fill="#FBBF24"
      stroke="#241B14"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path d="M9.5 5.5V10.5C9.5 12 10.2 13 11 13.5" stroke="#FEF3C7" strokeWidth="1.5" strokeLinecap="round" />
    <path
      d="M7 5.5H4.3C4.3 8.5 5.4 10.2 7 10.5M17 5.5H19.7C19.7 8.5 18.6 10.2 17 10.5"
      stroke="#92400E"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    <path d="M12 14.8V18.2M8.5 19.5H15.5" stroke="#241B14" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

export const EliminatedVectorIcon: React.FC<{ className?: string }> = ({
  className = 'w-4 h-4',
}) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <path
      d="M12 3.2L19 6.2V11.8C19 16.2 15.9 19.7 12 21C8.1 19.7 5 16.2 5 11.8V6.2L12 3.2Z"
      fill="#FEE2E2"
      stroke="#7F1D1D"
      strokeWidth="1.8"
    />
    <path
      d="M9 9.5L15 15.5M15 9.5L9 15.5"
      stroke="#B91C1C"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
  </svg>
);

export const MiniChessLogoIcon: React.FC<{ className?: string }> = ({
  className = 'w-6 h-6',
}) => (
  <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
    <rect x="2.5" y="3.5" width="23" height="22" rx="5.5" fill="#1F1914" fillOpacity="0.22" />
    <rect x="2.5" y="2" width="23" height="22" rx="5.5" fill="currentColor" fillOpacity="0.16" stroke="#241B14" strokeWidth="1.8" />
    <path
      d="M9 19H19M10.5 16.5L11.8 10.8L9.8 8.6L12.6 7.6L14 5.2L15.4 7.6L18.2 8.6L16.2 10.8L17.5 16.5H10.5Z"
      fill="currentColor"
      stroke="#241B14"
      strokeWidth="1.3"
      strokeLinejoin="round"
    />
  </svg>
);

export const FactionVectorIcon: React.FC<{
  factionId: FactionId;
  size?: number;
  className?: string;
}> = ({ factionId, size = 10, className = '' }) => {
  const fac = FACTIONS[factionId];
  const color = fac.colorHex;
  const title = fac.name;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      className={`shrink-0 ${className}`}
      aria-label={title}
    >
      <title>{title}</title>
      {factionId === 'rim_rimba' && (
        <path
          d="M13 3C8.2 3 4.2 5.9 3.4 10.6C3.2 11.6 3.9 12.6 5 12.5C9.8 12 13 8.3 13 3Z M4 13L9.5 7.5"
          fill={color}
          stroke="#1E1A16"
          strokeWidth="1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {factionId === 'bara_senja' && (
        <path
          d="M8.5 1.8C9.2 4.6 12.2 6.2 12.2 9.5C12.2 12 10.3 14 8 14C5.7 14 3.8 12.1 3.8 9.6C3.8 7.5 5 5.9 6.2 4.8C6.3 6.3 7 7 7.6 7.2C7.3 5.2 7.6 3.2 8.5 1.8Z"
          fill={color}
          stroke="#1E1A16"
          strokeWidth="0.8"
        />
      )}
      {factionId === 'bayu_angin' && (
        <path
          d="M2.2 6H10.6C11.8 6 12.6 5.2 12.6 4.2C12.6 3.2 11.8 2.5 10.8 2.6M2.2 9H12.4C13.5 9 14.2 9.8 14.2 10.8C14.2 11.8 13.4 12.6 12.2 12.5M2.2 12H8.4"
          fill="none"
          stroke={color}
          strokeWidth="1.9"
          strokeLinecap="round"
        />
      )}
      {factionId === 'karang_batu' && (
        <polygon
          points="8,1.8 13.4,4.9 13.4,11.1 8,14.2 2.6,11.1 2.6,4.9"
          fill={color}
          stroke="#1E1A16"
          strokeWidth="1"
        />
      )}
      {factionId === 'taring_liar' && (
        <path
          d="M4.2 2.5C5.2 6.2 5.4 9.8 4 13.4C6.6 11.6 7.8 8.3 7.4 4.2L4.2 2.5ZM9.8 2.5C10.8 6.2 11 9.8 9.6 13.4C12.2 11.6 13.4 8.3 13 4.2L9.8 2.5Z"
          fill={color}
          stroke="#1E1A16"
          strokeWidth="0.8"
        />
      )}
      {factionId === 'embunnusa' && (
        <path
          d="M8 2C10.8 5.4 12.4 7.8 12.4 10C12.4 12.4 10.4 14.2 8 14.2C5.6 14.2 3.6 12.4 3.6 10C3.6 7.8 5.2 5.4 8 2Z"
          fill={color}
          stroke="#1E1A16"
          strokeWidth="0.9"
        />
      )}
      {factionId === 'kilau_fajar' && (
        <g fill={color}>
          <circle cx="8" cy="8" r="3.4" stroke="#1E1A16" strokeWidth="0.8" />
          <path d="M8 1.2L9.1 4.2L8 3.6L6.9 4.2L8 1.2ZM8 14.8L6.9 11.8L8 12.4L9.1 11.8L8 14.8ZM1.2 8L4.2 6.9L3.6 8L4.2 9.1L1.2 8ZM14.8 8L11.8 9.1L12.4 8L11.8 6.9L14.8 8ZM3.2 3.2L5.8 4.6L4.6 5.8L3.2 3.2ZM12.8 12.8L10.2 11.4L11.4 10.2L12.8 12.8ZM12.8 3.2L11.4 5.8L10.2 4.6L12.8 3.2ZM3.2 12.8L4.6 10.2L5.8 11.4L3.2 12.8Z" />
        </g>
      )}
      {factionId === 'summoner' && (
        <g>
          <circle cx="8" cy="8" r="5.6" fill="none" stroke={color} strokeWidth="1.6" strokeDasharray="3 1.5" />
          <path d="M8 3.2L9.4 6.6L12.8 8L9.4 9.4L8 12.8L6.6 9.4L3.2 8L6.6 6.6L8 3.2Z" fill={color} stroke="#1E1A16" strokeWidth="0.6" />
        </g>
      )}
    </svg>
  );
};

export const RoleVectorIcon: React.FC<{
  roleId: RoleId;
  size?: number;
  className?: string;
}> = ({ roleId, size = 10, className = '' }) => {
  const rol = ROLES[roleId];
  const color = rol.colorHex;
  const title = rol.name;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      className={`shrink-0 ${className}`}
      aria-label={title}
    >
      <title>{title}</title>
      {roleId === 'defender' && (
        <path
          d="M8 1.8L13.2 3.8V8.1C13.2 11.2 10.9 13.6 8 14.5C5.1 13.6 2.8 11.2 2.8 8.1V3.8L8 1.8Z"
          fill={color}
          stroke="#1E1A16"
          strokeWidth="0.9"
        />
      )}
      {roleId === 'bruiser' && (
        <path
          d="M3.2 4.2H12.8V8.8H9.2V14H6.8V8.8H3.2V4.2Z"
          fill={color}
          stroke="#1E1A16"
          strokeWidth="0.9"
        />
      )}
      {roleId === 'swordsman' && (
        <path
          d="M13.6 2.2L9.5 3.3L4.7 9.6L6.4 11.3L12.7 6.5L13.6 2.2ZM3.4 10.2L5.8 12.6L3.2 14.1L2.1 13L3.4 10.2Z"
          fill={color}
          stroke="#1E1A16"
          strokeWidth="0.7"
        />
      )}
      {roleId === 'marksman' && (
        <g fill="none" stroke={color} strokeWidth="1.7">
          <circle cx="8" cy="8" r="5" />
          <path d="M8 1.5V4.2M8 11.8V14.5M1.5 8H4.2M11.8 8H14.5" strokeLinecap="round" />
          <circle cx="8" cy="8" r="1.5" fill={color} stroke="none" />
        </g>
      )}
      {roleId === 'mage' && (
        <path
          d="M8 1.5L9.7 6.3L14.5 8L9.7 9.7L8 14.5L6.3 9.7L1.5 8L6.3 6.3L8 1.5Z"
          fill={color}
          stroke="#1E1A16"
          strokeWidth="0.8"
        />
      )}
      {roleId === 'assassin' && (
        <path
          d="M13.5 2.5L8.2 5.2L4.8 11.2L10.8 7.8L13.5 2.5ZM3.8 10.2L2.2 13.8L5.8 12.2L3.8 10.2ZM2.5 2.5L6.2 6.2L5.1 7.3L2.5 2.5ZM13.5 13.5L9.8 9.8L10.9 8.7L13.5 13.5Z"
          fill={color}
        />
      )}
    </svg>
  );
};

export const SpecialUnitVector: React.FC<{
  kind: SpecialUnitId;
  team?: UnitTeam | 'neutral';
  factionId?: FactionId;
  star?: StarLevel;
  facing?: 'right' | 'left';
  isHitFlash?: boolean;
  size?: number;
  className?: string;
}> = ({
  kind,
  team = 'neutral',
  factionId,
  star = 1,
  facing,
  isHitFlash = false,
  size = 44,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [spriteTick, setSpriteTick] = useState(0);
  const parentHeroId = resolveSpriteHeroId(kind);

  useEffect(() => {
    if (!parentHeroId) return;
    return subscribeHeroSprite((loadedHeroId) => {
      if (loadedHeroId === parentHeroId) {
        setSpriteTick((t) => t + 1);
      }
    });
  }, [parentHeroId]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const pixelSize = getHeroCanvasSize(Math.max(size, 48));
    if (canvas.width !== pixelSize || canvas.height !== pixelSize) {
      canvas.width = pixelSize;
      canvas.height = pixelSize;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, pixelSize, pixelSize);
    const scale = pixelSize / 128;
    ctx.scale(scale, scale);
    drawSpecialUnitSpriteOrFallback(ctx, kind, {
      team,
      factionId,
      star,
      facing,
      isHitFlash,
      shadow: true,
    });
  }, [kind, team, factionId, star, facing, isHitFlash, size, spriteTick, getHeroSpriteCacheGeneration()]);

  const hasExplicitSizeClass = /(?:^|\s)(?:[a-z0-9]+:)*[wh]-/.test(className);
  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      aria-hidden="true"
      className={`shrink-0 ${className}`}
      style={hasExplicitSizeClass ? undefined : { width: size, height: size }}
    />
  );
};

export const MiniChessHeroVector: React.FC<{
  heroId: HeroId;
  team?: UnitTeam | 'neutral';
  star?: StarLevel;
  facing?: 'right' | 'left';
  isHitFlash?: boolean;
  size?: number;
  className?: string;
}> = ({
  heroId,
  team = 'neutral',
  star = 1,
  facing,
  isHitFlash = false,
  size = 44,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [spriteTick, setSpriteTick] = useState(0);

  useEffect(() => {
    return subscribeHeroSprite((loadedHeroId) => {
      if (loadedHeroId === heroId) {
        setSpriteTick((t) => t + 1);
      }
    });
  }, [heroId]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const pixelSize = getHeroCanvasSize(Math.max(size, 48));
    if (canvas.width !== pixelSize || canvas.height !== pixelSize) {
      canvas.width = pixelSize;
      canvas.height = pixelSize;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, pixelSize, pixelSize);
    const scale = pixelSize / 128;
    ctx.scale(scale, scale);
    drawHeroSpriteOrFallback(ctx, heroId, {
      team,
      star,
      facing,
      isHitFlash,
      shadow: true,
    });
  }, [heroId, team, star, facing, isHitFlash, size, spriteTick, getHeroSpriteCacheGeneration()]);

  const hasExplicitSizeClass = /(?:^|\s)(?:[a-z0-9]+:)*[wh]-/.test(className);
  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      aria-hidden="true"
      className={`shrink-0 ${className}`}
      style={hasExplicitSizeClass ? undefined : { width: size, height: size }}
    />
  );
};

export const ParticipantVectorAvatar: React.FC<{
  heroId: HeroId;
  accentHex: string;
  isPlayer: boolean;
  eliminated?: boolean;
  size?: number;
}> = ({ heroId, accentHex, isPlayer, eliminated = false, size = 32 }) => {
  return (
    <div
      className={`relative rounded-full flex items-center justify-center shrink-0 border-2 overflow-hidden shadow-xs ${
        eliminated ? 'opacity-45 grayscale bg-stone-200 border-stone-400' : 'bg-[#fdf8ee]'
      }`}
      style={{
        width: size,
        height: size,
        borderColor: eliminated ? '#78716C' : isPlayer ? '#0F766E' : accentHex,
      }}
    >
      <MiniChessHeroVector
        heroId={heroId}
        team={isPlayer ? 'player' : 'bot'}
        size={Math.max(22, size - 3)}
      />
      {eliminated && (
        <span className="absolute inset-0 flex items-center justify-center bg-white/55">
          <EliminatedVectorIcon className="w-3.5 h-3.5" />
        </span>
      )}
    </div>
  );
};

const COMMANDER_BADGE_BG: Record<CommanderId, string> = {
  brave: 'bg-red-100/90 border-[#1E1813]',
  lovely: 'bg-pink-100/90 border-[#1E1813]',
  genius: 'bg-violet-100/90 border-[#1E1813]',
  hardy: 'bg-teal-100/90 border-[#1E1813]',
};

export const CommanderVectorIcon: React.FC<{
  commanderId: CommanderId;
  size?: number;
  className?: string;
  reaction?: 'idle' | 'win' | 'loss';
  isSelected?: boolean;
  animated?: boolean;
  framing?: 'full' | 'bust';
}> = ({
  commanderId,
  size = 40,
  className = '',
  reaction = 'idle',
  isSelected = false,
  animated = true,
  framing,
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
  const effectiveFraming = framing ?? (size <= 28 ? 'bust' : 'full');

  useLayoutEffect(() => {
    if (!isReady) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const pixelSize = Math.min(256, Math.max(64, Math.round(size * 2)));
    if (canvas.width !== pixelSize || canvas.height !== pixelSize) {
      canvas.width = pixelSize;
      canvas.height = pixelSize;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    drawCommanderSprite(ctx, commanderId, pixelSize, {
      headroomRatio: effectiveFraming === 'bust' ? 0.06 : 0.09,
      framing: effectiveFraming,
    });
  }, [commanderId, size, isReady, isSelected, reaction, effectiveFraming, spriteTick, cacheGeneration]);

  const motionClass = !animated
    ? ''
    : reaction === 'win'
      ? 'ssm-cmd-win'
      : reaction === 'loss'
        ? 'ssm-cmd-loss'
        : isSelected
          ? 'ssm-cmd-selected'
          : 'ssm-cmd-idle';

  const ink = '#1E1813';
  const skin = '#FFE4CC';
  const skinShade = '#F3C6A5';

  if (isReady) {
    return (
      <div
        className={`relative shrink-0 rounded-full border-2 shadow-xs overflow-visible flex items-end justify-center max-w-full max-h-full aspect-square ${COMMANDER_BADGE_BG[commanderId]} ${className}`}
        style={{ width: size, height: size }}
        aria-hidden="true"
      >
        <div className="w-[114%] h-[118%] flex items-end justify-center pointer-events-none ssm-cmd-hover-lift" style={{ marginBottom: 1 }}>
          <div className={`w-full h-full flex items-end justify-center ${motionClass}`}>
            <canvas
              ref={canvasRef}
              width={Math.min(256, Math.max(64, Math.round(size * 2)))}
              height={Math.min(256, Math.max(64, Math.round(size * 2)))}
              className="w-full h-full object-contain drop-shadow-[0_2px_3px_rgba(30,24,19,0.28)]"
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      className={`shrink-0 ssm-cmd-hover-lift ${motionClass} ${className}`}
      fill="none"
      aria-hidden="true"
    >
      {/* Subtle drop shadow */}
      <circle cx="24" cy="25.5" r="20.5" fill={ink} fillOpacity="0.24" />

      {commanderId === 'brave' && (
        <g>
          <circle cx="24" cy="23.5" r="20.5" fill="#FEE2E2" stroke={ink} strokeWidth="2.2" />
          {/* Attack tempo aura arcs */}
          <path d="M7.5 18L15 13M32 10L39.5 6.5" stroke="#EF4444" strokeWidth="1.8" strokeLinecap="round" opacity="0.7" />
          <path d="M10 34Q24 41 38 33" stroke="#F97316" strokeWidth="1.6" strokeLinecap="round" opacity="0.45" />

          {/* Compact chibi armor torso */}
          <path
            d="M12.5 39.5C13.5 32.5 17.5 30 23 30C28.5 30 32.5 32.5 33.5 39.5C30.5 41.8 26.8 43 23 43C19.2 43 15.5 41.8 12.5 39.5Z"
            fill="#DC2626"
            stroke={ink}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path d="M19 31.5L23 35.5L27 31.5" stroke="#FACC15" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />

          {/* Chibi head & spiky crimson hair */}
          <path
            d="M12 20L10.5 14L15.5 15L18 9.5L22.5 13L27.5 9L29.5 14.5L34.5 13L33.5 19.5"
            fill="#EF4444"
            stroke={ink}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <ellipse cx="22.8" cy="22.8" rx="10.2" ry="9.2" fill={skin} stroke={ink} strokeWidth="2" />
          {/* Warrior headband */}
          <path d="M13 18.2Q23 15.2 32.6 18.2L32 20.6Q23 18 13.5 20.6Z" fill="#991B1B" stroke={ink} strokeWidth="1.4" />
          <circle cx="23" cy="18.2" r="1.7" fill="#FDE047" stroke={ink} strokeWidth="1" />
          {/* Fierce brows, intense eyes, bold grin */}
          <path d="M17.2 21.2L21 22.7M28.4 21.2L24.6 22.7" stroke={ink} strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="19" cy="24" r="1.8" fill={ink} />
          <circle cx="26.6" cy="24" r="1.8" fill={ink} />
          <circle cx="18.4" cy="23.4" r="0.7" fill="#FEF08A" />
          <circle cx="26" cy="23.4" r="0.7" fill="#FEF08A" />
          <path d="M19.8 27.6Q23 29.6 26.2 27.4" stroke={ink} strokeWidth="1.6" strokeLinecap="round" />

          {/* Small gleaming war blade */}
          <g transform="translate(36.5 23) rotate(18)">
            <path d="M-2.2 6L-2 -11L0 -15.5L2 -11L2.2 6Z" fill="#F8FAFC" stroke={ink} strokeWidth="1.6" strokeLinejoin="round" />
            <path d="M0 -13.5V5" stroke="#CBD5E1" strokeWidth="1" />
            <rect x="-4.5" y="5.5" width="9" height="2.6" rx="1" fill="#F59E0B" stroke={ink} strokeWidth="1.3" />
            <rect x="-1.4" y="8" width="2.8" height="4.5" rx="1" fill="#7C2D12" stroke={ink} strokeWidth="1.2" />
          </g>
        </g>
      )}

      {commanderId === 'lovely' && (
        <g>
          <circle cx="24" cy="23.5" r="20.5" fill="#FCE7F3" stroke={ink} strokeWidth="2.2" />
          {/* Golden star & economy shimmer */}
          <path d="M10.5 14L11.5 11.5L12.5 14L15 15L12.5 16L11.5 18.5L10.5 16L8 15Z" fill="#F59E0B" />
          <circle cx="38" cy="14" r="1.4" fill="#F472B6" />

          {/* Chibi royal rose cloak */}
          <path
            d="M13 39.5C14 32.8 18 30 23.5 30C29 30 33 32.8 34 39.5C31 41.8 27.3 43 23.5 43C19.7 43 16 41.8 13 39.5Z"
            fill="#EC4899"
            stroke={ink}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path d="M18.5 30.8Q23.5 34.5 28.5 30.8" fill="#FDE68A" stroke={ink} strokeWidth="1.4" />

          {/* Back hair */}
          <path d="M12.5 24C11.5 29.5 14.5 32.5 17 32L30 32C32.5 32.5 35.5 29.5 34.5 24Z" fill="#DB2777" stroke={ink} strokeWidth="1.7" />
          {/* Chibi head */}
          <ellipse cx="23.5" cy="22.8" rx="10" ry="9.1" fill={skin} stroke={ink} strokeWidth="2" />
          {/* Front bangs */}
          <path d="M13.5 21.5C14.5 15 19.5 13 23.5 13C27.5 13 32.5 15 33.5 21.5C30.5 18.5 27 17.5 23.5 19C20 17.5 16.5 18.5 13.5 21.5Z" fill="#F472B6" stroke={ink} strokeWidth="1.7" strokeLinejoin="round" />
          {/* Golden Crown */}
          <path d="M17.2 14L16.5 8.5L20.5 11.2L23.5 7L26.5 11.2L30.5 8.5L29.8 14Z" fill="#FBBF24" stroke={ink} strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="23.5" cy="11.6" r="1.3" fill="#EC4899" />

          {/* Warm cheerful eyes, blush, smile */}
          <circle cx="19.5" cy="23.6" r="1.9" fill={ink} />
          <circle cx="27.5" cy="23.6" r="1.9" fill={ink} />
          <circle cx="18.9" cy="22.9" r="0.75" fill="#FFFFFF" />
          <circle cx="26.9" cy="22.9" r="0.75" fill="#FFFFFF" />
          <ellipse cx="16.7" cy="25.8" rx="1.6" ry="0.9" fill="#FB7185" opacity="0.75" />
          <ellipse cx="30.3" cy="25.8" rx="1.6" ry="0.9" fill="#FB7185" opacity="0.75" />
          <path d="M21 26.8Q23.5 29.2 26 26.8" stroke={ink} strokeWidth="1.6" strokeLinecap="round" />

          {/* Gleaming gold coin */}
          <circle cx="37" cy="34.5" r="5.5" fill="#FBBF24" stroke={ink} strokeWidth="1.7" />
          <circle cx="37" cy="34.5" r="3.2" fill="#FEF08A" stroke="#B45309" strokeWidth="1" />
        </g>
      )}

      {commanderId === 'genius' && (
        <g>
          <circle cx="24" cy="23.5" r="20.5" fill="#EDE9FE" stroke={ink} strokeWidth="2.2" />
          {/* Arcane rune ring segment */}
          <ellipse cx="24" cy="24" rx="17" ry="6.5" transform="rotate(-24 24 24)" stroke="#8B5CF6" strokeWidth="1.3" strokeDasharray="3 2" opacity="0.65" />

          {/* Scholar-mage cloak */}
          <path
            d="M12.5 39.5C13.5 32.5 17.5 29.8 23 29.8C28.5 29.8 32.5 32.5 33.5 39.5C30.5 41.8 26.8 43 23 43C19.2 43 15.5 41.8 12.5 39.5Z"
            fill="#6D28D9"
            stroke={ink}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path d="M16.5 30.2L19 35L23 32.5L27 35L29.5 30.2" fill="#DDD6FE" stroke={ink} strokeWidth="1.3" strokeLinejoin="round" />

          {/* Chibi head */}
          <ellipse cx="23" cy="22.5" rx="10" ry="9.2" fill={skin} stroke={ink} strokeWidth="2" />
          {/* Sleek swept violet hair */}
          <path d="M12.8 22C12.5 14.2 17.5 10.8 23.2 10.8C29 10.8 33.8 14.5 33 21.5C29.5 17 25 16.5 22.5 19.2C20 16.5 16 17.5 12.8 22Z" fill="#5B21B6" stroke={ink} strokeWidth="1.8" strokeLinejoin="round" />

          {/* Arcane glasses & clever smirk */}
          <rect x="15.2" y="21" width="6.5" height="5" rx="1.6" fill="#E0F2FE" fillOpacity="0.82" stroke={ink} strokeWidth="1.6" />
          <rect x="24.2" y="21" width="6.5" height="5" rx="1.6" fill="#E0F2FE" fillOpacity="0.82" stroke={ink} strokeWidth="1.6" />
          <path d="M21.7 23.3H24.2" stroke={ink} strokeWidth="1.5" />
          <circle cx="18.6" cy="23.5" r="1.2" fill="#4C1D95" />
          <circle cx="27.4" cy="23.5" r="1.2" fill="#4C1D95" />
          <path d="M20.5 27.8Q23.8 29 26.2 27.2" stroke={ink} strokeWidth="1.5" strokeLinecap="round" />

          {/* Floating faceted mana crystal */}
          <polygon points="38.5,18 42.8,25 38.5,33 34.2,25" fill="#7C3AED" stroke={ink} strokeWidth="1.6" strokeLinejoin="round" />
          <polygon points="38.5,18 42.8,25 38.5,25.5" fill="#BAE6FD" />
          <polygon points="38.5,25.5 34.2,25 38.5,33" fill="#C4B5FD" />
        </g>
      )}

      {commanderId === 'hardy' && (
        <g>
          <circle cx="24" cy="23.5" r="20.5" fill="#CCFBF1" stroke={ink} strokeWidth="2.2" />
          {/* Protective barrier ring */}
          <path d="M8.5 30A18 18 0 0 1 39.5 30" stroke="#14B8A6" strokeWidth="1.5" strokeDasharray="3 2" opacity="0.7" />

          {/* Heavy armored pauldrons */}
          <path
            d="M11 39.5C12 31.8 16.5 29.5 22.5 29.5C28.5 29.5 32.5 31.8 33.5 39.5C30.5 41.8 26.5 43 22.5 43C18.5 43 14.5 41.8 11 39.5Z"
            fill="#0F766E"
            stroke={ink}
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <rect x="11.5" y="31.5" width="5.5" height="5" rx="2" fill="#94A3B8" stroke={ink} strokeWidth="1.5" />

          {/* Chibi head & crested knight bastion helm */}
          <ellipse cx="22.5" cy="23" rx="9.8" ry="8.8" fill={skinShade} stroke={ink} strokeWidth="2" />
          <path
            d="M12.2 21.5C12.5 14 17 10.5 22.5 10.5C28 10.5 32.5 14 32.8 21.5L29.5 19.2H15.5Z"
            fill="#64748B"
            stroke={ink}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M20.5 10.8L22.5 6.8L24.5 10.8V18.5H20.5Z" fill="#14B8A6" stroke={ink} strokeWidth="1.5" strokeLinejoin="round" />

          {/* Calm steadfast brows, steady eyes, resolute mouth */}
          <path d="M16.8 21.2H20.8M24.2 21.2H28.2" stroke={ink} strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="18.8" cy="23.5" r="1.6" fill={ink} />
          <circle cx="26.2" cy="23.5" r="1.6" fill={ink} />
          <circle cx="18.3" cy="23" r="0.6" fill="#FFFFFF" />
          <circle cx="25.7" cy="23" r="0.6" fill="#FFFFFF" />
          <path d="M19.8 27.2H25.2" stroke={ink} strokeWidth="1.6" strokeLinecap="round" />

          {/* Tower Shield with vitality crest */}
          <path
            d="M36 21.5L42.5 24V31.5C42.5 36.2 39.6 39.4 36 41C32.4 39.4 29.5 36.2 29.5 31.5V24L36 21.5Z"
            fill="#14B8A6"
            stroke={ink}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M36 24.5V37M32.2 30H39.8" stroke="#F0FDFA" strokeWidth="2.1" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
};
