import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bot,
  Check,
  Clock,
  Globe,
  LogOut,
  Music,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CommanderVectorIcon,
  MiniChessLogoIcon,
  ParticipantVectorAvatar,
  preloadAllCommanderSprites,
} from './assets';
import {
  ARENA_THEMES,
  BOT_PARTICIPANT_TEMPLATES,
  COMMANDER_BY_ID,
  COMMANDERS,
  MINI_CHESS_MAX_PLAYERS,
  MINI_CHESS_UI,
} from './constants';
import {
  setMiniChessBgmVolume,
  setMiniChessSfxVolume,
  startMiniChessBgmScene,
  stopMiniChessBgm,
  unlockMiniChessAudio,
  type MiniChessBgmScene,
} from './engine';
import { AetherChessArena } from './AetherChessArena';
import { AudioSettingsControl } from './AudioSettingsControl';
import { CommanderCardScene } from './CommanderCardScene';
import { ModeArenaBackdrop } from './ModeArenaBackdrop';
import type { ArenaThemeId, CommanderId, Language, MiniChessScreenMode } from './types';
import type { AuthUserSummary, PlayerChessStats } from '../services/authService';

interface AetherChessFlowProps {
  currentUser: AuthUserSummary;
  stats: PlayerChessStats;
  language: Language;
  onToggleLanguage: () => void;
  onLogout: () => void;
  onMatchFinished: (rank: number, awardedPoints: number) => void;
}

