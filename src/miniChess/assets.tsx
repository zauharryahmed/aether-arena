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

/* Shared 2.5D Hand-Painted Pedestal with Extruded Thickness & Cel Rim */
function PaintedPedestal({
  pedestalFill,
  ringStroke,
  extraRimHex,
}: {
  pedestalFill: string;
  ringStroke: string;
  extraRimHex?: string | null;
}) {
  return (
    <g>
      {/* Cast Ground Contact Shadow */}
      <ellipse cx="32" cy="56.5" rx="23" ry="5.5" fill="#1E1813" fillOpacity="0.28" />
      {/* Extruded 2.5D Stone Base Side */}
      <path
        d="M10 51.5V54.8C10 58.6 19.8 61.5 32 61.5C44.2 61.5 54 58.6 54 54.8V51.5Z"
        fill="#3A2F26"
        stroke="#1E1813"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Top Painted Surface */}
      <ellipse
        cx="32"
        cy="51"
        rx="22"
        ry="6.6"
        fill={pedestalFill}
        stroke={ringStroke}
        strokeWidth="2.4"
      />
      {/* Inner Warm Key Highlight */}
      <ellipse cx="29" cy="49.5" rx="14" ry="3.2" fill="#FFFFFF" fillOpacity="0.32" />
      {extraRimHex && (
        <path
          d="M32 44.4A22 6.6 0 0 1 54 51"
          fill="none"
          stroke={extraRimHex}
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      )}
    </g>
  );
}

/* Cel-Shaded Top-Left Rim & Shadow Overlay Helper */
function CelOverlay() {
  return (
    <g pointerEvents="none">
      {/* Subtle warm top-left cel glint */}
      <path
        d="M22 18C24.5 14.5 29 12.8 33.5 13.5"
        stroke="#FFFDF5"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.45"
      />
      {/* Cool bottom-right contact shadow on pedestal */}
      <ellipse cx="34" cy="50" rx="12.5" ry="3.4" fill="#1E1813" fillOpacity="0.24" />
    </g>
  );
}

