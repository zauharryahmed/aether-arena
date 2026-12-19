import React, { useEffect, useRef, useState } from 'react';
import { Music, SlidersHorizontal, Volume2, VolumeX, X } from 'lucide-react';
import { playMiniChessSfx, unlockMiniChessAudio } from './engine';
import type { Language } from './types';

export interface AudioSettingsControlProps {
  language: Language;
  isBgmEnabled: boolean;
  isSoundEnabled: boolean;
  bgmVolume: number;
  sfxVolume: number;
  onToggleBgm: () => void;
  onToggleSound: () => void;
  onChangeBgmVolume: (vol: number) => void;
  onChangeSfxVolume: (vol: number) => void;
  variant?: 'light' | 'dark';
  buttonSize?: 'sm' | 'md';
}

export const AudioSettingsControl: React.FC<AudioSettingsControlProps> = ({
  language,
  isBgmEnabled,
  isSoundEnabled,
  bgmVolume,
  sfxVolume,
  onToggleBgm,
  onToggleSound,
  onChangeBgmVolume,
  onChangeSfxVolume,
  variant = 'dark',
  buttonSize = 'sm',
}) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const isEn = language === 'en';
  const titleText = isEn ? 'Audio Settings' : 'Pengaturan Audio';
  const bgmLabel = isEn ? 'Background Music (BGM)' : 'Musik Latar (BGM)';
  const sfxLabel = isEn ? 'Sound Effects (SFX)' : 'Efek Suara (SFX)';
  const onLabel = isEn ? 'ON' : 'AKTIF';
  const offLabel = isEn ? 'OFF' : 'MATI';
  const activeCount = (isBgmEnabled && bgmVolume > 0 ? 1 : 0) + (isSoundEnabled && sfxVolume > 0 ? 1 : 0);

  const btnDimClass =
    buttonSize === 'md'
      ? 'h-8 sm:h-9 px-2 sm:px-2.5 rounded-lg sm:rounded-xl text-[11px] sm:text-xs'
      : 'h-7 px-2 rounded-lg text-[10px]';

  const triggerToneClass =
    variant === 'light'
      ? open
        ? 'bg-emerald-100 border-emerald-700 text-[#0f766e] border'
        : 'painted-btn-secondary text-[#211b16]'
      : open
        ? 'bg-teal-900/95 border-teal-400 text-teal-100 border'
        : 'bg-[#2c241c]/90 hover:bg-[#3a2f24] border border-[#c8a97e]/55 text-[#f7f0e2]';

  return (
    <div ref={rootRef} className="pointer-events-auto relative shrink-0">
      <button
        type="button"
        onClick={() => {
          unlockMiniChessAudio();
          setOpen((v) => !v);
        }}
        aria-expanded={open}
        aria-label={titleText}
        title={titleText}
        className={`inline-flex items-center gap-1 font-bold cursor-pointer whitespace-nowrap transition-colors ${btnDimClass} ${triggerToneClass}`}
      >
        <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
        <span className="hidden sm:inline">{isEn ? 'Audio' : 'Audio'}</span>
        {activeCount === 0 && (
          <span className="text-[9px] font-black text-rose-400">OFF</span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={titleText}
          className={`absolute right-0 top-full mt-1.5 w-64 rounded-xl border p-3 shadow-2xl z-[90] space-y-3 ${
            variant === 'light'
              ? 'bg-[#fffaf0] border-[#8b7355] text-[#211b16]'
              : 'bg-[#1a1510]/96 border-[#c8a97e]/70 text-[#f7f0e2]'
          }`}
        >
          <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-current/15">
            <span className="text-xs font-extrabold tracking-tight flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-500" />
              <span>{titleText}</span>
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={isEn ? 'Close audio settings' : 'Tutup pengaturan audio'}
              className="w-6 h-6 rounded-md inline-flex items-center justify-center hover:bg-black/10 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* BGM Section */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  unlockMiniChessAudio();
                  onToggleBgm();
                }}
                className={`inline-flex items-center gap-1.5 text-[11px] font-bold cursor-pointer ${
                  isBgmEnabled
                    ? variant === 'light'
                      ? 'text-[#0f766e]'
                      : 'text-emerald-300'
                    : 'opacity-55'
                }`}
              >
                <Music className="w-3.5 h-3.5 shrink-0" />
                <span>{bgmLabel}</span>
              </button>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-[10px] font-black tabular-nums opacity-85">
                  {bgmVolume}%
                </span>
                <button
                  type="button"
                  onClick={() => {
                    unlockMiniChessAudio();
                    onToggleBgm();
                  }}
                  className={`px-1.5 py-0.5 rounded text-[9px] font-black border cursor-pointer ${
                    isBgmEnabled
                      ? 'bg-emerald-600 border-emerald-400 text-white'
                      : variant === 'light'
                        ? 'bg-stone-200 border-stone-400 text-stone-700'
                        : 'bg-stone-800 border-stone-600 text-stone-300'
                  }`}
                >
                  {isBgmEnabled ? onLabel : offLabel}
                </button>
              </div>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={bgmVolume}
              aria-label={bgmLabel}
              onChange={(e) => {
                unlockMiniChessAudio();
                const val = Number(e.target.value);
                onChangeBgmVolume(val);
                if (!isBgmEnabled && val > 0) {
                  onToggleBgm();
                }
              }}
              className="w-full h-1.5 accent-emerald-500 cursor-pointer"
            />
          </div>

          {/* SFX Section */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  unlockMiniChessAudio();
                  const enabling = !isSoundEnabled;
                  onToggleSound();
                  if (enabling) {
                    window.setTimeout(() => playMiniChessSfx('place', true), 20);
                  }
                }}
                className={`inline-flex items-center gap-1.5 text-[11px] font-bold cursor-pointer ${
                  isSoundEnabled
                    ? variant === 'light'
                      ? 'text-amber-700'
                      : 'text-amber-300'
                    : 'opacity-55'
                }`}
              >
                {isSoundEnabled ? (
                  <Volume2 className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>{sfxLabel}</span>
              </button>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-[10px] font-black tabular-nums opacity-85">
                  {sfxVolume}%
                </span>
                <button
                  type="button"
                  onClick={() => {
                    unlockMiniChessAudio();
                    const enabling = !isSoundEnabled;
                    onToggleSound();
                    if (enabling) {
                      window.setTimeout(() => playMiniChessSfx('place', true), 20);
                    }
                  }}
                  className={`px-1.5 py-0.5 rounded text-[9px] font-black border cursor-pointer ${
                    isSoundEnabled
                      ? 'bg-amber-500 border-amber-300 text-[#1d160f]'
                      : variant === 'light'
                        ? 'bg-stone-200 border-stone-400 text-stone-700'
                        : 'bg-stone-800 border-stone-600 text-stone-300'
                  }`}
                >
                  {isSoundEnabled ? onLabel : offLabel}
                </button>
              </div>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={sfxVolume}
              aria-label={sfxLabel}
              onChange={(e) => {
                unlockMiniChessAudio();
                const val = Number(e.target.value);
                onChangeSfxVolume(val);
                if (!isSoundEnabled && val > 0) {
                  onToggleSound();
                }
              }}
              onPointerUp={() => {
                unlockMiniChessAudio();
                if (sfxVolume > 0) {
                  playMiniChessSfx('place', true);
                }
              }}
              onKeyUp={() => {
                unlockMiniChessAudio();
                if (sfxVolume > 0) {
                  playMiniChessSfx('place', true);
                }
              }}
              className="w-full h-1.5 accent-amber-500 cursor-pointer"
            />
          </div>
        </div>
      )}
    </div>
  );
};
