import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bot,
  Check,
  Clock,
  Globe,
  LogOut,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CommanderVectorIcon,
  MiniChessLogoIcon,
  ParticipantVectorAvatar,
} from './assets';
import {
  BOT_PARTICIPANT_TEMPLATES,
  COMMANDER_BY_ID,
  COMMANDERS,
  MINI_CHESS_MAX_PLAYERS,
  MINI_CHESS_UI,
} from './constants';
import { unlockMiniChessAudio } from './engine';
import { AetherChessArena } from './AetherChessArena';
import type { CommanderId, Language, MiniChessScreenMode } from './types';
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
  const [pendingEntryMode, setPendingEntryMode] = useState<'bot' | 'friend' | null>(
    null
  );
  const [isSoundEnabled, setIsSoundEnabled] = useState(true);
  const [enterCountdownSec, setEnterCountdownSec] = useState<number | null>(null);
  const [waitingSecLeft, setWaitingSecLeft] = useState<number>(12);

  const timerRef = useRef<number | null>(null);

  const clearTimers = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearTimers();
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

    setEnterCountdownSec(3);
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
        language={language}
        isSoundEnabled={isSoundEnabled}
        onToggleSound={() => setIsSoundEnabled((v) => !v)}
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
      <div className="painted-world-bg safe-pad-page fixed inset-0 h-dvh w-screen overflow-y-auto ssm-scroll flex flex-col">
        <div className="relative z-10 w-full max-w-4xl mx-auto my-auto flex flex-col gap-3">
          {/* Top Bar */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                clearTimers();
                setScreenMode('mode_select');
              }}
              className="painted-btn-secondary h-9 px-3 rounded-xl inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{mc.commanderBackBtn}</span>
            </button>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleLanguage}
                className="painted-btn-secondary h-9 px-2.5 rounded-xl inline-flex items-center gap-1 text-xs font-bold cursor-pointer"
                aria-label="Ganti bahasa"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>{language.toUpperCase()}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  unlockMiniChessAudio();
                  setIsSoundEnabled((v) => !v);
                }}
                className="painted-btn-secondary h-9 w-9 rounded-xl inline-flex items-center justify-center cursor-pointer"
                aria-label={isSoundEnabled ? mc.muteAria : mc.unmuteAria}
              >
                {isSoundEnabled ? (
                  <Volume2 className="w-4 h-4" />
                ) : (
                  <VolumeX className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Header Card */}
          <div className="painted-card rounded-2xl p-3.5 sm:p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <CommanderVectorIcon commanderId={selectedCommanderId} size={44} />
              <div className="min-w-0">
                <h2 className="font-display text-lg sm:text-xl font-black text-[#211b16] leading-tight">
                  {mc.commanderSelectTitle}
                </h2>
                <p className="text-xs text-[#5a4e42] leading-snug">
                  {mc.commanderSelectSub}
                </p>
              </div>
            </div>
            <div className="hidden sm:block text-right text-xs text-[#5a4e42] shrink-0">
              <p className="font-extrabold text-[#211b16]">{selectedCmd.name}</p>
              <p className={selectedCmd.textAccentClass}>
                {language === 'en' ? selectedCmd.shortDescEn : selectedCmd.shortDesc}
              </p>
            </div>
          </div>

          {/* 4 Commanders Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-3">
            {COMMANDERS.map((cmd) => {
              const isSelected = cmd.id === selectedCommanderId;
              return (
                <button
                  key={cmd.id}
                  type="button"
                  onClick={() => {
                    unlockMiniChessAudio();
                    setSelectedCommanderId(cmd.id);
                  }}
                  className={`rounded-2xl border-2 p-3 text-left flex flex-col gap-2 transition-all cursor-pointer ${
                    isSelected
                      ? `${cmd.bgTintClass} border-[#211b16] ring-2 ring-amber-400 shadow-lg -translate-y-0.5`
                      : 'painted-panel hover:border-[#211b16]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-1.5">
                    <CommanderVectorIcon commanderId={cmd.id} size={40} />
                    <span className="text-[10.5px] font-bold text-[#5a4e42]">
                      {isSelected
                        ? mc.commanderSelectedTag
                        : language === 'en'
                          ? cmd.roleTagEn
                          : cmd.roleTag}
                    </span>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <p className="font-display text-sm sm:text-base font-black text-[#211b16]">
                        {cmd.name}
                      </p>
                      {isSelected && (
                        <Check
                          className="w-4 h-4 shrink-0"
                          style={{ color: cmd.accentHex }}
                        />
                      )}
                    </div>
                    <p className={`text-xs font-bold ${cmd.textAccentClass}`}>
                      {language === 'en' ? cmd.skillNameEn : cmd.skillName}
                    </p>
                  </div>

                  <p className="text-[11px] font-bold text-[#211b16] leading-snug">
                    {language === 'en' ? cmd.shortDescEn : cmd.shortDesc}
                  </p>
                  <p className="hidden sm:block text-[11px] text-[#5a4e42] leading-snug mt-auto">
                    {language === 'en' ? cmd.detailDescEn : cmd.detailDesc}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Action Row */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setScreenMode('mode_select')}
              className="painted-btn-secondary h-11 px-5 rounded-xl text-xs sm:text-sm font-bold cursor-pointer whitespace-nowrap"
            >
              {mc.commanderBackBtn}
            </button>
            <button
              type="button"
              onClick={handleConfirmCommander}
              className="painted-btn-primary flex-1 h-11 px-5 rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer whitespace-nowrap"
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
      <div className="painted-world-bg safe-pad-page fixed inset-0 h-dvh w-screen flex items-center justify-center overflow-y-auto">
        <div className="relative z-10 painted-card w-full max-w-md rounded-2xl p-5 sm:p-6 text-center space-y-4">
          <p className="text-xs font-bold tracking-wider uppercase text-[#0f766e]">
            {mc.commanderEnteringTitle}
          </p>

          <div className="flex items-center justify-center gap-3">
            <CommanderVectorIcon commanderId={selectedCommanderId} size={52} />
            <div className="text-left">
              <p className="font-display text-lg font-black text-[#211b16]">
                {selectedCmd.name}
              </p>
              <p className={`text-xs font-bold ${selectedCmd.textAccentClass}`}>
                {language === 'en' ? selectedCmd.skillNameEn : selectedCmd.skillName}
              </p>
              <p className="text-xs text-[#5a4e42]">
                {language === 'en' ? selectedCmd.shortDescEn : selectedCmd.shortDesc}
              </p>
            </div>
          </div>

          <div className="painted-panel rounded-xl p-4 space-y-2">
            <div className="w-12 h-12 rounded-full bg-[#0f766e] text-white border-2 border-[#211b16] flex items-center justify-center mx-auto text-lg font-extrabold tabular-nums">
              {enterCountdownSec ?? 0}
            </div>
            <p className="text-xs font-bold text-[#0b4f4a]">
              {mc.enterArenaCountdown.replace('{sec}', String(enterCountdownSec ?? 0))}
            </p>
            <p className="text-[11px] text-[#5a4e42]">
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
              className="painted-btn-secondary flex-1 h-10 rounded-xl text-xs font-bold cursor-pointer"
            >
              {mc.commanderCancelEnterBtn}
            </button>
            <button
              type="button"
              onClick={handleStartNow}
              className="painted-btn-primary flex-1 h-10 rounded-xl text-xs font-extrabold cursor-pointer"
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
      <div className="painted-world-bg safe-pad-page fixed inset-0 h-dvh w-screen overflow-y-auto ssm-scroll flex items-center justify-center">
        <div className="relative z-10 painted-card w-full max-w-2xl rounded-2xl p-4 sm:p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                clearTimers();
                setScreenMode('mode_select');
              }}
              className="painted-btn-secondary h-9 px-3 rounded-xl inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{mc.waitingCancelBtn}</span>
            </button>
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0b4f4a] tabular-nums">
              <Clock className="w-4 h-4 text-[#0f766e]" />
              <span>{mc.waitingCountdown.replace('{sec}', String(waitingSecLeft))}</span>
            </div>
          </div>

          <div>
            <h3 className="font-display text-lg font-black text-[#211b16]">
              {mc.waitingTitle}
            </h3>
            <p className="text-xs text-[#5a4e42]">
              {mc.waitingSubtitle.replace('{count}', String(MINI_CHESS_MAX_PLAYERS))}
            </p>
          </div>

          {/* Quick Commander Switcher */}
          <div className="grid grid-cols-4 gap-1.5">
            {COMMANDERS.map((cmd) => {
              const active = cmd.id === selectedCommanderId;
              return (
                <button
                  key={cmd.id}
                  type="button"
                  onClick={() => setSelectedCommanderId(cmd.id)}
                  className={`rounded-xl border-2 px-2 py-1.5 flex items-center gap-1.5 min-w-0 text-left cursor-pointer transition-all ${
                    active
                      ? `${cmd.bgTintClass} border-[#211b16] shadow-xs`
                      : 'bg-[#f8f1e4] border-[#cbb797] hover:border-[#211b16]'
                  }`}
                >
                  <CommanderVectorIcon commanderId={cmd.id} size={22} />
                  <div className="min-w-0">
                    <p className="text-[11px] font-extrabold text-[#211b16] truncate leading-tight">
                      {cmd.name}
                    </p>
                    <p className={`text-[9.5px] font-bold truncate leading-tight ${cmd.textAccentClass}`}>
                      {language === 'en' ? cmd.roleTagEn : cmd.roleTag}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* 4-Seat Roster */}
          <div className="grid grid-cols-2 gap-2">
            {seats.map((seat) => (
              <div
                key={seat.id}
                className={`rounded-xl border p-2.5 flex items-center gap-2.5 ${
                  seat.isPlayer
                    ? 'bg-emerald-50 border-emerald-500'
                    : 'bg-[#f8f1e4] border-[#cbb797]'
                }`}
              >
                <ParticipantVectorAvatar
                  heroId={seat.avatarHero}
                  accentHex={seat.accentHex}
                  isPlayer={seat.isPlayer}
                  size={30}
                />
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-[#211b16] truncate">
                    {seat.isPlayer ? `${seat.name} (${mc.you})` : seat.name}
                  </p>
                  <p className="text-[10.5px] font-semibold text-[#0f766e]">
                    {seat.role}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <p className="text-[11px] text-[#5a4e42] leading-snug">{mc.waitingNote}</p>

          <button
            type="button"
            onClick={handleStartNow}
            className="painted-btn-primary w-full h-11 rounded-xl text-sm font-extrabold cursor-pointer"
          >
            {mc.waitingStartNowBtn}
          </button>
        </div>
      </div>
    );
  }

  // Mode Select Screen (Default entry after Login)
  return (
    <div className="painted-world-bg safe-pad-page fixed inset-0 h-dvh w-screen overflow-y-auto ssm-scroll flex flex-col">
      <div className="relative z-10 w-full max-w-3xl mx-auto my-auto flex flex-col gap-3.5 sm:gap-4">
        {/* Clean Single-Row Top Bar */}
        <div className="flex items-center justify-between gap-2">
          <div className="text-xs font-semibold text-[#f3ead9] truncate">
            <span>{currentUser.displayName}</span>
            <span className="mx-1.5 opacity-55">·</span>
            <span className="tabular-nums opacity-90">
              {stats.wins}W / {stats.top2} Top 2 / {stats.points} pts
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleLanguage}
              className="painted-btn-secondary h-8 px-2.5 rounded-lg inline-flex items-center gap-1 text-xs font-bold cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{language.toUpperCase()}</span>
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
            <button
              type="button"
              onClick={onLogout}
              className="painted-btn-secondary h-8 px-2.5 rounded-lg inline-flex items-center gap-1 text-xs font-bold text-red-800 cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>

        {/* Hero Title Card */}
        <div className="painted-card rounded-2xl p-5 sm:p-6 text-center space-y-2">
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-[#0f766e]/12 border-2 border-[#2b221a] text-[#0f766e] flex items-center justify-center mx-auto shadow-xs">
            <MiniChessLogoIcon className="w-7 h-7 sm:w-8 sm:h-8" />
          </div>
          <h1 className="font-display text-2xl sm:text-4xl font-black text-[#211b16] tracking-tight">
            {mc.modeTitle}
          </h1>
          <p className="text-xs sm:text-sm text-[#5a4e42] max-w-lg mx-auto leading-relaxed">
            {mc.modeSubtitle}
          </p>
        </div>

        {/* Mode Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
          <div className="painted-card rounded-2xl p-4 sm:p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="w-10 h-10 rounded-xl bg-teal-700/12 border border-[#2b221a]/40 text-[#0f766e] flex items-center justify-center">
                <Bot className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-bold text-[#0f766e]">
                {mc.modeVsBotBadge}
              </span>
            </div>
            <div>
              <h2 className="font-display text-lg font-black text-[#211b16]">
                {mc.modeVsBotTitle}
              </h2>
              <p className="text-xs text-[#5a4e42] mt-1 leading-relaxed">
                {mc.modeVsBotDesc}
              </p>
            </div>
            <button
              type="button"
              onClick={handleOpenVsBot}
              className="painted-btn-primary mt-auto w-full h-10 rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer"
            >
              {mc.enterGameBtn}
            </button>
          </div>

          <div className="painted-card rounded-2xl p-4 sm:p-5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="w-10 h-10 rounded-xl bg-amber-600/15 border border-[#2b221a]/40 text-amber-800 flex items-center justify-center">
                <Users className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-bold text-amber-800">
                {mc.modeVsFriendBadge}
              </span>
            </div>
            <div>
              <h2 className="font-display text-lg font-black text-[#211b16]">
                {mc.modeVsFriendTitle}
              </h2>
              <p className="text-xs text-[#5a4e42] mt-1 leading-relaxed">
                {mc.modeVsFriendDesc}
              </p>
            </div>
            <button
              type="button"
              onClick={handleOpenVsFriend}
              className="painted-btn-secondary mt-auto w-full h-10 rounded-xl text-xs sm:text-sm font-extrabold cursor-pointer"
            >
              {mc.enterGameBtn}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
