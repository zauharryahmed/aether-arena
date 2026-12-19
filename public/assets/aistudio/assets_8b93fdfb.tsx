import React from 'react';
import { FACTIONS, HERO_BY_ID, ROLES } from './constants';
import type {
  CommanderId,
  FactionId,
  HeroId,
  RoleId,
  SpecialUnitId,
  UnitTeam,
} from './types';

export const CoinVectorIcon: React.FC<{ className?: string }> = ({
  className = 'w-4 h-4',
}) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="9.5" fill="#F59E0B" stroke="#92400E" strokeWidth="1.6" />
    <circle cx="12" cy="12" r="6.5" fill="#FDE68A" stroke="#D97706" strokeWidth="1.1" />
    <path
      d="M12 7.5V16.5M14.2 9.7C13.7 9.1 12.9 8.8 12 8.8C10.7 8.8 9.8 9.5 9.8 10.4C9.8 11.4 10.7 11.8 12 12.1C13.3 12.4 14.3 12.8 14.3 13.8C14.3 14.8 13.3 15.5 12 15.5C11 15.5 10.1 15.1 9.6 14.4"
      stroke="#92400E"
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
      fill="#E2E8F0"
      stroke="#1E293B"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <path d="M18.8 4.2L9.2 14.2" stroke="#64748B" strokeWidth="1.2" strokeLinecap="round" />
    <path
      d="M5.2 13.4L10.6 18.8M7.1 16.9L4.2 19.8"
      stroke="#92400E"
      strokeWidth="2.1"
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
      stroke="#92400E"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path
      d="M7 5.5H4.3C4.3 8.5 5.4 10.2 7 10.5M17 5.5H19.7C19.7 8.5 18.6 10.2 17 10.5"
      stroke="#B45309"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
    <path d="M12 14.8V18.2M8.5 19.5H15.5" stroke="#92400E" strokeWidth="1.9" strokeLinecap="round" />
  </svg>
);

export const EliminatedVectorIcon: React.FC<{ className?: string }> = ({
  className = 'w-4 h-4',
}) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
    <path
      d="M12 3.2L19 6.2V11.8C19 16.2 15.9 19.7 12 21C8.1 19.7 5 16.2 5 11.8V6.2L12 3.2Z"
      fill="#FEE2E2"
      stroke="#B91C1C"
      strokeWidth="1.6"
    />
    <path
      d="M9 9.5L15 15.5M15 9.5L9 15.5"
      stroke="#B91C1C"
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);