function HeroIllustration({ heroId }: { heroId: HeroId }) {
  const ink = '#1E1813';
  switch (heroId) {
    case 'gorilla':
      return (
        <g>
          <path d="M13 48C13 33 21 26 32 26C43 26 51 33 51 48H13Z" fill="#334155" stroke={ink} strokeWidth="2.2" />
          <path d="M32 26C43 26 51 33 51 48H38C38 38 36 30 32 26Z" fill="#1E293B" fillOpacity="0.55" />
          <path d="M22 33C26 30 38 30 42 33L40 46H24L22 33Z" fill="#64748B" />
          <circle cx="32" cy="22" r="10.5" fill="#1E293B" stroke={ink} strokeWidth="2.2" />
          <path d="M23 18C25 13 32 12 37 14" stroke="#94A3B8" strokeWidth="1.6" strokeLinecap="round" opacity="0.6" />
          <ellipse cx="32" cy="24.5" rx="7" ry="5.5" fill="#94A3B8" />
          <circle cx="28.5" cy="21.5" r="1.6" fill="#FEF08A" />
          <circle cx="35.5" cy="21.5" r="1.6" fill="#FEF08A" />
          <path d="M29 26.5H35" stroke={ink} strokeWidth="1.6" strokeLinecap="round" />
          <path d="M40 31L53 35V43C53 48 47.5 52 46.5 52.5C45.5 52 40 48 40 43V31Z" fill="#16A34A" stroke={ink} strokeWidth="2.1" />
          <path d="M46.5 34V49M42 40H51" stroke="#DCFCE7" strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case 'orangutan':
      return (
        <g>
          <path d="M12 48C13 33 20 27 32 27C44 27 51 33 52 48H12Z" fill="#C2410C" stroke={ink} strokeWidth="2.2" />
          <path d="M32 27C44 27 51 33 52 48H39C38 38 36 31 32 27Z" fill="#7C2D12" fillOpacity="0.48" />
          <ellipse cx="32" cy="22" rx="11.5" ry="10.5" fill="#EA580C" stroke={ink} strokeWidth="2.2" />
          <circle cx="21" cy="23" r="4" fill="#9A3412" stroke={ink} strokeWidth="1.6" />
          <circle cx="43" cy="23" r="4" fill="#9A3412" stroke={ink} strokeWidth="1.6" />
          <ellipse cx="32" cy="23.5" rx="7" ry="5.8" fill="#FDBA74" />
          <circle cx="29" cy="21" r="1.5" fill={ink} />
          <circle cx="35" cy="21" r="1.5" fill={ink} />
          <path d="M29.5 26C31 27.3 33 27.3 34.5 26" stroke="#7C2D12" strokeWidth="1.7" strokeLinecap="round" />
          <rect x="11" y="40" width="9" height="9" rx="3" fill="#15803D" stroke={ink} strokeWidth="2" />
          <rect x="44" y="40" width="9" height="9" rx="3" fill="#15803D" stroke={ink} strokeWidth="2" />
        </g>
      );
    case 'chameleon':
      return (
        <g>
          <path d="M20 44C11 44 10 34 15 32C19 30 20 35 17 37" fill="none" stroke="#15803D" strokeWidth="4.4" strokeLinecap="round" />
          <ellipse cx="33" cy="37" rx="12" ry="9" fill="#22C55E" stroke={ink} strokeWidth="2.2" />
          <path d="M33 28C40 28 45 32 45 37C45 42 40 46 33 46C37 43 39 39 39 35C39 32 37 29.5 33 28Z" fill="#15803D" fillOpacity="0.45" />
          <path d="M26 20L33 13L39 18L44 24L25 27Z" fill="#16A34A" stroke={ink} strokeWidth="2.1" strokeLinejoin="round" />
          <circle cx="38" cy="22" r="4" fill="#FEF08A" stroke={ink} strokeWidth="1.7" />
          <circle cx="39" cy="22" r="1.6" fill={ink} />
          <path d="M40 28L56 24" stroke="#78350F" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M54 21L59 23.5L55 27" fill="#FDE047" stroke={ink} strokeWidth="1.3" />
        </g>
      );
    case 'phoenix':
      return (
        <g>
          <path d="M8 29C14 21 22 25 26 35L14 42C10 38 7 34 8 29Z" fill="#F97316" stroke={ink} strokeWidth="2" />
          <path d="M56 29C50 21 42 25 38 35L50 42C54 38 57 34 56 29Z" fill="#EA580C" stroke={ink} strokeWidth="2" />
          <path d="M25 14L32 6L39 14L35 19H29L25 14Z" fill="#FACC15" stroke={ink} strokeWidth="1.8" />
          <ellipse cx="32" cy="30" rx="8.5" ry="12" fill="#EA580C" stroke={ink} strokeWidth="2.2" />
          <path d="M32 18C37 18 40.5 23 40.5 30C40.5 37 37 42 32 42C35 38 36 33 36 28C36 23 35 20 32 18Z" fill="#9A3412" fillOpacity="0.45" />
          <path d="M29 22L32 25L35 22" fill="#FEF08A" />
          <circle cx="29" cy="22" r="1.5" fill="#FEF08A" />
          <circle cx="35" cy="22" r="1.5" fill="#FEF08A" />
          <circle cx="49" cy="43" r="6" fill="#FDE047" stroke="#DC2626" strokeWidth="2.1" />
          <circle cx="49" cy="43" r="2.6" fill="#FFFFFF" />
        </g>
      );
    case 'salamander':
      return (
        <g>
          <path d="M18 43C11 45 9 38 14 34" fill="none" stroke="#FB923C" strokeWidth="4.4" strokeLinecap="round" />
          <ellipse cx="31" cy="36" rx="11" ry="10" fill="#DC2626" stroke={ink} strokeWidth="2.2" />
          <circle cx="32" cy="21" r="9" fill="#EF4444" stroke={ink} strokeWidth="2.2" />
          <path d="M32 12C37 12 41 16 41 21C41 26 37 30 32 30C35.5 27.5 37 24.5 37 20.5C37 17 35.5 14 32 12Z" fill="#991B1B" fillOpacity="0.45" />
          <circle cx="28" cy="19" r="1.8" fill="#FDE047" />
          <circle cx="36" cy="19" r="1.8" fill="#FDE047" />
          <path d="M28 24H36" stroke="#FEF08A" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M43 40L56 23L51 42Z" fill="#FDE047" stroke={ink} strokeWidth="2" strokeLinejoin="round" />
          <path d="M13 25L21 38" stroke="#FDBA74" strokeWidth="3.2" strokeLinecap="round" />
        </g>
      );
    case 'basilisk':
      return (
        <g>
          <path d="M22 18L16 10L27 14L32 9L37 14L48 10L42 18Z" fill="#F59E0B" stroke={ink} strokeWidth="2" strokeLinejoin="round" />
          <path d="M18 47L23 26H41L46 47H18Z" fill="#991B1B" stroke={ink} strokeWidth="2.2" strokeLinejoin="round" />
          <rect x="23" y="16" width="18" height="14" rx="5" fill="#B91C1C" stroke={ink} strokeWidth="2.2" />
          <circle cx="28" cy="22" r="1.8" fill="#FEF08A" />
          <circle cx="36" cy="22" r="1.8" fill="#FEF08A" />
          <path d="M44 42L53 31" stroke="#78350F" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="53" cy="29" r="5.5" fill="#F97316" stroke={ink} strokeWidth="2.1" />
        </g>
      );
    case 'falcon':
      return (
        <g>
          <path d="M9 28L25 32L20 44L9 28Z" fill="#0284C7" stroke={ink} strokeWidth="2" />
          <path d="M55 28L39 32L44 44L55 28Z" fill="#0369A1" stroke={ink} strokeWidth="2" />
          <ellipse cx="32" cy="34" rx="9" ry="12" fill="#38BDF8" stroke={ink} strokeWidth="2.2" />
          <circle cx="32" cy="20" r="8.5" fill="#0369A1" stroke={ink} strokeWidth="2.2" />
          <path d="M30 21L36 23L30 25Z" fill="#FACC15" stroke={ink} strokeWidth="1.4" />
          <circle cx="28.5" cy="19" r="1.6" fill="#FFFFFF" />
          <path d="M47 22C54 29 54 41 47 48" fill="none" stroke="#E0F2FE" strokeWidth="3" strokeLinecap="round" />
          <path d="M42 35H57" stroke="#FACC15" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );
    case 'sylph':
      return (
        <g>
          <path d="M14 44C20 50 44 50 50 42C53 38 46 34 42 37" fill="none" stroke="#7DD3FC" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M22 44L27 25H37L42 44H22Z" fill="#0EA5E9" stroke={ink} strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="32" cy="19" r="8.5" fill="#E0F2FE" stroke={ink} strokeWidth="2.2" />
          <path d="M24 16L32 9L40 16" fill="#38BDF8" stroke={ink} strokeWidth="1.8" />
          <circle cx="29" cy="19.5" r="1.4" fill="#0369A1" />
          <circle cx="35" cy="19.5" r="1.4" fill="#0369A1" />
          <path d="M49 16V49" stroke="#0369A1" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="49" cy="15" r="4.5" fill="#BAE6FD" stroke={ink} strokeWidth="1.8" />
        </g>
      );
    case 'swallow':
      return (
        <g>
          <path d="M23 43L15 51L26 46L33 52L35 43Z" fill="#0369A1" stroke={ink} strokeWidth="1.8" />
          <ellipse cx="32" cy="34" rx="9" ry="10.5" fill="#0284C7" stroke={ink} strokeWidth="2.2" />
          <ellipse cx="32" cy="35" rx="5.5" ry="6.5" fill="#F8FAFC" />
          <circle cx="32" cy="21" r="8" fill="#0369A1" stroke={ink} strokeWidth="2.2" />
          <path d="M31 21L36 22.5L31 24Z" fill="#FBBF24" />
          <circle cx="29" cy="19.5" r="1.5" fill="#FFFFFF" />
          <path d="M13 24L22 35M51 24L42 35" stroke="#BAE6FD" strokeWidth="3.2" strokeLinecap="round" />
        </g>
      );
    case 'turtle':
      return (
        <g>
          <path d="M14 45C14 29 22 21 32 21C42 21 50 29 50 45H14Z" fill="#475569" stroke={ink} strokeWidth="2.3" />
          <path d="M22 30L32 25L42 30L39 41H25L22 30Z" fill="#94A3B8" stroke={ink} strokeWidth="1.6" />
          <circle cx="20" cy="29" r="6.5" fill="#64748B" stroke={ink} strokeWidth="2.1" />
          <circle cx="18.5" cy="28" r="1.5" fill="#FEF08A" />
          <rect x="40" y="27" width="13" height="20" rx="3" fill="#CBD5E1" stroke={ink} strokeWidth="2.1" />
          <path d="M46.5 31V43M43 37H50" stroke="#334155" strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case 'armadillo':
      return (
        <g>
          <path d="M12 45C14 27 24 20 36 22C46 24 51 33 50 45H12Z" fill="#64748B" stroke={ink} strokeWidth="2.2" />
          <path d="M21 25C24 31 24 39 23 45M30 22C33 30 33 39 32 45M39 24C41 31 41 39 40 45" stroke="#CBD5E1" strokeWidth="2" />
          <ellipse cx="45" cy="34" rx="7" ry="5.5" fill="#94A3B8" stroke={ink} strokeWidth="2" />
          <circle cx="47" cy="33" r="1.5" fill={ink} />
          <path d="M12 45L8 50M17 46L14 51M46 46L50 51" stroke="#E2E8F0" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      );
    case 'golem':
      return (
        <g>
          <polygon points="11,34 21,23 23,44 13,47" fill="#475569" stroke={ink} strokeWidth="2.2" />
          <polygon points="53,34 43,23 41,44 51,47" fill="#475569" stroke={ink} strokeWidth="2.2" />
          <polygon points="22,16 42,16 45,45 19,45" fill="#64748B" stroke={ink} strokeWidth="2.2" />
          <polygon points="32,26 38,34 32,42 26,34" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="1.6" />
          <rect x="26" y="19" width="4" height="2.6" rx="1" fill="#38BDF8" />
          <rect x="34" y="19" width="4" height="2.6" rx="1" fill="#38BDF8" />
        </g>
      );
    case 'wolf':
      return (
        <g>
          <polygon points="20,20 23,8 30,16" fill="#475569" stroke={ink} strokeWidth="2" />
          <polygon points="44,20 41,8 34,16" fill="#475569" stroke={ink} strokeWidth="2" />
          <path d="M18 47L23 28H41L46 47H18Z" fill="#991B1B" stroke={ink} strokeWidth="2.2" />
          <circle cx="32" cy="22" r="9.5" fill="#64748B" stroke={ink} strokeWidth="2.2" />
          <polygon points="28,24 36,24 32,29" fill="#E2E8F0" />
          <circle cx="28" cy="20" r="1.6" fill="#FCA5A5" />
          <circle cx="36" cy="20" r="1.6" fill="#FCA5A5" />
          <path d="M44 43L57 18" stroke="#F8FAFC" strokeWidth="3.4" strokeLinecap="round" />
          <path d="M42 40L48 44" stroke="#B91C1C" strokeWidth="2.6" strokeLinecap="round" />
        </g>
      );
    case 'lynx':
      return (
        <g>
          <polygon points="20,21 19,8 29,16" fill="#B45309" stroke={ink} strokeWidth="2" strokeLinejoin="round" />
          <polygon points="44,21 45,8 35,16" fill="#B45309" stroke={ink} strokeWidth="2" strokeLinejoin="round" />
          <path d="M19 46L24 29H40L45 46H19Z" fill="#7F1D1D" stroke={ink} strokeWidth="2.2" />
          <circle cx="32" cy="22" r="9" fill="#D97706" stroke={ink} strokeWidth="2.2" />
          <rect x="24" y="19" width="16" height="4.5" rx="2" fill="#0F172A" />
          <circle cx="28" cy="21.2" r="1.4" fill="#F87171" />
          <circle cx="36" cy="21.2" r="1.4" fill="#F87171" />
          <path d="M42 35H57M50 27C55 31 55 39 50 43" fill="none" stroke="#FDE68A" strokeWidth="2.8" strokeLinecap="round" />
        </g>
      );
    case 'badger':
      return (
        <g>
          <path d="M14 47C15 32 22 27 32 27C42 27 49 32 50 47H14Z" fill="#1E293B" stroke={ink} strokeWidth="2.2" />
          <ellipse cx="32" cy="22" rx="11" ry="9.5" fill="#F8FAFC" stroke={ink} strokeWidth="2.2" />
          <path d="M25 14L27 29M39 14L37 29" stroke="#0F172A" strokeWidth="4.2" strokeLinecap="round" />
          <circle cx="26.5" cy="21" r="1.5" fill="#EF4444" />
          <circle cx="37.5" cy="21" r="1.5" fill="#EF4444" />
          <circle cx="15" cy="43" r="5" fill="#991B1B" stroke={ink} strokeWidth="2" />
          <circle cx="49" cy="43" r="5" fill="#991B1B" stroke={ink} strokeWidth="2" />
        </g>
      );
    case 'owl':
      return (
        <g>
          <path d="M19 15L26 20L32 16L38 20L45 15L41 24H23L19 15Z" fill="#0F766E" stroke={ink} strokeWidth="2" strokeLinejoin="round" />
          <ellipse cx="32" cy="35" rx="11" ry="12" fill="#14B8A6" stroke={ink} strokeWidth="2.2" />
          <ellipse cx="32" cy="37" rx="6.5" ry="8" fill="#CCFBF1" />
          <circle cx="27.5" cy="23" r="3.6" fill="#FEF08A" stroke={ink} strokeWidth="1.6" />
          <circle cx="36.5" cy="23" r="3.6" fill="#FEF08A" stroke={ink} strokeWidth="1.6" />
          <circle cx="27.5" cy="23" r="1.4" fill={ink} />
          <circle cx="36.5" cy="23" r="1.4" fill={ink} />
          <rect x="44" y="33" width="11" height="13" rx="2" fill="#5EEAD4" stroke={ink} strokeWidth="2" />
          <path d="M49.5 36V43M46.5 39.5H52.5" stroke="#0F766E" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );
    case 'axolotl':
      return (
        <g>
          <path d="M18 18L10 14M17 22L9 22M18 26L11 29" stroke="#F472B6" strokeWidth="3.4" strokeLinecap="round" />
          <path d="M46 18L54 14M47 22L55 22M46 26L53 29" stroke="#F472B6" strokeWidth="3.4" strokeLinecap="round" />
          <ellipse cx="32" cy="36" rx="10.5" ry="10.5" fill="#2DD4BF" stroke={ink} strokeWidth="2.2" />
          <ellipse cx="32" cy="22" rx="11" ry="8.5" fill="#FBCFE8" stroke={ink} strokeWidth="2.1" />
          <circle cx="27.5" cy="21" r="1.5" fill={ink} />
          <circle cx="36.5" cy="21" r="1.5" fill={ink} />
          <path d="M29 25C31 26.5 33 26.5 35 25" stroke="#9D174D" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M41 31L53 35V43C53 48 47 51.5 47 51.5C47 51.5 41 48 41 43V31Z" fill="#99F6E4" stroke={ink} strokeWidth="2.1" />
        </g>
      );
    case 'mantis':
      return (
        <g>
          <path d="M24 47L28 28H36L40 47H24Z" fill="#0D9488" stroke={ink} strokeWidth="2.2" />
          <polygon points="22,16 42,16 32,29" fill="#5EEAD4" stroke={ink} strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="26.5" cy="19" r="2.2" fill={ink} />
          <circle cx="37.5" cy="19" r="2.2" fill={ink} />
          <path d="M28 16L24 9M36 16L40 9" stroke="#115E59" strokeWidth="2" strokeLinecap="round" />
          <path d="M21 31L10 23L14 39Z" fill="#CCFBF1" stroke={ink} strokeWidth="2" strokeLinejoin="round" />
          <path d="M43 31L54 23L50 39Z" fill="#CCFBF1" stroke={ink} strokeWidth="2" strokeLinejoin="round" />
        </g>
      );
    case 'kitsune':
      return (
        <g>
          <path d="M18 44C10 38 10 27 17 24C19 29 21 36 22 44Z" fill="#FDE047" stroke={ink} strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M46 44C54 38 54 27 47 24C45 29 43 36 42 44Z" fill="#FDE047" stroke={ink} strokeWidth="1.9" strokeLinejoin="round" />
          <polygon points="21,21 20,8 29,16" fill="#F59E0B" stroke={ink} strokeWidth="2" strokeLinejoin="round" />
          <polygon points="43,21 44,8 35,16" fill="#F59E0B" stroke={ink} strokeWidth="2" strokeLinejoin="round" />
          <path d="M21 47L26 28H38L43 47H21Z" fill="#DB2777" stroke={ink} strokeWidth="2.2" />
          <ellipse cx="32" cy="22" rx="9" ry="8" fill="#FEF3C7" stroke={ink} strokeWidth="2.1" />
          <circle cx="28.5" cy="21" r="1.5" fill="#DB2777" />
          <circle cx="35.5" cy="21" r="1.5" fill="#DB2777" />
          <polygon points="30.5,24 33.5,24 32,26" fill="#92400E" />
          <path d="M13 31L23 37L16 42Z" fill="#FCE7F3" stroke={ink} strokeWidth="1.7" />
          <path d="M51 31L41 37L48 42Z" fill="#FCE7F3" stroke={ink} strokeWidth="1.7" />
        </g>
      );
    case 'griffin':
      return (
        <g>
          <path d="M8 26L24 31L19 44L8 26Z" fill="#F59E0B" stroke={ink} strokeWidth="2" strokeLinejoin="round" />
          <path d="M56 26L40 31L45 44L56 26Z" fill="#D97706" stroke={ink} strokeWidth="2" strokeLinejoin="round" />
          <path d="M22 47L25 27H39L42 47H22Z" fill="#FBBF24" stroke={ink} strokeWidth="2.2" />
          <path d="M26 13L32 7L38 13L35 18H29L26 13Z" fill="#FDE047" stroke={ink} strokeWidth="1.7" />
          <circle cx="32" cy="22" r="8.5" fill="#FEF3C7" stroke={ink} strokeWidth="2.2" />
          <path d="M30 22L36 24L30 26Z" fill="#D97706" stroke={ink} strokeWidth="1.4" />
          <circle cx="28.5" cy="20" r="1.5" fill="#BE185D" />
          <path d="M21 44L14 50M43 44L50 50" stroke="#DB2777" strokeWidth="3" strokeLinecap="round" />
        </g>
      );
    case 'peacock':
      return (
        <g>
          {/* Radiant tail fan */}
          <path d="M10 38C8 22 18 11 32 11C46 11 56 22 54 38L41 44H23L10 38Z" fill="#EC4899" stroke={ink} strokeWidth="2" strokeLinejoin="round" />
          <circle cx="17" cy="25" r="3.6" fill="#38BDF8" stroke="#FDE047" strokeWidth="1.3" />
          <circle cx="25" cy="17" r="3.6" fill="#38BDF8" stroke="#FDE047" strokeWidth="1.3" />
          <circle cx="39" cy="17" r="3.6" fill="#38BDF8" stroke="#FDE047" strokeWidth="1.3" />
          <circle cx="47" cy="25" r="3.6" fill="#38BDF8" stroke="#FDE047" strokeWidth="1.3" />
          {/* Crown plume & body */}
          <path d="M27 12L30 6M32 11V5M37 12L34 6" stroke="#FACC15" strokeWidth="2" strokeLinecap="round" />
          <path d="M24 47L27 29H37L40 47H24Z" fill="#BE185D" stroke={ink} strokeWidth="2.1" />
          <circle cx="32" cy="23" r="7.5" fill="#DB2777" stroke={ink} strokeWidth="2.1" />
          <path d="M31 23L36.5 24.5L31 26Z" fill="#FACC15" stroke={ink} strokeWidth="1.3" />
          <circle cx="29" cy="21.5" r="1.4" fill="#FEF08A" />
          {/* Marksman radiant bow */}
          <path d="M47 26C53 31 53 40 47 45" fill="none" stroke="#FDE047" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M42 35.5H56" stroke="#BAE6FD" strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case 'kodiak':
      return (
        <g>
          <path d="M13 48C13 31 20 24 32 24C44 24 51 31 51 48H13Z" fill="#78350F" stroke={ink} strokeWidth="2.3" />
          <path d="M23 32L32 28L41 32L39 46H25L23 32Z" fill="#15803D" stroke={ink} strokeWidth="1.8" />
          <circle cx="21" cy="14" r="4" fill="#92400E" stroke={ink} strokeWidth="2" />
          <circle cx="43" cy="14" r="4" fill="#92400E" stroke={ink} strokeWidth="2" />
          <circle cx="32" cy="21" r="10.5" fill="#92400E" stroke={ink} strokeWidth="2.2" />
          <ellipse cx="32" cy="24" rx="5.8" ry="4.5" fill="#FDE68A" />
          <polygon points="30,22.5 34,22.5 32,24.8" fill={ink} />
          <circle cx="28" cy="19" r="1.5" fill="#FEF08A" />
          <circle cx="36" cy="19" r="1.5" fill="#FEF08A" />
          <rect x="9" y="38" width="10" height="10" rx="3" fill="#B45309" stroke={ink} strokeWidth="2" />
          <path d="M41 30L54 34V42C54 47.5 47.5 51.5 47.5 51.5C47.5 51.5 41 47.5 41 42V30Z" fill="#1D4ED8" stroke={ink} strokeWidth="2" />
          <path d="M47.5 34V47M44 39.5H51" stroke="#BFDBFE" strokeWidth="1.7" strokeLinecap="round" />
        </g>
      );
    case 'drake':
      return (
        <g>
          <path d="M7 28L23 30L18 43L7 28Z" fill="#0284C7" stroke={ink} strokeWidth="2" strokeLinejoin="round" />
          <path d="M57 28L41 30L46 43L57 28Z" fill="#EA580C" stroke={ink} strokeWidth="2" strokeLinejoin="round" />
          <path d="M24 17L18 8L28 14M40 17L46 8L36 14" fill="#F59E0B" stroke={ink} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M22 47L26 27H38L42 47H22Z" fill="#6D28D9" stroke={ink} strokeWidth="2.2" />
          <ellipse cx="32" cy="21" rx="9" ry="8" fill="#DC2626" stroke={ink} strokeWidth="2.2" />
          <circle cx="28.5" cy="20" r="1.6" fill="#7DD3FC" />
          <circle cx="35.5" cy="20" r="1.6" fill="#FDE047" />
          <circle cx="50" cy="42" r="5.5" fill="#38BDF8" stroke="#C2410C" strokeWidth="2.1" />
          <circle cx="50" cy="42" r="2.3" fill="#FEF08A" />
        </g>
      );
    case 'beetle':
      return (
        <g>
          <path d="M16 32L10 27M16 39L10 43M48 32L54 27M48 39L54 43" stroke={ink} strokeWidth="2.3" strokeLinecap="round" />
          <ellipse cx="32" cy="36" rx="14" ry="12" fill="#7E22CE" stroke={ink} strokeWidth="2.2" />
          <path d="M32 24V48" stroke="#D8B4FE" strokeWidth="1.6" />
          <circle cx="32" cy="21" r="8.5" fill="#581C87" stroke={ink} strokeWidth="2.2" />
          <path d="M29 14L32 5L35 14" fill="#FDE047" stroke={ink} strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="28.5" cy="20.5" r="1.5" fill="#FDE047" />
          <circle cx="35.5" cy="20.5" r="1.5" fill="#FDE047" />
          <path d="M40 31L51 35V42C51 46 46 49.5 45.5 50C45 49.5 40 46 40 42V31Z" fill="#C084FC" stroke={ink} strokeWidth="2" />
        </g>
      );
    case 'toad':
      return (
        <g>
          <ellipse cx="32" cy="37" rx="14.5" ry="11" fill="#6D28D9" stroke={ink} strokeWidth="2.2" />
          <ellipse cx="32" cy="40" rx="9" ry="6.5" fill="#E9D5FF" />
          <circle cx="23" cy="22" r="5.5" fill="#7E22CE" stroke={ink} strokeWidth="2" />
          <circle cx="41" cy="22" r="5.5" fill="#7E22CE" stroke={ink} strokeWidth="2" />
          <circle cx="23" cy="22" r="2.2" fill="#FDE047" />
          <circle cx="41" cy="22" r="2.2" fill="#FDE047" />
          <path d="M23 28Q32 33 41 28" fill="none" stroke={ink} strokeWidth="2" strokeLinecap="round" />
          <circle cx="51" cy="32" r="4.5" fill="#A855F7" stroke={ink} strokeWidth="1.8" />
          <circle cx="51" cy="32" r="1.8" fill="#FEF08A" />
        </g>
      );
    case 'raven':
      return (
        <g>
          <path d="M10 34L24 26L21 46L10 34Z" fill="#4C1D95" stroke={ink} strokeWidth="2" strokeLinejoin="round" />
          <path d="M54 34L40 26L43 46L54 34Z" fill="#4C1D95" stroke={ink} strokeWidth="2" strokeLinejoin="round" />
          <path d="M22 48L25 27H39L42 48H22Z" fill="#581C87" stroke={ink} strokeWidth="2.2" />
          <circle cx="32" cy="21" r="8.5" fill="#1E1B4B" stroke={ink} strokeWidth="2.2" />
          <polygon points="32,22 42,24.5 32,27" fill="#F59E0B" stroke={ink} strokeWidth="1.4" />
          <circle cx="29" cy="19.5" r="1.6" fill="#E879F9" />
          <circle cx="35.5" cy="19.5" r="1.6" fill="#E879F9" />
          <path d="M49 47L49 19" stroke="#78350F" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="49" cy="16" r="5" fill="#C084FC" stroke={ink} strokeWidth="1.9" />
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
  const accentHex = factionId ? FACTIONS[factionId].colorHex : '#0F766E';
  const ringStroke =
    team === 'player' ? '#10B981' : team === 'bot' ? '#DC2626' : accentHex;
  const pedestalFill =
    team === 'player' ? '#D1FAE5' : team === 'bot' ? '#FEE2E2' : '#FEF3C7';
  const ink = '#1E1813';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={`shrink-0 ${team === 'bot' ? '-scale-x-100' : ''} ${className}`}
      aria-hidden="true"
    >
      <PaintedPedestal pedestalFill={pedestalFill} ringStroke={ringStroke} />
      {kind === 'creep_imp' && (
        <g>
          <polygon points="20,21 15,9 26,17" fill="#65A30D" stroke={ink} strokeWidth="2" />
          <polygon points="44,21 49,9 38,17" fill="#65A30D" stroke={ink} strokeWidth="2" />
          <path d="M20 47L24 29H40L44 47H20Z" fill="#4D7C0F" stroke={ink} strokeWidth="2.2" />
          <circle cx="32" cy="23" r="9.5" fill="#84CC16" stroke={ink} strokeWidth="2.2" />
          <circle cx="28.5" cy="22" r="1.7" fill="#DC2626" />
          <circle cx="35.5" cy="22" r="1.7" fill="#DC2626" />
          <path d="M28 27L30 25L32 27L34 25L36 27" fill="none" stroke="#FFFFFF" strokeWidth="1.6" />
          <path d="M44 41L55 28" stroke="#78350F" strokeWidth="3.2" strokeLinecap="round" />
        </g>
      )}
      {kind === 'creep_boar' && (
        <g>
          <ellipse cx="32" cy="35" rx="14" ry="11" fill="#78350F" stroke={ink} strokeWidth="2.2" />
          <circle cx="32" cy="25" r="9.5" fill="#92400E" stroke={ink} strokeWidth="2.2" />
          <ellipse cx="32" cy="28" rx="5.5" ry="4" fill="#FDBA74" stroke={ink} strokeWidth="1.6" />
          <path d="M22 29C17 26 17 21 21 20M42 29C47 26 47 21 43 20" fill="none" stroke="#FEF3C7" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="27.5" cy="22" r="1.6" fill="#EF4444" />
          <circle cx="36.5" cy="22" r="1.6" fill="#EF4444" />
        </g>
      )}
      {kind === 'creep_boss' && (
        <g>
          <path d="M21 14L25 7L32 12L39 7L43 14Z" fill="#FBBF24" stroke={ink} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M12 47C12 29 20 22 32 22C44 22 52 29 52 47H12Z" fill="#7F1D1D" stroke={ink} strokeWidth="2.3" />
          <polygon points="10,27 21,21 20,38" fill="#991B1B" stroke={ink} strokeWidth="2" />
          <polygon points="54,27 43,21 44,38" fill="#991B1B" stroke={ink} strokeWidth="2" />
          <rect x="22" y="14" width="20" height="15" rx="5" fill="#B91C1C" stroke={ink} strokeWidth="2.3" />
          <circle cx="27.5" cy="20.5" r="2" fill="#FEF08A" />
          <circle cx="36.5" cy="20.5" r="2" fill="#FEF08A" />
          <path d="M27 25.5H37" stroke="#FEF08A" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="32" cy="37" r="4.5" fill="#F97316" stroke="#FEF08A" strokeWidth="1.6" />
        </g>
      )}
      {kind === 'archer_tower' && (
        <g>
          <path d="M20 48L23 23H41L44 48H20Z" fill="#94A3B8" stroke={ink} strokeWidth="2.2" />
          <path d="M32 23H41L44 48H35L32 23Z" fill="#475569" fillOpacity="0.45" />
          <rect x="19" y="17" width="26" height="7" rx="1.5" fill="#CBD5E1" stroke={ink} strokeWidth="2.1" />
          <path d="M22 17V13H26V17M30 17V13H34V17M38 17V13H42V17" fill="#CBD5E1" stroke={ink} strokeWidth="1.8" />
          <path d="M28 28H36V41L32 38L28 41V28Z" fill={accentHex} stroke="#FFFFFF" strokeWidth="1.3" />
          <path d="M25 12C30 7 34 7 39 12" fill="none" stroke="#92400E" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M32 6V16" stroke="#F59E0B" strokeWidth="2.2" strokeLinecap="round" />
          <polygon points="32,4 29.5,8.5 34.5,8.5" fill="#FDE047" stroke={ink} strokeWidth="1.2" />
        </g>
      )}
      {kind === 'summon_beetle' && (
        <g>
          <path d="M22 36L16 32M22 42L16 45M42 36L48 32M42 42L48 45" stroke={ink} strokeWidth="2.2" strokeLinecap="round" />
          <ellipse cx="32" cy="39" rx="10" ry="8.5" fill="#9333EA" stroke={ink} strokeWidth="2" />
          <circle cx="32" cy="28" r="6" fill="#6B21A8" stroke={ink} strokeWidth="2" />
          <path d="M30 22.5L32 16L34 22.5" fill="#FDE047" stroke={ink} strokeWidth="1.3" />
          <circle cx="29.8" cy="27.5" r="1.2" fill="#FEF08A" />
          <circle cx="34.2" cy="27.5" r="1.2" fill="#FEF08A" />
        </g>
      )}
      {kind === 'summon_tadpole' && (
        <g>
          <path d="M32 42Q42 45 48 37" fill="none" stroke="#7E22CE" strokeWidth="3.4" strokeLinecap="round" />
          <circle cx="28" cy="35" r="9.5" fill="#A855F7" stroke={ink} strokeWidth="2" />
          <circle cx="24.5" cy="32.5" r="1.8" fill="#FEF08A" />
          <circle cx="31.5" cy="32.5" r="1.8" fill="#FEF08A" />
          <path d="M25.5 38Q28 40 30.5 38" fill="none" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" />
        </g>
      )}
      {kind === 'summon_crow' && (
        <g>
          <path d="M16 36L25 30L24 44L16 36Z" fill="#581C87" stroke={ink} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M48 36L39 30L40 44L48 36Z" fill="#581C87" stroke={ink} strokeWidth="1.8" strokeLinejoin="round" />
          <ellipse cx="32" cy="37" rx="8.5" ry="9" fill="#312E81" stroke={ink} strokeWidth="2" />
          <circle cx="32" cy="25" r="6.5" fill="#1E1B4B" stroke={ink} strokeWidth="2" />
          <polygon points="32,26 39,27.5 32,29" fill="#FBBF24" />
          <circle cx="29.8" cy="24" r="1.3" fill="#E879F9" />
          <circle cx="34.2" cy="24" r="1.3" fill="#E879F9" />
        </g>
      )}
      <CelOverlay />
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
    team === 'player' ? '#0F766E' : team === 'bot' ? '#B91C1C' : faction.colorHex;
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
      <PaintedPedestal
        pedestalFill={pedestalFill}
        ringStroke={ringStroke}
        extraRimHex={team === 'neutral' ? extraFaction?.colorHex : null}
      />
      <HeroIllustration heroId={heroId} />
      <CelOverlay />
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

export const CommanderVectorIcon: React.FC<{
  commanderId: CommanderId;
  size?: number;
  className?: string;
}> = ({ commanderId, size = 40, className = '' }) => {
  const ink = '#1E1813';
  const skin = '#FFE4CC';
  const skinShade = '#F3C6A5';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      className={`shrink-0 ${className}`}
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