export const AetherChessFlow: React.FC<AetherChessFlowProps> = ({
  currentUser,
  stats,
  language,
  onToggleLanguage,
  onLogout,
  onMatchFinished,
}) => {
  const mc = MINI_CHESS_UI[language];

  const [screenMode, setScreenMode] = useState<MiniChessScreenMode>('mode_select');
  const [selectedCommanderId, setSelectedCommanderId] =
    useState<CommanderId>('brave');

  useEffect(() => {
    preloadAllCommanderSprites();
  }, []);
  const [selectedArenaThemeId, setSelectedArenaThemeId] = useState<ArenaThemeId>(() => {
    try {
      const saved = window.sessionStorage.getItem('aether_chess_arena_theme') as ArenaThemeId;
      if (saved === 'emerald_meadow' || saved === 'forest_grove' || saved === 'deep_ocean') {
        return saved;
      }
      return 'emerald_meadow';
    } catch {
      return 'emerald_meadow';
    }
  });

  const handleSelectArenaTheme = (themeId: ArenaThemeId) => {
    unlockMiniChessAudio();
    setSelectedArenaThemeId(themeId);
    try {
      window.sessionStorage.setItem('aether_chess_arena_theme', themeId);
    } catch {
      // Ignore storage access errors
    }
  };
  const [pendingEntryMode, setPendingEntryMode] = useState<'bot' | 'friend' | null>(
    null
  );
  const [isSoundEnabled, setIsSoundEnabled] = useState(true);
  const [isBgmEnabled, setIsBgmEnabled] = useState<boolean>(() => {
    try {
      const saved = window.sessionStorage.getItem('aether_chess_bgm_enabled');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [bgmVolume, setBgmVolume] = useState<number>(() => {
    try {
      const saved = Number(window.sessionStorage.getItem('aether_chess_bgm_volume'));
      return Number.isFinite(saved) && saved >= 0 && saved <= 100
        ? Math.round(saved)
        : 85;
    } catch {
      return 85;
    }
  });
  const [sfxVolume, setSfxVolume] = useState<number>(() => {
    try {
      const saved = Number(window.sessionStorage.getItem('aether_chess_sfx_volume'));
      return Number.isFinite(saved) && saved >= 0 && saved <= 100
        ? Math.round(saved)
        : 85;
    } catch {
      return 85;
    }
  });
  const [enterCountdownSec, setEnterCountdownSec] = useState<number | null>(null);
  const [waitingSecLeft, setWaitingSecLeft] = useState<number>(12);

  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    setMiniChessBgmVolume(bgmVolume / 100);
    try {
      window.sessionStorage.setItem('aether_chess_bgm_volume', String(bgmVolume));
    } catch {
      // Ignore storage access errors
    }
  }, [bgmVolume]);

  useEffect(() => {
    setMiniChessSfxVolume(sfxVolume / 100);
    try {
      window.sessionStorage.setItem('aether_chess_sfx_volume', String(sfxVolume));
    } catch {
      // Ignore storage access errors
    }
  }, [sfxVolume]);

  const handleToggleBgm = () => {
    unlockMiniChessAudio();
    setIsBgmEnabled((prev) => {
      const next = !prev;
      try {
        window.sessionStorage.setItem('aether_chess_bgm_enabled', String(next));
      } catch {
        // Ignore storage access errors
      }
      return next;
    });
  };

  const clearTimers = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  // Unlock Web Audio on first user interaction anywhere in lobby/flow
  useEffect(() => {
    const handleFirstGesture = () => {
      unlockMiniChessAudio();
    };
    window.addEventListener('pointerdown', handleFirstGesture, { passive: true });
    window.addEventListener('keydown', handleFirstGesture, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
    };
  }, []);

  // Situational Lobby BGM (mode_select -> sanctuary, commander_select -> commander draft, waiting/entering -> ready)
  useEffect(() => {
    if (screenMode === 'arena') return;
    if (!isBgmEnabled) {
      stopMiniChessBgm();
      return;
    }
    const lobbyScene: MiniChessBgmScene =
      screenMode === 'commander_select'
        ? 'lobby_commander'
        : screenMode === 'waiting_room' || screenMode === 'entering'
          ? 'lobby_ready'
          : 'lobby_sanctuary';
    startMiniChessBgmScene(true, lobbyScene);
  }, [screenMode, isBgmEnabled]);

  useEffect(() => {
    return () => {
      clearTimers();
      stopMiniChessBgm();
    };
  }, []);

  const handleOpenVsBot = () => {
    unlockMiniChessAudio();
    clearTimers();
    setPendingEntryMode('bot');
    setScreenMode('commander_select');
  };

  const handleOpenVsFriend = () => {
    unlockMiniChessAudio();
    clearTimers();
    setPendingEntryMode('friend');
    setScreenMode('commander_select');
  };

  const handleConfirmCommander = () => {
    unlockMiniChessAudio();
    clearTimers();
    if (pendingEntryMode === 'friend') {
      setWaitingSecLeft(12);
      setScreenMode('waiting_room');
      timerRef.current = window.setInterval(() => {
        setWaitingSecLeft((prev) => {
          if (prev <= 1) {
            clearTimers();
            setScreenMode('arena');
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return;
    }

    setEnterCountdownSec(10);
    setScreenMode('entering');
    timerRef.current = window.setInterval(() => {
      setEnterCountdownSec((prev) => {
        if (prev === null || prev <= 1) {
          clearTimers();
          setEnterCountdownSec(null);
          setScreenMode('arena');
          return null;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleStartNow = () => {
    unlockMiniChessAudio();
    clearTimers();
    setEnterCountdownSec(null);
    setScreenMode('arena');
  };

  if (screenMode === 'arena') {
    return (
      <AetherChessArena
        playerName={currentUser.displayName}
        commanderId={selectedCommanderId}
        arenaThemeId={selectedArenaThemeId}
        language={language}
        isSoundEnabled={isSoundEnabled}
        isBgmEnabled={isBgmEnabled}
        bgmVolume={bgmVolume}
        sfxVolume={sfxVolume}
        onToggleBgm={handleToggleBgm}
        onToggleSound={() => setIsSoundEnabled((v) => !v)}
        onChangeBgmVolume={setBgmVolume}
        onChangeSfxVolume={setSfxVolume}
        onExitToModes={() => {
          clearTimers();
          setScreenMode('mode_select');
        }}
        onMatchFinished={onMatchFinished}
      />
    );
  }

  if (screenMode === 'commander_select') {
    const selectedCmd = COMMANDER_BY_ID[selectedCommanderId];
    return (
      <div className="painted-world-bg fixed inset-0 h-dvh w-screen overflow-hidden flex flex-col px-3 sm:px-5 pt-[max(8px,env(safe-area-inset-top))] pb-[max(8px,env(safe-area-inset-bottom))] pl-[max(12px,env(safe-area-inset-left))] pr-[max(12px,env(safe-area-inset-right))]">
        <div className="relative z-10 w-full max-w-4xl mx-auto flex-1 min-h-0 flex flex-col justify-between sm:justify-center gap-2 sm:gap-3 [@media(max-height:520px)]:justify-between [@media(max-height:520px)]:gap-1.5">
          {/* Top Bar */}
          <div className="flex items-center justify-between gap-2 shrink-0 pt-0.5">
            <button
              type="button"
              onClick={() => {
                clearTimers();
                setScreenMode('mode_select');
              }}
              className="painted-btn-secondary h-8 sm:h-9 px-2.5 sm:px-3 rounded-lg sm:rounded-xl inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>{mc.commanderBackBtn}</span>
            </button>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onToggleLanguage}
                className="painted-btn-secondary h-8 sm:h-9 px-2 sm:px-2.5 rounded-lg sm:rounded-xl inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold cursor-pointer"
                aria-label="Ganti bahasa"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>{language.toUpperCase()}</span>
              </button>
              <button
                type="button"
                onClick={handleToggleBgm}
                className={`h-8 w-8 sm:h-9 sm:w-9 rounded-lg sm:rounded-xl border inline-flex items-center justify-center cursor-pointer ${
                  isBgmEnabled
                    ? 'bg-emerald-100 border-emerald-600 text-[#0f766e]'
                    : 'painted-btn-secondary text-stone-500'
                }`}
                aria-label={isBgmEnabled ? mc.bgmMuteAria : mc.bgmUnmuteAria}
                title={isBgmEnabled ? mc.bgmMuteAria : mc.bgmUnmuteAria}
              >
                <Music className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  unlockMiniChessAudio();
                  setIsSoundEnabled((v) => !v);
                }}
                className="painted-btn-secondary h-8 w-8 sm:h-9 sm:w-9 rounded-lg sm:rounded-xl inline-flex items-center justify-center cursor-pointer"
                aria-label={isSoundEnabled ? mc.muteAria : mc.unmuteAria}
              >
                {isSoundEnabled ? (
                  <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                )}
              </button>
              <AudioSettingsControl
                language={language}
                isBgmEnabled={isBgmEnabled}
                isSoundEnabled={isSoundEnabled}
                bgmVolume={bgmVolume}
                sfxVolume={sfxVolume}
                onToggleBgm={handleToggleBgm}
                onToggleSound={() => setIsSoundEnabled((v) => !v)}
                onChangeBgmVolume={setBgmVolume}
                onChangeSfxVolume={setSfxVolume}
                variant="light"
                buttonSize="md"
              />
            </div>
          </div>

          {/* Header Card */}
          <div className="painted-card rounded-2xl p-2.5 sm:p-4 [@media(max-height:520px)]:py-2 [@media(max-height:520px)]:px-3 shrink-0 flex items-center justify-between gap-2.5 sm:gap-3">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <div className="shrink-0 w-9 h-9 sm:w-11 sm:h-11 [@media(max-height:520px)]:w-8 [@media(max-height:520px)]:h-8 flex items-center justify-center [&>*]:w-full [&>*]:h-full">
                <CommanderVectorIcon commanderId={selectedCommanderId} size={44} isSelected />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-base sm:text-xl [@media(max-height:520px)]:text-base font-black text-[#211b16] leading-tight truncate">
                  {mc.commanderSelectTitle}
                </h2>
                <p className="text-[11px] sm:text-xs text-[#5a4e42] leading-snug line-clamp-1">
                  {mc.commanderSelectSub}
                </p>
              </div>
            </div>
            <div className="hidden sm:flex items-center gap-2.5 text-right text-xs text-[#5a4e42] shrink-0">
              <div>
                <p className="font-extrabold text-[#211b16] leading-tight">{selectedCmd.name}</p>
                <p className={`${selectedCmd.textAccentClass} text-[11px] [@media(max-height:520px)]:text-[10.5px] font-bold leading-tight`}>
                  {language === 'en' ? selectedCmd.shortDescEn : selectedCmd.shortDesc}
                </p>
              </div>
              <div className="shrink-0 w-9 h-9 [@media(max-height:520px)]:w-8 [@media(max-height:520px)]:h-8 flex items-center justify-center [&>*]:w-full [&>*]:h-full">
                <CommanderVectorIcon commanderId={selectedCommanderId} size={36} framing="bust" isSelected />
              </div>
            </div>
          </div>

          {/* 4 Commanders Grid (2x2 Portrait, 4-col Landscape & Desktop) */}
          <div className="grid grid-cols-2 landscape:grid-cols-4 md:grid-cols-4 gap-2 sm:gap-3 [@media(max-height:520px)]:gap-2 min-h-0 flex-1 max-h-[470px] sm:max-h-[440px] [@media(max-height:520px)]:max-h-none">
            {COMMANDERS.map((cmd) => {
              const isSelected = cmd.id === selectedCommanderId;
              const darkScrimSkillColor =
                cmd.id === 'brave'
                  ? '#fca5a5'
                  : cmd.id === 'lovely'
                    ? '#f9a8d4'
                    : cmd.id === 'genius'
                      ? '#c4b5fd'
                      : '#5eead4';
              return (
                <button
                  key={cmd.id}
                  type="button"
                  onClick={() => {
                    unlockMiniChessAudio();
                    setSelectedCommanderId(cmd.id);
                  }}
                  className={`group relative rounded-2xl border-2 p-0 text-left flex flex-col justify-between min-h-0 min-w-0 overflow-hidden transition-all cursor-pointer ${
                    isSelected
                      ? `${cmd.bgTintClass} border-[#211b16] ring-2 ring-amber-400 shadow-lg`
                      : 'painted-panel hover:border-[#211b16]'
                  }`}
                >
                  <CommanderCardScene commanderId={cmd.id} isSelected={isSelected} />

                  {/* Top Row: Avatar Badge + Role/Selected Pill */}
                  <div className="relative z-20 px-2 pt-2 sm:px-2.5 sm:pt-2.5 [@media(max-height:520px)]:px-1.5 [@media(max-height:520px)]:pt-1.5 flex items-start justify-between gap-1 shrink-0">
                    <div className="shrink-0 w-8 h-8 sm:w-10 sm:h-10 [@media(max-height:520px)]:w-7 [@media(max-height:520px)]:h-7 flex items-center justify-center [&>*]:w-full [&>*]:h-full drop-shadow-[0_2px_4px_rgba(0,0,0,0.28)]">
                      <CommanderVectorIcon commanderId={cmd.id} size={40} isSelected={isSelected} framing="bust" />
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border text-[9px] sm:text-[10px] [@media(max-height:520px)]:text-[8.5px] font-extrabold whitespace-nowrap shrink-0 shadow-2xs ${
                        isSelected
                          ? 'bg-amber-300 text-[#1e1813] border-[#211b16]/60'
                          : 'bg-white/90 text-[#211b16] border-[#211b16]/20'
                      }`}
                    >
                      {isSelected && <Check className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" />}
                      <span>
                        {isSelected
                          ? mc.commanderSelectedTag
                          : language === 'en'
                            ? cmd.roleTagEn
                            : cmd.roleTag}
                      </span>
                    </span>
                  </div>

                  {/* Open Visual Stage Spacer so full-body sprite stands clear above text */}
                  <div className="relative z-10 flex-1 min-h-[72px] sm:min-h-[120px] [@media(max-height:520px)]:min-h-[54px] pointer-events-none" />

                  {/* Bottom Text Dock over dark scrim */}
                  <div className="relative z-20 px-2.5 pb-2 pt-1.5 sm:px-3 sm:pb-2.5 sm:pt-2 [@media(max-height:520px)]:px-2 [@media(max-height:520px)]:pb-1.5 [@media(max-height:520px)]:pt-1 flex flex-col gap-0.5 shrink-0">
                    <div className="flex items-center justify-between gap-1.5">
                      <p className="font-display text-sm sm:text-base [@media(max-height:520px)]:text-xs font-black text-[#fffaf0] leading-tight truncate drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
                        {cmd.name}
                      </p>
                    </div>
                    <p
                      className="text-[10px] sm:text-[11px] [@media(max-height:520px)]:text-[9px] font-extrabold leading-tight truncate"
                      style={{ color: darkScrimSkillColor }}
                    >
                      {language === 'en' ? cmd.skillNameEn : cmd.skillName}
                    </p>
                    <p className="text-[10px] sm:text-[11px] [@media(max-height:520px)]:text-[9px] font-bold text-[#f5ede0] leading-snug line-clamp-2">
                      {language === 'en' ? cmd.shortDescEn : cmd.shortDesc}
                    </p>
                    <p className="hidden sm:block [@media(max-height:520px)]:hidden text-[10px] font-medium text-[#d6cbb9] leading-snug line-clamp-2 mt-0.5">
                      {language === 'en' ? cmd.detailDescEn : cmd.detailDesc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* 3 Arena Themes Selector */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-1 sm:gap-2 shrink-0 painted-panel rounded-xl px-2.5 sm:px-3 py-1 sm:py-1.5 [@media(max-height:520px)]:py-0.5">
            <span className="text-[10px] sm:text-[11px] [@media(max-height:520px)]:text-[9.5px] font-black text-[#211b16] whitespace-nowrap shrink-0 flex items-center gap-1">
              <span>🏟️</span>
              <span>{language === 'en' ? 'Arena Theme:' : 'Tema Arena:'}</span>
            </span>
            <div className="grid grid-cols-3 gap-1 sm:gap-1.5 flex-1 max-w-lg">
              {ARENA_THEMES.map((th) => {
                const active = th.id === selectedArenaThemeId;
                return (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => handleSelectArenaTheme(th.id)}
                    className={`h-7 sm:h-8 [@media(max-height:520px)]:h-6 px-1.5 rounded-lg border text-[10px] sm:text-[11px] [@media(max-height:520px)]:text-[9.5px] font-extrabold flex items-center justify-center gap-1 cursor-pointer transition-all truncate ${
                      active
                        ? 'bg-[#1b2824] text-[#fffdf8] border-[#211b16] ring-2 ring-amber-400 shadow-xs'
                        : 'bg-white/80 text-[#211b16] border-[#cbb797] hover:border-[#211b16]'
                    }`}
                    title={language === 'en' ? th.descEn : th.desc}
                  >
                    <span className="text-xs">{th.iconTag}</span>
                    <span className="truncate">{language === 'en' ? th.nameEn : th.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Action Row */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setScreenMode('mode_select')}
              className="hidden sm:inline-flex [@media(max-height:520px)]:hidden painted-btn-secondary h-11 px-5 rounded-xl text-sm font-bold items-center justify-center cursor-pointer whitespace-nowrap"
            >
              {mc.commanderBackBtn}
            </button>
            <button
              type="button"
              onClick={handleConfirmCommander}
              className="painted-btn-primary flex-1 h-10 sm:h-11 [@media(max-height:520px)]:h-9 px-4 sm:px-5 rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer whitespace-nowrap truncate"
            >
              {mc.commanderConfirmBtn} ({selectedCmd.name})
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (screenMode === 'entering') {
    const selectedCmd = COMMANDER_BY_ID[selectedCommanderId];
    return (
      <div className="fixed inset-0 h-dvh w-screen flex items-center justify-center overflow-hidden bg-[#162220] px-3 sm:px-5 pt-[max(8px,env(safe-area-inset-top))] pb-[max(8px,env(safe-area-inset-bottom))] pl-[max(12px,env(safe-area-inset-left))] pr-[max(12px,env(safe-area-inset-right))]">
        <ModeArenaBackdrop />
        <div className="relative z-10 painted-card opacity-[0.95] backdrop-blur-[2px] w-full max-w-md rounded-2xl p-4 sm:p-6 [@media(max-height:520px)]:p-3 text-center space-y-3 sm:space-y-4 [@media(max-height:520px)]:space-y-2">
          <p className="text-[11px] sm:text-xs font-bold tracking-wider uppercase text-[#0f766e]">
            {mc.commanderEnteringTitle}
          </p>

          <div className="flex items-center justify-center gap-3">
            <div className="shrink-0 w-11 h-11 sm:w-13 sm:h-13 [@media(max-height:520px)]:w-10 [@media(max-height:520px)]:h-10 flex items-center justify-center [&>*]:w-full [&>*]:h-full">
              <CommanderVectorIcon commanderId={selectedCommanderId} size={52} isSelected />
            </div>
            <div className="text-left min-w-0">
              <p className="font-display text-base sm:text-lg font-black text-[#211b16] leading-tight">
                {selectedCmd.name}
              </p>
              <p className={`text-xs font-bold ${selectedCmd.textAccentClass}`}>
                {language === 'en' ? selectedCmd.skillNameEn : selectedCmd.skillName}
              </p>
              <p className="text-[11px] sm:text-xs text-[#5a4e42] line-clamp-2">
                {language === 'en' ? selectedCmd.shortDescEn : selectedCmd.shortDesc}
              </p>
            </div>
          </div>

          <div className="painted-panel rounded-xl p-3 sm:p-4 [@media(max-height:520px)]:p-2.5 space-y-1.5 sm:space-y-2">
            <div className="w-10 h-10 sm:w-12 sm:h-12 [@media(max-height:520px)]:w-9 [@media(max-height:520px)]:h-9 rounded-full bg-[#0f766e] text-white border-2 border-[#211b16] flex items-center justify-center mx-auto text-base sm:text-lg font-extrabold tabular-nums">
              {enterCountdownSec ?? 0}
            </div>
            <p className="text-xs font-bold text-[#0b4f4a]">
              {mc.enterArenaCountdown.replace('{sec}', String(enterCountdownSec ?? 0))}
            </p>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#0f766e]/15 border border-[#0f766e]/30 text-[10.5px] font-extrabold text-[#0b4f4a] mx-auto">
              <span>🏟️</span>
              <span>{language === 'en' ? 'Arena:' : 'Arena:'}</span>
              <span className="text-[#0f766e] font-black">
                {ARENA_THEMES.find((t) => t.id === selectedArenaThemeId)?.[language === 'en' ? 'nameEn' : 'name']}
              </span>
            </div>
            <p className="text-[11px] text-[#5a4e42] line-clamp-2">
              {mc.commanderEnteringSub.replace('{name}', selectedCmd.name)}
            </p>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                clearTimers();
                setScreenMode('commander_select');
              }}
              className="painted-btn-secondary flex-1 h-9 sm:h-10 rounded-xl text-xs font-bold cursor-pointer"
            >
              {mc.commanderCancelEnterBtn}
            </button>
            <button
              type="button"
              onClick={handleStartNow}
              className="painted-btn-primary flex-1 h-9 sm:h-10 rounded-xl text-xs font-extrabold cursor-pointer"
            >
              {mc.commanderStartNowBtn}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (screenMode === 'waiting_room') {
    const seats = [
      {
        id: currentUser.uid,
        name: currentUser.displayName,
        avatarHero: 'salamander' as const,
        accentHex: '#0F766E',
        isPlayer: true,
        role: mc.waitingSlotHost,
      },
      ...BOT_PARTICIPANT_TEMPLATES.map((b) => ({
        id: b.id,
        name: b.name,
        avatarHero: b.avatarHero,
        accentHex: b.accentHex,
        isPlayer: false,
        role: mc.waitingSlotJoined,
      })),
    ];

    return (
      <div className="fixed inset-0 h-dvh w-screen overflow-hidden flex items-center justify-center bg-[#162220] px-3 sm:px-5 pt-[max(8px,env(safe-area-inset-top))] pb-[max(8px,env(safe-area-inset-bottom))] pl-[max(12px,env(safe-area-inset-left))] pr-[max(12px,env(safe-area-inset-right))]">
        <ModeArenaBackdrop />
        <div className="relative z-10 painted-card opacity-[0.95] backdrop-blur-[2px] w-full max-w-2xl rounded-2xl p-3 sm:p-5 [@media(max-height:520px)]:p-3 space-y-2 sm:space-y-3.5 [@media(max-height:520px)]:space-y-2">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                clearTimers();
                setScreenMode('mode_select');
              }}
              className="painted-btn-secondary h-8 sm:h-9 px-2.5 sm:px-3 rounded-lg sm:rounded-xl inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{mc.waitingCancelBtn}</span>
            </button>
            <div className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-extrabold text-[#0b4f4a] tabular-nums">
              <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#0f766e]" />
              <span>{mc.waitingCountdown.replace('{sec}', String(waitingSecLeft))}</span>
            </div>
          </div>

          <div>
            <h3 className="font-display text-base sm:text-lg font-black text-[#211b16] leading-tight">
              {mc.waitingTitle}
            </h3>
            <p className="text-[11px] sm:text-xs text-[#5a4e42] line-clamp-1">
              {mc.waitingSubtitle.replace('{count}', String(MINI_CHESS_MAX_PLAYERS))}
            </p>
          </div>

          {/* Quick Commander Switcher */}
          <div className="grid grid-cols-2 sm:grid-cols-4 landscape:grid-cols-4 gap-1.5">
            {COMMANDERS.map((cmd) => {
              const active = cmd.id === selectedCommanderId;
              return (
                <button
                  key={cmd.id}
                  type="button"
                  onClick={() => setSelectedCommanderId(cmd.id)}
                  className={`rounded-xl border-2 px-2 py-1 sm:py-1.5 flex items-center gap-1.5 min-w-0 text-left cursor-pointer transition-all ${
                    active
                      ? `${cmd.bgTintClass} border-[#211b16] shadow-xs`
                      : 'bg-[#f8f1e4] border-[#cbb797] hover:border-[#211b16]'
                  }`}
                >
                  <CommanderVectorIcon commanderId={cmd.id} size={24} isSelected={active} framing="bust" />
                  <div className="min-w-0">
                    <p className="text-[10.5px] sm:text-[11px] font-extrabold text-[#211b16] truncate leading-tight">
                      {cmd.name}
                    </p>
                    <p className={`text-[9px] sm:text-[9.5px] font-bold truncate leading-tight ${cmd.textAccentClass}`}>
                      {language === 'en' ? cmd.roleTagEn : cmd.roleTag}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Arena Theme Selector in Waiting Room */}
          <div className="flex items-center justify-between gap-1.5 painted-panel rounded-xl px-2.5 py-1">
            <span className="text-[10px] sm:text-[11px] font-black text-[#211b16] whitespace-nowrap shrink-0 flex items-center gap-1">
              <span>🏟️</span>
              <span className="hidden sm:inline">{language === 'en' ? 'Arena:' : 'Tema Arena:'}</span>
            </span>
            <div className="grid grid-cols-3 gap-1 flex-1 max-w-sm">
              {ARENA_THEMES.map((th) => {
                const active = th.id === selectedArenaThemeId;
                return (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => handleSelectArenaTheme(th.id)}
                    className={`h-6 sm:h-7 px-1.5 rounded-lg border text-[9.5px] sm:text-[10.5px] font-extrabold flex items-center justify-center gap-1 cursor-pointer transition-all truncate ${
                      active
                        ? 'bg-[#1b2824] text-[#fffdf8] border-[#211b16] ring-1 ring-amber-400'
                        : 'bg-white/80 text-[#211b16] border-[#cbb797] hover:border-[#211b16]'
                    }`}
                  >
                    <span>{th.iconTag}</span>
                    <span className="truncate">{language === 'en' ? th.nameEn : th.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4-Seat Roster */}
          <div className="grid grid-cols-2 landscape:grid-cols-4 gap-1.5 sm:gap-2">
            {seats.map((seat) => (
              <div
                key={seat.id}
                className={`rounded-xl border p-2 sm:p-2.5 flex items-center gap-2 min-w-0 ${
                  seat.isPlayer
                    ? 'bg-emerald-50 border-emerald-500'
                    : 'bg-[#f8f1e4] border-[#cbb797]'
                }`}
              >
                <ParticipantVectorAvatar
                  heroId={seat.avatarHero}
                  accentHex={seat.accentHex}
                  isPlayer={seat.isPlayer}
                  size={28}
                />
                <div className="min-w-0">
                  <p className="text-[11px] sm:text-xs font-extrabold text-[#211b16] truncate">
                    {seat.isPlayer ? `${seat.name} (${mc.you})` : seat.name}
                  </p>
                  <p className="text-[10px] sm:text-[10.5px] font-semibold text-[#0f766e] truncate">
                    {seat.role}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <p className="text-[10.5px] sm:text-[11px] text-[#5a4e42] leading-snug line-clamp-2 [@media(max-height:420px)]:hidden">
            {mc.waitingNote}
          </p>

          <button
            type="button"
            onClick={handleStartNow}
            className="painted-btn-primary w-full h-9 sm:h-11 rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer"
          >
            {mc.waitingStartNowBtn}
          </button>
        </div>
      </div>
    );
  }

  // Mode Select Screen (Default entry after Login)
  return (
    <div className="fixed inset-0 h-dvh w-screen overflow-hidden flex flex-col bg-[#162220] px-3 sm:px-5 pt-[max(8px,env(safe-area-inset-top))] pb-[max(8px,env(safe-area-inset-bottom))] pl-[max(12px,env(safe-area-inset-left))] pr-[max(12px,env(safe-area-inset-right))]">
      <ModeArenaBackdrop />
      <div className="relative z-10 w-full max-w-3xl mx-auto flex-1 min-h-0 flex flex-col justify-between sm:justify-center gap-2 sm:gap-4 [@media(max-height:520px)]:justify-between [@media(max-height:520px)]:gap-2">
        {/* Clean Single-Row Top Bar */}
        <div className="flex items-center justify-between gap-2 shrink-0 pt-0.5">
          <div className="text-[11px] sm:text-xs font-semibold text-[#f3ead9] truncate drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
            <span>{currentUser.displayName}</span>
            <span className="mx-1.5 opacity-65">·</span>
            <span className="tabular-nums opacity-95">
              {stats.wins}W / {stats.top2} Top 2 / {stats.points} pts
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleLanguage}
              className="painted-btn-secondary h-8 px-2 sm:px-2.5 rounded-lg inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold cursor-pointer"
              aria-label="Ganti bahasa"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{language.toUpperCase()}</span>
            </button>
            <button
              type="button"
              onClick={handleToggleBgm}
              className={`h-8 w-8 rounded-lg border inline-flex items-center justify-center cursor-pointer ${
                isBgmEnabled
                  ? 'bg-emerald-100 border-emerald-600 text-[#0f766e]'
                  : 'painted-btn-secondary text-stone-500'
              }`}
              aria-label={isBgmEnabled ? mc.bgmMuteAria : mc.bgmUnmuteAria}
              title={isBgmEnabled ? mc.bgmMuteAria : mc.bgmUnmuteAria}
            >
              <Music className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                unlockMiniChessAudio();
                setIsSoundEnabled((v) => !v);
              }}
              className="painted-btn-secondary h-8 w-8 rounded-lg inline-flex items-center justify-center cursor-pointer"
              aria-label={isSoundEnabled ? mc.muteAria : mc.unmuteAria}
            >
              {isSoundEnabled ? (
                <Volume2 className="w-3.5 h-3.5" />
              ) : (
                <VolumeX className="w-3.5 h-3.5" />
              )}
            </button>
            <AudioSettingsControl
              language={language}
              isBgmEnabled={isBgmEnabled}
              isSoundEnabled={isSoundEnabled}
              bgmVolume={bgmVolume}
              sfxVolume={sfxVolume}
              onToggleBgm={handleToggleBgm}
              onToggleSound={() => setIsSoundEnabled((v) => !v)}
              onChangeBgmVolume={setBgmVolume}
              onChangeSfxVolume={setSfxVolume}
              variant="light"
              buttonSize="sm"
            />
            <button
              type="button"
              onClick={() => {
                stopMiniChessBgm();
                onLogout();
              }}
              className="painted-btn-secondary h-8 px-2 sm:px-2.5 rounded-lg inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold text-red-800 cursor-pointer whitespace-nowrap"
              aria-label="Logout"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>

        {/* Center Content Group (No Scroll on Mobile Portrait & Landscape) */}
        <div className="flex-1 min-h-0 flex flex-col justify-center gap-2.5 sm:gap-4 [@media(max-height:520px)]:gap-2">
          {/* Compact Hero Title Card */}
          <div className="painted-card opacity-[0.95] backdrop-blur-[2px] rounded-2xl p-3 sm:p-6 [@media(max-height:520px)]:p-2.5 shrink-0 flex flex-row sm:flex-col [@media(max-height:520px)]:flex-row items-center gap-3 sm:gap-2 [@media(max-height:520px)]:gap-3 text-left sm:text-center [@media(max-height:520px)]:text-left">
            <div className="w-11 h-11 sm:w-14 sm:h-14 [@media(max-height:520px)]:w-10 [@media(max-height:520px)]:h-10 shrink-0 rounded-xl sm:rounded-2xl bg-[#0f766e]/12 border-2 border-[#2b221a] text-[#0f766e] flex items-center justify-center shadow-xs">
              <MiniChessLogoIcon className="w-6 h-6 sm:w-8 sm:h-8 [@media(max-height:520px)]:w-5 [@media(max-height:520px)]:h-5" />
            </div>
            <div className="min-w-0 flex-1 sm:flex-initial [@media(max-height:520px)]:flex-1">
              <h1 className="font-display text-lg sm:text-4xl [@media(max-height:520px)]:text-xl font-black text-[#211b16] tracking-tight leading-tight truncate">
                {mc.modeTitle}
              </h1>
              <p className="text-[11px] sm:text-sm [@media(max-height:520px)]:text-[11px] text-[#5a4e42] max-w-lg sm:mx-auto [@media(max-height:520px)]:mx-0 leading-snug sm:leading-relaxed [@media(max-height:520px)]:leading-snug line-clamp-2 sm:line-clamp-none [@media(max-height:520px)]:line-clamp-1 mt-0.5 sm:mt-1 [@media(max-height:520px)]:mt-0">
                {mc.modeSubtitle}
              </p>
            </div>
          </div>

          {/* Mode Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 landscape:grid-cols-2 gap-2.5 sm:gap-4 [@media(max-height:520px)]:gap-2.5 shrink-0">
            <div className="painted-card opacity-[0.95] backdrop-blur-[2px] rounded-2xl p-3 sm:p-5 [@media(max-height:520px)]:p-3 flex flex-col gap-2 sm:gap-3 [@media(max-height:520px)]:gap-2">
              <div className="flex items-center gap-2.5 sm:flex-col sm:items-stretch sm:gap-2 [@media(max-height:520px)]:flex-row [@media(max-height:520px)]:items-center [@media(max-height:520px)]:gap-2.5">
                <div className="flex items-center justify-between gap-2 shrink-0">
                  <div className="w-9 h-9 sm:w-10 sm:h-10 [@media(max-height:520px)]:w-9 [@media(max-height:520px)]:h-9 rounded-xl bg-teal-700/12 border border-[#2b221a]/40 text-[#0f766e] flex items-center justify-center">
                    <Bot className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
                  </div>
                  <span className="hidden sm:inline [@media(max-height:520px)]:hidden text-[11px] font-bold text-[#0f766e]">
                    {mc.modeVsBotBadge}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <h2 className="font-display text-base sm:text-lg [@media(max-height:520px)]:text-base font-black text-[#211b16] leading-tight truncate">
                      {mc.modeVsBotTitle}
                    </h2>
                    <span className="sm:hidden [@media(max-height:520px)]:inline text-[10px] font-bold text-[#0f766e] shrink-0">
                      {mc.modeVsBotBadge}
                    </span>
                  </div>
                  <p className="text-[11px] sm:text-xs [@media(max-height:520px)]:text-[11px] text-[#5a4e42] mt-0.5 sm:mt-1 [@media(max-height:520px)]:mt-0.5 leading-snug sm:leading-relaxed [@media(max-height:520px)]:leading-snug line-clamp-2 sm:line-clamp-none [@media(max-height:520px)]:line-clamp-2">
                    {mc.modeVsBotDesc}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleOpenVsBot}
                className="painted-btn-primary mt-auto w-full h-9 sm:h-10 [@media(max-height:520px)]:h-9 rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer"
              >
                {mc.enterGameBtn}
              </button>
            </div>

            <div className="painted-card opacity-[0.95] backdrop-blur-[2px] rounded-2xl p-3 sm:p-5 [@media(max-height:520px)]:p-3 flex flex-col gap-2 sm:gap-3 [@media(max-height:520px)]:gap-2">
              <div className="flex items-center gap-2.5 sm:flex-col sm:items-stretch sm:gap-2 [@media(max-height:520px)]:flex-row [@media(max-height:520px)]:items-center [@media(max-height:520px)]:gap-2.5">
                <div className="flex items-center justify-between gap-2 shrink-0">
                  <div className="w-9 h-9 sm:w-10 sm:h-10 [@media(max-height:520px)]:w-9 [@media(max-height:520px)]:h-9 rounded-xl bg-amber-600/15 border border-[#2b221a]/40 text-amber-800 flex items-center justify-center">
                    <Users className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
                  </div>
                  <span className="hidden sm:inline [@media(max-height:520px)]:hidden text-[11px] font-bold text-amber-800">
                    {mc.modeVsFriendBadge}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <h2 className="font-display text-base sm:text-lg [@media(max-height:520px)]:text-base font-black text-[#211b16] leading-tight truncate">
                      {mc.modeVsFriendTitle}
                    </h2>
                    <span className="sm:hidden [@media(max-height:520px)]:inline text-[10px] font-bold text-amber-800 shrink-0">
                      {mc.modeVsFriendBadge}
                    </span>
                  </div>
                  <p className="text-[11px] sm:text-xs [@media(max-height:520px)]:text-[11px] text-[#5a4e42] mt-0.5 sm:mt-1 [@media(max-height:520px)]:mt-0.5 leading-snug sm:leading-relaxed [@media(max-height:520px)]:leading-snug line-clamp-2 sm:line-clamp-none [@media(max-height:520px)]:line-clamp-2">
                    {mc.modeVsFriendDesc}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleOpenVsFriend}
                className="painted-btn-secondary mt-auto w-full h-9 sm:h-10 [@media(max-height:520px)]:h-9 rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer"
              >
                {mc.enterGameBtn}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