export const MiniChessLogoIcon: React.FC<{ className?: string }> = ({
  className = 'w-6 h-6',
}) => (
  <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
    <rect x="3" y="3" width="22" height="22" rx="5" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.8" />
    <path
      d="M9 20H19M10.5 17.5L11.8 11.5L9.8 9.2L12.6 8.2L14 6L15.4 8.2L18.2 9.2L16.2 11.5L17.5 17.5H10.5Z"
      fill="currentColor"
      stroke="currentColor"
      strokeWidth="1.2"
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
          stroke={color}
          strokeWidth="1.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {factionId === 'bara_senja' && (
        <path
          d="M8.5 1.8C9.2 4.6 12.2 6.2 12.2 9.5C12.2 12 10.3 14 8 14C5.7 14 3.8 12.1 3.8 9.6C3.8 7.5 5 5.9 6.2 4.8C6.3 6.3 7 7 7.6 7.2C7.3 5.2 7.6 3.2 8.5 1.8Z"
          fill={color}
        />
      )}
      {factionId === 'bayu_angin' && (
        <path
          d="M2.2 6H10.6C11.8 6 12.6 5.2 12.6 4.2C12.6 3.2 11.8 2.5 10.8 2.6M2.2 9H12.4C13.5 9 14.2 9.8 14.2 10.8C14.2 11.8 13.4 12.6 12.2 12.5M2.2 12H8.4"
          fill="none"
          stroke={color}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      )}
      {factionId === 'karang_batu' && (
        <polygon
          points="8,1.8 13.4,4.9 13.4,11.1 8,14.2 2.6,11.1 2.6,4.9"
          fill={color}
          stroke="#FFFFFF"
          strokeWidth="0.9"
        />
      )}
      {factionId === 'taring_liar' && (
        <path
          d="M4.2 2.5C5.2 6.2 5.4 9.8 4 13.4C6.6 11.6 7.8 8.3 7.4 4.2L4.2 2.5ZM9.8 2.5C10.8 6.2 11 9.8 9.6 13.4C12.2 11.6 13.4 8.3 13 4.2L9.8 2.5Z"
          fill={color}
        />
      )}
      {factionId === 'embunnusa' && (
        <path
          d="M8 2C10.8 5.4 12.4 7.8 12.4 10C12.4 12.4 10.4 14.2 8 14.2C5.6 14.2 3.6 12.4 3.6 10C3.6 7.8 5.2 5.4 8 2Z"
          fill={color}
        />
      )}
      {factionId === 'kilau_fajar' && (
        <g fill={color}>
          <circle cx="8" cy="8" r="3.4" />
          <path
            d="M8 1.2L9.1 4.2L8 3.6L6.9 4.2L8 1.2ZM8 14.8L6.9 11.8L8 12.4L9.1 11.8L8 14.8ZM1.2 8L4.2 6.9L3.6 8L4.2 9.1L1.2 8ZM14.8 8L11.8 9.1L12.4 8L11.8 6.9L14.8 8ZM3.2 3.2L5.8 4.6L4.6 5.8L3.2 3.2ZM12.8 12.8L10.2 11.4L11.4 10.2L12.8 12.8ZM12.8 3.2L11.4 5.8L10.2 4.6L12.8 3.2ZM3.2 12.8L4.6 10.2L5.8 11.4L3.2 12.8Z"
          />
        </g>
      )}
      {factionId === 'summoner' && (
        <g>
          <circle cx="8" cy="8" r="5.6" fill="none" stroke={color} strokeWidth="1.5" strokeDasharray="3 1.5" />
          <path d="M8 3.2L9.4 6.6L12.8 8L9.4 9.4L8 12.8L6.6 9.4L3.2 8L6.6 6.6L8 3.2Z" fill={color} />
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
        />
      )}
      {roleId === 'bruiser' && (
        <path
          d="M3.2 4.2H12.8V8.8H9.2V14H6.8V8.8H3.2V4.2Z"
          fill={color}
        />
      )}
      {roleId === 'swordsman' && (
        <path
          d="M13.6 2.2L9.5 3.3L4.7 9.6L6.4 11.3L12.7 6.5L13.6 2.2ZM3.4 10.2L5.8 12.6L3.2 14.1L2.1 13L3.4 10.2Z"
          fill={color}
        />
      )}
      {roleId === 'marksman' && (
        <g fill="none" stroke={color} strokeWidth="1.6">
          <circle cx="8" cy="8" r="5" />
          <path d="M8 1.5V4.2M8 11.8V14.5M1.5 8H4.2M11.8 8H14.5" strokeLinecap="round" />
          <circle cx="8" cy="8" r="1.4" fill={color} stroke="none" />
        </g>
      )}
      {roleId === 'mage' && (
        <path
          d="M8 1.5L9.7 6.3L14.5 8L9.7 9.7L8 14.5L6.3 9.7L1.5 8L6.3 6.3L8 1.5Z"
          fill={color}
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

function HeroIllustration({ heroId }: { heroId: HeroId }) {
  switch (heroId) {
    case 'gorilla':
      return (
        <g>
          {/* Broad silverback shoulders */}
          <path d="M13 48C13 33 21 26 32 26C43 26 51 33 51 48H13Z" fill="#334155" stroke="#0F172A" strokeWidth="2" />
          <path d="M22 33C26 30 38 30 42 33L40 46H24L22 33Z" fill="#64748B" />
          {/* Head & crest */}
          <circle cx="32" cy="22" r="10.5" fill="#1E293B" stroke="#0F172A" strokeWidth="2" />
          <ellipse cx="32" cy="24.5" rx="7" ry="5.5" fill="#94A3B8" />
          <circle cx="28.5" cy="21.5" r="1.5" fill="#FEF08A" />
          <circle cx="35.5" cy="21.5" r="1.5" fill="#FEF08A" />
          <path d="M29 26.5H35" stroke="#0F172A" strokeWidth="1.6" strokeLinecap="round" />
          {/* Defender leafy shield */}
          <path d="M40 31L53 35V43C53 48 47.5 52 46.5 52.5C45.5 52 40 48 40 43V31Z" fill="#16A34A" stroke="#14532D" strokeWidth="2" />
          <path d="M46.5 34V49M42 40H51" stroke="#BBF7D0" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );
    case 'orangutan':
      return (
        <g>
          {/* Shaggy ginger arms & body */}
          <path d="M12 48C13 33 20 27 32 27C44 27 51 33 52 48H12Z" fill="#C2410C" stroke="#7C2D12" strokeWidth="2" />
          <ellipse cx="32" cy="22" rx="11.5" ry="10.5" fill="#EA580C" stroke="#7C2D12" strokeWidth="2" />
          {/* Cheek pads */}
          <circle cx="21" cy="23" r="4" fill="#9A3412" />
          <circle cx="43" cy="23" r="4" fill="#9A3412" />
          <ellipse cx="32" cy="23.5" rx="7" ry="5.8" fill="#FDBA74" />
          <circle cx="29" cy="21" r="1.5" fill="#1E293B" />
          <circle cx="35" cy="21" r="1.5" fill="#1E293B" />
          <path d="M29.5 26C31 27.3 33 27.3 34.5 26" stroke="#7C2D12" strokeWidth="1.6" strokeLinecap="round" />
          {/* Bruiser vine gauntlets */}
          <rect x="11" y="40" width="9" height="9" rx="3" fill="#15803D" stroke="#052E16" strokeWidth="1.8" />
          <rect x="44" y="40" width="9" height="9" rx="3" fill="#15803D" stroke="#052E16" strokeWidth="1.8" />
        </g>
      );
    case 'chameleon':
      return (
        <g>
          {/* Curled tail */}
          <path d="M20 44C11 44 10 34 15 32C19 30 20 35 17 37" fill="none" stroke="#15803D" strokeWidth="4" strokeLinecap="round" />
          {/* Body & crest */}
          <ellipse cx="33" cy="37" rx="12" ry="9" fill="#22C55E" stroke="#14532D" strokeWidth="2" />
          <path d="M26 20L33 13L39 18L44 24L25 27Z" fill="#16A34A" stroke="#14532D" strokeWidth="2" strokeLinejoin="round" />
          {/* Turret eye */}
          <circle cx="38" cy="22" r="4" fill="#FEF08A" stroke="#14532D" strokeWidth="1.6" />
          <circle cx="39" cy="22" r="1.6" fill="#0F172A" />
          {/* Marksman blowgun / dart */}
          <path d="M40 28L56 24" stroke="#854D0E" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M54 21L59 23.5L55 27" fill="#FDE047" stroke="#713F12" strokeWidth="1.2" />
        </g>
      );
    case 'phoenix':
      return (
        <g>
          {/* Swept flame wings */}
          <path d="M8 29C14 21 22 25 26 35L14 42C10 38 7 34 8 29Z" fill="#F97316" stroke="#9A3412" strokeWidth="1.8" />
          <path d="M56 29C50 21 42 25 38 35L50 42C54 38 57 34 56 29Z" fill="#F97316" stroke="#9A3412" strokeWidth="1.8" />
          {/* Body & crest */}
          <path d="M25 14L32 7L39 14L35 19H29L25 14Z" fill="#FACC15" stroke="#B45309" strokeWidth="1.6" />
          <ellipse cx="32" cy="30" rx="8.5" ry="12" fill="#EA580C" stroke="#7C2D12" strokeWidth="2" />
          <path d="M29 22L32 25L35 22" fill="#FEF08A" />
          <circle cx="29" cy="22" r="1.4" fill="#FEF08A" />
          <circle cx="35" cy="22" r="1.4" fill="#FEF08A" />
          {/* Mage ember orb */}
          <circle cx="49" cy="43" r="6" fill="#FDE047" stroke="#DC2626" strokeWidth="2" />
          <circle cx="49" cy="43" r="2.5" fill="#FFFFFF" />
        </g>
      );
    case 'salamander':
      return (
        <g>
          {/* Flame tail */}
          <path d="M18 43C11 45 9 38 14 34" fill="none" stroke="#FB923C" strokeWidth="4" strokeLinecap="round" />
          <ellipse cx="31" cy="36" rx="11" ry="10" fill="#DC2626" stroke="#7F1D1D" strokeWidth="2" />
          <circle cx="32" cy="21" r="9" fill="#EF4444" stroke="#7F1D1D" strokeWidth="2" />
          {/* Spots & fierce eyes */}
          <circle cx="28" cy="19" r="1.7" fill="#FDE047" />
          <circle cx="36" cy="19" r="1.7" fill="#FDE047" />
          <path d="M28 24H36" stroke="#FEF08A" strokeWidth="1.5" strokeLinecap="round" />
          {/* Swordsman dual ember blades */}
          <path d="M43 40L56 23L51 42Z" fill="#FDE047" stroke="#9A3412" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M13 25L21 38" stroke="#FDBA74" strokeWidth="3" strokeLinecap="round" />
        </g>
      );
    case 'basilisk':
      return (
        <g>
          {/* Horned magma crest */}
          <path d="M22 18L16 10L27 14L32 9L37 14L48 10L42 18Z" fill="#F59E0B" stroke="#78350F" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M18 47L23 26H41L46 47H18Z" fill="#991B1B" stroke="#450A0A" strokeWidth="2" strokeLinejoin="round" />
          <rect x="23" y="16" width="18" height="14" rx="5" fill="#B91C1C" stroke="#450A0A" strokeWidth="2" />
          <circle cx="28" cy="22" r="1.7" fill="#FEF08A" />
          <circle cx="36" cy="22" r="1.7" fill="#FEF08A" />
          {/* Bruiser molten mace */}
          <path d="M44 42L53 31" stroke="#78350F" strokeWidth="3" strokeLinecap="round" />
          <circle cx="53" cy="29" r="5.5" fill="#F97316" stroke="#450A0A" strokeWidth="2" />
        </g>
      );
    case 'falcon':
      return (
        <g>
          {/* Raptor wings */}
          <path d="M9 28L25 32L20 44L9 28Z" fill="#0284C7" stroke="#0C4A6E" strokeWidth="1.8" />
          <path d="M55 28L39 32L44 44L55 28Z" fill="#0284C7" stroke="#0C4A6E" strokeWidth="1.8" />
          <ellipse cx="32" cy="34" rx="9" ry="12" fill="#38BDF8" stroke="#0C4A6E" strokeWidth="2" />
          <circle cx="32" cy="20" r="8.5" fill="#0369A1" stroke="#0C4A6E" strokeWidth="2" />
          {/* Beak & visor */}
          <path d="M30 21L36 23L30 25Z" fill="#FACC15" stroke="#92400E" strokeWidth="1.2" />
          <circle cx="28.5" cy="19" r="1.5" fill="#FFFFFF" />
          {/* Marksman wind bow */}
          <path d="M47 22C54 29 54 41 47 48" fill="none" stroke="#E0F2FE" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M42 35H57" stroke="#FACC15" strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case 'sylph':
      return (
        <g>
          {/* Swirling wind ribbon */}
          <path d="M14 44C20 50 44 50 50 42C53 38 46 34 42 37" fill="none" stroke="#7DD3FC" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M22 44L27 25H37L42 44H22Z" fill="#0EA5E9" stroke="#075985" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="32" cy="19" r="8.5" fill="#E0F2FE" stroke="#0369A1" strokeWidth="2" />
          <path d="M24 16L32 10L40 16" fill="#38BDF8" stroke="#0369A1" strokeWidth="1.6" />
          <circle cx="29" cy="19.5" r="1.4" fill="#0369A1" />
          <circle cx="35" cy="19.5" r="1.4" fill="#0369A1" />
          {/* Mage wind staff */}
          <path d="M49 16V49" stroke="#0369A1" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="49" cy="15" r="4.5" fill="#BAE6FD" stroke="#0284C7" strokeWidth="1.8" />
        </g>
      );
    case 'swallow':
      return (
        <g>
          {/* Forked tail */}
          <path d="M23 43L15 51L26 46L33 52L35 43Z" fill="#0369A1" stroke="#0C4A6E" strokeWidth="1.6" />
          <ellipse cx="32" cy="34" rx="9" ry="10.5" fill="#0284C7" stroke="#0C4A6E" strokeWidth="2" />
          <ellipse cx="32" cy="35" rx="5.5" ry="6.5" fill="#F8FAFC" />
          <circle cx="32" cy="21" r="8" fill="#0369A1" stroke="#0C4A6E" strokeWidth="2" />
          <path d="M31 21L36 22.5L31 24Z" fill="#FBBF24" />
          <circle cx="29" cy="19.5" r="1.4" fill="#FFFFFF" />
          {/* Twin gale daggers */}
          <path d="M13 24L22 35M51 24L42 35" stroke="#BAE6FD" strokeWidth="3" strokeLinecap="round" />
        </g>
      );
    case 'turtle':
      return (
        <g>
          {/* Heavy stone shell */}
          <path d="M14 45C14 29 22 21 32 21C42 21 50 29 50 45H14Z" fill="#475569" stroke="#1E293B" strokeWidth="2.2" />
          <path d="M22 30L32 25L42 30L39 41H25L22 30Z" fill="#94A3B8" stroke="#334155" strokeWidth="1.5" />
          {/* Head */}
          <circle cx="20" cy="29" r="6.5" fill="#64748B" stroke="#1E293B" strokeWidth="2" />
          <circle cx="18.5" cy="28" r="1.4" fill="#FEF08A" />
          {/* Defender tower shield */}
          <rect x="40" y="27" width="13" height="20" rx="3" fill="#CBD5E1" stroke="#1E293B" strokeWidth="2" />
          <path d="M46.5 31V43M43 37H50" stroke="#334155" strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case 'armadillo':
      return (
        <g>
          {/* Segmented armor back */}
          <path d="M12 45C14 27 24 20 36 22C46 24 51 33 50 45H12Z" fill="#64748B" stroke="#1E293B" strokeWidth="2" />
          <path d="M21 25C24 31 24 39 23 45M30 22C33 30 33 39 32 45M39 24C41 31 41 39 40 45" stroke="#CBD5E1" strokeWidth="2" />
          <ellipse cx="45" cy="34" rx="7" ry="5.5" fill="#94A3B8" stroke="#1E293B" strokeWidth="1.8" />
          <circle cx="47" cy="33" r="1.4" fill="#0F172A" />
          {/* Bruiser boulder claws */}
          <path d="M12 45L8 50M17 46L14 51M46 46L50 51" stroke="#E2E8F0" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      );
    case 'golem':
      return (
        <g>
          {/* Floating monolith shoulders */}
          <polygon points="11,34 21,23 23,44 13,47" fill="#475569" stroke="#1E293B" strokeWidth="2" />
          <polygon points="53,34 43,23 41,44 51,47" fill="#475569" stroke="#1E293B" strokeWidth="2" />
          {/* Core body */}
          <polygon points="22,16 42,16 45,45 19,45" fill="#64748B" stroke="#0F172A" strokeWidth="2" />
          {/* Glowing arcane rune crystal */}
          <polygon points="32,26 38,34 32,42 26,34" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="1.5" />
          <rect x="26" y="19" width="4" height="2.5" rx="1" fill="#38BDF8" />
          <rect x="34" y="19" width="4" height="2.5" rx="1" fill="#38BDF8" />
        </g>
      );
    case 'wolf':
      return (
        <g>
          {/* Lupine ears */}
          <polygon points="20,20 23,8 30,16" fill="#475569" stroke="#0F172A" strokeWidth="1.8" />
          <polygon points="44,20 41,8 34,16" fill="#475569" stroke="#0F172A" strokeWidth="1.8" />
          <path d="M18 47L23 28H41L46 47H18Z" fill="#991B1B" stroke="#450A0A" strokeWidth="2" />
          <circle cx="32" cy="22" r="9.5" fill="#64748B" stroke="#0F172A" strokeWidth="2" />
          <polygon points="28,24 36,24 32,29" fill="#E2E8F0" />
          <circle cx="28" cy="20" r="1.5" fill="#FCA5A5" />
          <circle cx="36" cy="20" r="1.5" fill="#FCA5A5" />
          {/* Swordsman katana */}
          <path d="M44 43L57 18" stroke="#F8FAFC" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M42 40L48 44" stroke="#B91C1C" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );
    case 'lynx':
      return (
        <g>
          {/* Tufted lynx ears */}
          <polygon points="20,21 19,8 29,16" fill="#B45309" stroke="#451A03" strokeWidth="1.8" />
          <polygon points="44,21 45,8 35,16" fill="#B45309" stroke="#451A03" strokeWidth="1.8" />
          <path d="M19 46L24 29H40L45 46H19Z" fill="#7F1D1D" stroke="#450A0A" strokeWidth="2" />
          <circle cx="32" cy="22" r="9" fill="#D97706" stroke="#451A03" strokeWidth="2" />
          {/* Visor eyes */}
          <rect x="24" y="19" width="16" height="4.5" rx="2" fill="#0F172A" />
          <circle cx="28" cy="21.2" r="1.4" fill="#F87171" />
          <circle cx="36" cy="21.2" r="1.4" fill="#F87171" />
          {/* Marksman crossbow */}
          <path d="M42 35H57M50 27C55 31 55 39 50 43" fill="none" stroke="#FDE68A" strokeWidth="2.6" strokeLinecap="round" />
        </g>
      );
    case 'badger':
      return (
        <g>
          <path d="M14 47C15 32 22 27 32 27C42 27 49 32 50 47H14Z" fill="#1E293B" stroke="#0F172A" strokeWidth="2" />
          <ellipse cx="32" cy="22" rx="11" ry="9.5" fill="#F8FAFC" stroke="#0F172A" strokeWidth="2" />
          {/* Badger stripes */}
          <path d="M25 14L27 29M39 14L37 29" stroke="#0F172A" strokeWidth="4.2" strokeLinecap="round" />
          <circle cx="26.5" cy="21" r="1.4" fill="#EF4444" />
          <circle cx="37.5" cy="21" r="1.4" fill="#EF4444" />
          {/* Spiked gauntlets */}
          <circle cx="15" cy="43" r="5" fill="#991B1B" stroke="#450A0A" strokeWidth="1.8" />
          <circle cx="49" cy="43" r="5" fill="#991B1B" stroke="#450A0A" strokeWidth="1.8" />
        </g>
      );
    case 'owl':
      return (
        <g>
          {/* Crescent brow feathers */}
          <path d="M19 15L26 20L32 16L38 20L45 15L41 24H23L19 15Z" fill="#0F766E" stroke="#134E4A" strokeWidth="1.8" strokeLinejoin="round" />
          <ellipse cx="32" cy="35" rx="11" ry="12" fill="#14B8A6" stroke="#134E4A" strokeWidth="2" />
          <ellipse cx="32" cy="37" rx="6.5" ry="8" fill="#CCFBF1" />
          <circle cx="27.5" cy="23" r="3.6" fill="#FEF08A" stroke="#134E4A" strokeWidth="1.4" />
          <circle cx="36.5" cy="23" r="3.6" fill="#FEF08A" stroke="#134E4A" strokeWidth="1.4" />
          <circle cx="27.5" cy="23" r="1.4" fill="#0F172A" />
          <circle cx="36.5" cy="23" r="1.4" fill="#0F172A" />
          {/* Mage moonlit tome */}
          <rect x="44" y="33" width="11" height="13" rx="2" fill="#5EEAD4" stroke="#134E4A" strokeWidth="1.8" />
          <path d="M49.5 36V43M46.5 39.5H52.5" stroke="#0F766E" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      );
    case 'axolotl':
      return (
        <g>
          {/* Frilled gill plumes */}
          <path d="M18 18L10 14M17 22L9 22M18 26L11 29" stroke="#F472B6" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M46 18L54 14M47 22L55 22M46 26L53 29" stroke="#F472B6" strokeWidth="3.2" strokeLinecap="round" />
          <ellipse cx="32" cy="36" rx="10.5" ry="10.5" fill="#2DD4BF" stroke="#115E59" strokeWidth="2" />
          <ellipse cx="32" cy="22" rx="11" ry="8.5" fill="#FBCFE8" stroke="#9D174D" strokeWidth="2" />
          <circle cx="27.5" cy="21" r="1.5" fill="#0F172A" />
          <circle cx="36.5" cy="21" r="1.5" fill="#0F172A" />
          <path d="M29 25C31 26.5 33 26.5 35 25" stroke="#9D174D" strokeWidth="1.6" strokeLinecap="round" />
          {/* Defender lotus shield */}
          <path d="M41 31L53 35V43C53 48 47 51.5 47 51.5C47 51.5 41 48 41 43V31Z" fill="#99F6E4" stroke="#0F766E" strokeWidth="2" />
        </g>
      );
    case 'mantis':
      return (
        <g>
          <path d="M24 47L28 28H36L40 47H24Z" fill="#0D9488" stroke="#134E4A" strokeWidth="2" />
          {/* Triangular mantis head */}
          <polygon points="22,16 42,16 32,29" fill="#5EEAD4" stroke="#115E59" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="26.5" cy="19" r="2.2" fill="#0F172A" />
          <circle cx="37.5" cy="19" r="2.2" fill="#0F172A" />
          <path d="M28 16L24 9M36 16L40 9" stroke="#115E59" strokeWidth="1.8" strokeLinecap="round" />
          {/* Twin scythe blades */}
          <path d="M21 31L10 23L14 39Z" fill="#CCFBF1" stroke="#0F766E" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M43 31L54 23L50 39Z" fill="#CCFBF1" stroke="#0F766E" strokeWidth="1.8" strokeLinejoin="round" />
        </g>
      );
    case 'kitsune':
      return (
        <g>
          {/* Radiant golden fox tails */}
          <path d="M18 44C10 38 10 27 17 24C19 29 21 36 22 44Z" fill="#FDE047" stroke="#B45309" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M46 44C54 38 54 27 47 24C45 29 43 36 42 44Z" fill="#FDE047" stroke="#B45309" strokeWidth="1.6" strokeLinejoin="round" />
          {/* Fox ears */}
          <polygon points="21,21 20,8 29,16" fill="#F59E0B" stroke="#92400E" strokeWidth="1.8" strokeLinejoin="round" />
          <polygon points="43,21 44,8 35,16" fill="#F59E0B" stroke="#92400E" strokeWidth="1.8" strokeLinejoin="round" />
          {/* Cloak & head */}
          <path d="M21 47L26 28H38L43 47H21Z" fill="#DB2777" stroke="#831843" strokeWidth="2" />
          <ellipse cx="32" cy="22" rx="9" ry="8" fill="#FEF3C7" stroke="#B45309" strokeWidth="2" />
          <circle cx="28.5" cy="21" r="1.5" fill="#DB2777" />
          <circle cx="35.5" cy="21" r="1.5" fill="#DB2777" />
          <polygon points="30.5,24 33.5,24 32,26" fill="#92400E" />
          {/* Twin dawn daggers */}
          <path d="M13 31L23 37L16 42Z" fill="#FCE7F3" stroke="#9D174D" strokeWidth="1.5" />
          <path d="M51 31L41 37L48 42Z" fill="#FCE7F3" stroke="#9D174D" strokeWidth="1.5" />
        </g>
      );
    case 'griffin':
      return (
        <g>
          {/* Radiant golden wings */}
          <path d="M8 26L24 31L19 44L8 26Z" fill="#F59E0B" stroke="#92400E" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M56 26L40 31L45 44L56 26Z" fill="#F59E0B" stroke="#92400E" strokeWidth="1.8" strokeLinejoin="round" />
          {/* Armored torso & crest */}
          <path d="M22 47L25 27H39L42 47H22Z" fill="#FBBF24" stroke="#92400E" strokeWidth="2" />
          <path d="M26 13L32 7L38 13L35 18H29L26 13Z" fill="#FDE047" stroke="#B45309" strokeWidth="1.5" />
          <circle cx="32" cy="22" r="8.5" fill="#FEF3C7" stroke="#92400E" strokeWidth="2" />
          {/* Sharp golden beak & assassin visor */}
          <path d="M30 22L36 24L30 26Z" fill="#D97706" stroke="#78350F" strokeWidth="1.2" />
          <circle cx="28.5" cy="20" r="1.5" fill="#BE185D" />
          {/* Crimson dawn talons */}
          <path d="M21 44L14 50M43 44L50 50" stroke="#DB2777" strokeWidth="2.8" strokeLinecap="round" />
        </g>
      );
    case 'kodiak':
      return (
        <g>
          {/* Broad forest bear torso & bark armor */}
          <path d="M13 48C13 31 20 24 32 24C44 24 51 31 51 48H13Z" fill="#78350F" stroke="#451A03" strokeWidth="2" />
          <path d="M23 32L32 28L41 32L39 46H25L23 32Z" fill="#15803D" stroke="#052E16" strokeWidth="1.6" />
          {/* Round bear ears */}
          <circle cx="21" cy="14" r="4" fill="#92400E" stroke="#451A03" strokeWidth="1.8" />
          <circle cx="43" cy="14" r="4" fill="#92400E" stroke="#451A03" strokeWidth="1.8" />
          {/* Bear head & muzzle */}
          <circle cx="32" cy="21" r="10.5" fill="#92400E" stroke="#451A03" strokeWidth="2" />
          <ellipse cx="32" cy="24" rx="5.8" ry="4.5" fill="#FDE68A" />
          <polygon points="30,22.5 34,22.5 32,24.8" fill="#1E293B" />
          <circle cx="28" cy="19" r="1.5" fill="#FEF08A" />
          <circle cx="36" cy="19" r="1.5" fill="#FEF08A" />
          {/* Bruiser gauntlet (left) & Defender oak-steel shield (right) */}
          <rect x="9" y="38" width="10" height="10" rx="3" fill="#B45309" stroke="#451A03" strokeWidth="1.8" />
          <path d="M41 30L54 34V42C54 47.5 47.5 51.5 47.5 51.5C47.5 51.5 41 47.5 41 42V30Z" fill="#1D4ED8" stroke="#1E3A8A" strokeWidth="1.8" />
          <path d="M47.5 34V47M44 39.5H51" stroke="#BFDBFE" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      );
    case 'drake':
      return (
        <g>
          {/* Twin sky-flame wings */}
          <path d="M7 28L23 30L18 43L7 28Z" fill="#0284C7" stroke="#0C4A6E" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M57 28L41 30L46 43L57 28Z" fill="#EA580C" stroke="#7C2D12" strokeWidth="1.8" strokeLinejoin="round" />
          {/* Swept horns & drake head */}
          <path d="M24 17L18 8L28 14M40 17L46 8L36 14" fill="#F59E0B" stroke="#7C2D12" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M22 47L26 27H38L42 47H22Z" fill="#6D28D9" stroke="#4C1D95" strokeWidth="2" />
          <ellipse cx="32" cy="21" rx="9" ry="8" fill="#DC2626" stroke="#7F1D1D" strokeWidth="2" />
          <circle cx="28.5" cy="20" r="1.6" fill="#7DD3FC" />
          <circle cx="35.5" cy="20" r="1.6" fill="#FDE047" />
          {/* Sky-flame arcane orb */}
          <circle cx="50" cy="42" r="5.5" fill="#38BDF8" stroke="#C2410C" strokeWidth="2" />
          <circle cx="50" cy="42" r="2.3" fill="#FEF08A" />
        </g>
      );
    case 'beetle':
      return (
        <g>
          {/* Armored scarab shell & legs */}
          <path d="M16 32L10 27M16 39L10 43M48 32L54 27M48 39L54 43" stroke="#3B0764" strokeWidth="2.2" strokeLinecap="round" />
          <ellipse cx="32" cy="36" rx="14" ry="12" fill="#7E22CE" stroke="#3B0764" strokeWidth="2" />
          <path d="M32 24V48" stroke="#D8B4FE" strokeWidth="1.5" />
          {/* Beetle head & royal horn */}
          <circle cx="32" cy="21" r="8.5" fill="#581C87" stroke="#3B0764" strokeWidth="2" />
          <path d="M29 14L32 5L35 14" fill="#FDE047" stroke="#92400E" strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="28.5" cy="20.5" r="1.5" fill="#FDE047" />
          <circle cx="35.5" cy="20.5" r="1.5" fill="#FDE047" />
          {/* Defender rune shield */}
          <path d="M40 31L51 35V42C51 46 46 49.5 45.5 50C45 49.5 40 46 40 42V31Z" fill="#C084FC" stroke="#4C1D95" strokeWidth="1.8" />
        </g>
      );
    case 'toad':
      return (
        <g>
          {/* Mystic toad body */}
          <ellipse cx="32" cy="37" rx="14.5" ry="11" fill="#6D28D9" stroke="#3B0764" strokeWidth="2" />
          <ellipse cx="32" cy="40" rx="9" ry="6.5" fill="#E9D5FF" />
          {/* Raised eyes & hood */}
          <circle cx="23" cy="22" r="5.5" fill="#7E22CE" stroke="#3B0764" strokeWidth="1.8" />
          <circle cx="41" cy="22" r="5.5" fill="#7E22CE" stroke="#3B0764" strokeWidth="1.8" />
          <circle cx="23" cy="22" r="2.2" fill="#FDE047" />
          <circle cx="41" cy="22" r="2.2" fill="#FDE047" />
          <path d="M23 28Q32 33 41 28" fill="none" stroke="#3B0764" strokeWidth="1.8" strokeLinecap="round" />
          {/* Floating spore dart */}
          <circle cx="51" cy="32" r="4.5" fill="#A855F7" stroke="#581C87" strokeWidth="1.6" />
          <circle cx="51" cy="32" r="1.8" fill="#FEF08A" />
        </g>
      );
    case 'raven':
      return (
        <g>
          {/* Dark violet cloak wings */}
          <path d="M10 34L24 26L21 46L10 34Z" fill="#4C1D95" stroke="#2E1065" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M54 34L40 26L43 46L54 34Z" fill="#4C1D95" stroke="#2E1065" strokeWidth="1.8" strokeLinejoin="round" />
          {/* Robed torso & raven head */}
          <path d="M22 48L25 27H39L42 48H22Z" fill="#581C87" stroke="#2E1065" strokeWidth="2" />
          <circle cx="32" cy="21" r="8.5" fill="#1E1B4B" stroke="#0F172A" strokeWidth="2" />
          <polygon points="32,22 42,24.5 32,27" fill="#F59E0B" stroke="#92400E" strokeWidth="1.2" />
          <circle cx="29" cy="19.5" r="1.6" fill="#E879F9" />
          <circle cx="35.5" cy="19.5" r="1.6" fill="#E879F9" />
          {/* Summoner rune staff */}
          <path d="M49 47L49 19" stroke="#92400E" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="49" cy="16" r="5" fill="#C084FC" stroke="#581C87" strokeWidth="1.8" />
          <circle cx="49" cy="16" r="2" fill="#FEF08A" />
        </g>
      );
  }
}

export const SpecialUnitVector: React.FC<{
  kind: SpecialUnitId;
  team?: UnitTeam | 'neutral';
  factionId?: FactionId;
  size?: number;
  className?: string;
}> = ({ kind, team = 'neutral', factionId, size = 44, className = '' }) => {
  const accentHex = factionId ? FACTIONS[factionId].colorHex : '#008069';
  const ringStroke =
    team === 'player' ? '#008069' : team === 'bot' ? '#B91C1C' : accentHex;
  const pedestalFill =
    team === 'player' ? '#D1FAE5' : team === 'bot' ? '#FEE2E2' : '#FEF3C7';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={`shrink-0 ${team === 'bot' ? '-scale-x-100' : ''} ${className}`}
      aria-hidden="true"
    >
      <ellipse
        cx="32"
        cy="51.5"
        rx="22"
        ry="6.5"
        fill={pedestalFill}
        stroke={ringStroke}
        strokeWidth="2.4"
      />
      {kind === 'creep_imp' && (
        <g>
          <polygon points="20,21 15,9 26,17" fill="#65A30D" stroke="#365314" strokeWidth="1.8" />
          <polygon points="44,21 49,9 38,17" fill="#65A30D" stroke="#365314" strokeWidth="1.8" />
          <path d="M20 47L24 29H40L44 47H20Z" fill="#4D7C0F" stroke="#365314" strokeWidth="2" />
          <circle cx="32" cy="23" r="9.5" fill="#84CC16" stroke="#365314" strokeWidth="2" />
          <circle cx="28.5" cy="22" r="1.7" fill="#DC2626" />
          <circle cx="35.5" cy="22" r="1.7" fill="#DC2626" />
          <path d="M28 27L30 25L32 27L34 25L36 27" fill="none" stroke="#FFFFFF" strokeWidth="1.5" />
          <path d="M44 41L55 28" stroke="#78350F" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
      {kind === 'creep_boar' && (
        <g>
          <ellipse cx="32" cy="35" rx="14" ry="11" fill="#78350F" stroke="#451A03" strokeWidth="2" />
          <circle cx="32" cy="25" r="9.5" fill="#92400E" stroke="#451A03" strokeWidth="2" />
          <ellipse cx="32" cy="28" rx="5.5" ry="4" fill="#FDBA74" stroke="#7C2D12" strokeWidth="1.4" />
          <path d="M22 29C17 26 17 21 21 20M42 29C47 26 47 21 43 20" fill="none" stroke="#FEF3C7" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="27.5" cy="22" r="1.6" fill="#EF4444" />
          <circle cx="36.5" cy="22" r="1.6" fill="#EF4444" />
        </g>
      )}
      {kind === 'creep_boss' && (
        <g>
          {/* Crowned Monster Boss */}
          <path d="M21 14L25 7L32 12L39 7L43 14Z" fill="#FBBF24" stroke="#92400E" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M12 47C12 29 20 22 32 22C44 22 52 29 52 47H12Z" fill="#7F1D1D" stroke="#450A0A" strokeWidth="2.2" />
          <polygon points="10,27 21,21 20,38" fill="#991B1B" stroke="#450A0A" strokeWidth="1.8" />
          <polygon points="54,27 43,21 44,38" fill="#991B1B" stroke="#450A0A" strokeWidth="1.8" />
          <rect x="22" y="14" width="20" height="15" rx="5" fill="#B91C1C" stroke="#450A0A" strokeWidth="2" />
          <circle cx="27.5" cy="20.5" r="2" fill="#FEF08A" />
          <circle cx="36.5" cy="20.5" r="2" fill="#FEF08A" />
          <path d="M27 25.5H37" stroke="#FEF08A" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="32" cy="37" r="4.5" fill="#F97316" stroke="#FEF08A" strokeWidth="1.5" />
        </g>
      )}
      {kind === 'archer_tower' && (
        <g>
          {/* Stone Tower Base & Battlements */}
          <path d="M20 48L23 23H41L44 48H20Z" fill="#94A3B8" stroke="#334155" strokeWidth="2" />
          <rect x="19" y="17" width="26" height="7" rx="1.5" fill="#CBD5E1" stroke="#334155" strokeWidth="2" />
          <path d="M22 17V13H26V17M30 17V13H34V17M38 17V13H42V17" fill="#CBD5E1" stroke="#334155" strokeWidth="1.6" />
          {/* Faction Banner */}
          <path d="M28 28H36V41L32 38L28 41V28Z" fill={accentHex} stroke="#FFFFFF" strokeWidth="1.2" />
          {/* Top Mounted Ballista Bow */}
          <path d="M25 12C30 7 34 7 39 12" fill="none" stroke="#92400E" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M32 6V16" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
          <polygon points="32,4 29.5,8.5 34.5,8.5" fill="#FDE047" stroke="#92400E" strokeWidth="1" />
        </g>
      )}
      {kind === 'summon_beetle' && (
        <g>
          <path d="M22 36L16 32M22 42L16 45M42 36L48 32M42 42L48 45" stroke="#4C1D95" strokeWidth="2" strokeLinecap="round" />
          <ellipse cx="32" cy="39" rx="10" ry="8.5" fill="#9333EA" stroke="#3B0764" strokeWidth="1.8" />
          <circle cx="32" cy="28" r="6" fill="#6B21A8" stroke="#3B0764" strokeWidth="1.8" />
          <path d="M30 22.5L32 16L34 22.5" fill="#FDE047" stroke="#92400E" strokeWidth="1.2" />
          <circle cx="29.8" cy="27.5" r="1.2" fill="#FEF08A" />
          <circle cx="34.2" cy="27.5" r="1.2" fill="#FEF08A" />
        </g>
      )}
      {kind === 'summon_tadpole' && (
        <g>
          <path d="M32 42Q42 45 48 37" fill="none" stroke="#7E22CE" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="28" cy="35" r="9.5" fill="#A855F7" stroke="#4C1D95" strokeWidth="1.8" />
          <circle cx="24.5" cy="32.5" r="1.8" fill="#FEF08A" />
          <circle cx="31.5" cy="32.5" r="1.8" fill="#FEF08A" />
          <path d="M25.5 38Q28 40 30.5 38" fill="none" stroke="#FFFFFF" strokeWidth="1.3" strokeLinecap="round" />
        </g>
      )}
      {kind === 'summon_crow' && (
        <g>
          <path d="M16 36L25 30L24 44L16 36Z" fill="#581C87" stroke="#2E1065" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M48 36L39 30L40 44L48 36Z" fill="#581C87" stroke="#2E1065" strokeWidth="1.6" strokeLinejoin="round" />
          <ellipse cx="32" cy="37" rx="8.5" ry="9" fill="#312E81" stroke="#1E1B4B" strokeWidth="1.8" />
          <circle cx="32" cy="25" r="6.5" fill="#1E1B4B" stroke="#0F172A" strokeWidth="1.8" />
          <polygon points="32,26 39,27.5 32,29" fill="#FBBF24" />
          <circle cx="29.8" cy="24" r="1.3" fill="#E879F9" />
          <circle cx="34.2" cy="24" r="1.3" fill="#E879F9" />
        </g>
      )}
    </svg>
  );
};

export const MiniChessHeroVector: React.FC<{
  heroId: HeroId;
  team?: UnitTeam | 'neutral';
  size?: number;
  className?: string;
}> = ({ heroId, team = 'neutral', size = 44, className = '' }) => {
  const hero = HERO_BY_ID[heroId];
  const faction = FACTIONS[hero.faction];
  const extraFaction = hero.extraFaction ? FACTIONS[hero.extraFaction] : null;

  const ringStroke =
    team === 'player' ? '#008069' : team === 'bot' ? '#DC2626' : faction.colorHex;
  const pedestalFill =
    team === 'player' ? '#D1FAE5' : team === 'bot' ? '#FEE2E2' : faction.bgTint;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={`shrink-0 ${team === 'bot' ? '-scale-x-100' : ''} ${className}`}
      aria-hidden="true"
    >
      {/* Team / Faction Base Pedestal */}
      <ellipse cx="32" cy="51.5" rx="22" ry="6.5" fill={pedestalFill} stroke={ringStroke} strokeWidth="2.4" />
      {extraFaction && team === 'neutral' && (
        <path
          d="M32 45A22 6.5 0 0 1 54 51.5A22 6.5 0 0 1 32 58"
          fill="none"
          stroke={extraFaction.colorHex}
          strokeWidth="2.4"
        />
      )}
      <HeroIllustration heroId={heroId} />
    </svg>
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
      className={`relative rounded-full flex items-center justify-center shrink-0 border-2 overflow-hidden ${
        eliminated ? 'opacity-45 grayscale bg-slate-100 border-slate-300' : 'bg-white'
      }`}
      style={{
        width: size,
        height: size,
        borderColor: eliminated ? '#94A3B8' : isPlayer ? '#008069' : accentHex,
      }}
    >
      <MiniChessHeroVector
        heroId={heroId}
        team={isPlayer ? 'player' : 'bot'}
        size={Math.max(24, size - 4)}
      />
      {eliminated && (
        <span className="absolute inset-0 flex items-center justify-center bg-white/55">
          <EliminatedVectorIcon className="w-4 h-4" />
        </span>
      )}
    </div>
  );
};

export const CommanderVectorIcon: React.FC<{
  commanderId: CommanderId;
  size?: number;
  className?: string;
}> = ({ commanderId, size = 40, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      className={`shrink-0 ${className}`}
      fill="none"
      aria-hidden="true"
    >
      {commanderId === 'brave' && (
        <g>
          <circle cx="24" cy="24" r="21" fill="#FEE2E2" stroke="#DC2626" strokeWidth="2.2" />
          {/* Crimson Warlord Crest & Crossed Blades */}
          <path d="M13 33L33 13" stroke="#991B1B" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M35 33L15 13" stroke="#DC2626" strokeWidth="2.8" strokeLinecap="round" />
          <path
            d="M17 20C17 14.5 20.2 11 24 11C27.8 11 31 14.5 31 20V27L24 34L17 27V20Z"
            fill="#EF4444"
            stroke="#7F1D1D"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M24 14L26.2 19.5L31 20.5L26.8 23.8L27.8 29L24 26.2L20.2 29L21.2 23.8L17 20.5L21.8 19.5L24 14Z" fill="#FEF08A" />
        </g>
      )}
      {commanderId === 'lovely' && (
        <g>
          <circle cx="24" cy="24" r="21" fill="#FCE7F3" stroke="#DB2777" strokeWidth="2.2" />
          {/* Golden Crown & Radiant Heart Charm */}
          <path
            d="M16 15L19.5 19L24 13L28.5 19L32 15L30.5 22H17.5L16 15Z"
            fill="#FBBF24"
            stroke="#B45309"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M24 36.5C24 36.5 14 30.2 14 23.5C14 20.3 16.5 18 19.4 18C21.3 18 23 19 24 20.5C25 19 26.7 18 28.6 18C31.5 18 34 20.3 34 23.5C34 30.2 24 36.5 24 36.5Z"
            fill="#EC4899"
            stroke="#9D174D"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <circle cx="20" cy="23.5" r="1.6" fill="#FCE7F3" />
        </g>
      )}
      {commanderId === 'genius' && (
        <g>
          <circle cx="24" cy="24" r="21" fill="#EDE9FE" stroke="#7C3AED" strokeWidth="2.2" />
          {/* Arcane Orbit & Crystal Core */}
          <ellipse
            cx="24"
            cy="24"
            rx="16"
            ry="6.5"
            transform="rotate(-28 24 24)"
            stroke="#8B5CF6"
            strokeWidth="1.7"
          />
          <ellipse
            cx="24"
            cy="24"
            rx="16"
            ry="6.5"
            transform="rotate(28 24 24)"
            stroke="#6D28D9"
            strokeWidth="1.7"
          />
          <polygon
            points="24,10 30,22 24,38 18,22"
            fill="#7C3AED"
            stroke="#4C1D95"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <polygon points="24,14 27,22 24,31 21,22" fill="#DDD6FE" />
        </g>
      )}
      {commanderId === 'hardy' && (
        <g>
          <circle cx="24" cy="24" r="21" fill="#CCFBF1" stroke="#0F766E" strokeWidth="2.2" />
          {/* Iron Bastion Greatshield */}
          <path
            d="M24 10L35 14.5V23.5C35 30.8 30.2 35.8 24 38.2C17.8 35.8 13 30.8 13 23.5V14.5L24 10Z"
            fill="#14B8A6"
            stroke="#115E59"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M24 14V34M16.5 22.5H31.5"
            stroke="#F0FDFA"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <circle cx="24" cy="22.5" r="3.2" fill="#FDE68A" stroke="#115E59" strokeWidth="1.4" />
        </g>
      )}
    </svg>
  );
};
