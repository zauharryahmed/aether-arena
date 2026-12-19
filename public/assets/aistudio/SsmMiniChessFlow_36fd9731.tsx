import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import {
  AlertCircle,
  ArrowLeft,
  Bot,
  Check,
  Clock,
  RefreshCw,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { db, isFirebaseConfigured } from '../../firebase.js';
import type { FriendEntry, GameInvite, UserProfile } from '../../types/chat';
import {
  cancelMiniChessRoom,
  createMiniChessRoom,
  markMiniChessRoomPlaying,
  sendMiniChessInvite,
  startMiniChessRoomWithBots,
} from '../../services/ssmService';
import { useTranslation } from '../../i18n/LanguageContext';
import { Avatar } from '../../components/Avatar';
import {
  CommanderVectorIcon,
  MiniChessLogoIcon,
  ParticipantVectorAvatar,
} from './assets';
import {
  BOT_PARTICIPANT_TEMPLATES,
  COMMANDERS,
  COMMANDER_BY_ID,
  MINI_CHESS_MAX_PLAYERS,
  MINI_CHESS_UI,
  MINI_CHESS_WAITING_SECONDS,
} from './constants';
import { SsmMiniChessArena } from './SsmMiniChessArena';
import { unlockMiniChessAudio } from './engine';
import type {
  CommanderId,
  MiniChessRoom,
  MiniChessScreenMode,
} from './types';

interface SsmMiniChessFlowProps {
  isOpen: boolean;
  currentUser: UserProfile;
  friendsWithPresence: Array<{ friend: FriendEntry; isOnline: boolean }>;
  outgoingMiniChessInvites: GameInvite[];
  activeRoomId: string | null;
  isSoundEnabled: boolean;
  onToggleSound: () => void;
  onExitToLobby: () => void;
  onClearRoom: () => void;
  onAwardCoins?: (coins: number) => void;
  onGameplayActive?: () => void;
}

export const SsmMiniChessFlow: React.FC<SsmMiniChessFlowProps> = ({
  isOpen,
  currentUser,
  friendsWithPresence,
  outgoingMiniChessInvites,
  activeRoomId,
  isSoundEnabled,
  onToggleSound,
  onExitToLobby,
  onClearRoom,
  onAwardCoins,
  onGameplayActive,
}) => {
  const { language } = useTranslation();
  const mc = MINI_CHESS_UI[language];

  const [screenMode, setScreenMode] = useState<MiniChessScreenMode>(() =>
    activeRoomId ? 'waiting_room' : 'mode_select'
  );
  const [selectedCommanderId, setSelectedCommanderId] =
    useState<CommanderId>('brave');
  const [pendingEntryMode, setPendingEntryMode] = useState<
    'bot' | 'friend' | null
  >(null);
  const [waitingRoomId, setWaitingRoomId] = useState<string | null>(activeRoomId);
  const [room, setRoom] = useState<MiniChessRoom | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(15);
  const [enterCountdownSec, setEnterCountdownSec] = useState<number | null>(null);
  const [noPlayerNotice, setNoPlayerNotice] = useState<boolean>(false);
  const [creatingRoom, setCreatingRoom] = useState(false);
  const [invitingUid, setInvitingUid] = useState<string | null>(null);
  const [waitingError, setWaitingError] = useState<string | null>(null);
  const [failureReason, setFailureReason] = useState<'timeout' | 'declined' | null>(null);
  const [transitionMessage, setTransitionMessage] = useState<string | null>(null);

  const countdownIntervalRef = useRef<number | null>(null);
  const enterCountdownRef = useRef<number | null>(null);
  const transitionTimeoutRef = useRef<number | null>(null);
  const handlingTimeoutRef = useRef<boolean>(false);
  const roomRef = useRef<MiniChessRoom | null>(null);
  roomRef.current = room;
  const waitingRoomIdRef = useRef<string | null>(waitingRoomId);
  waitingRoomIdRef.current = waitingRoomId;
  const outgoingInvitesRef = useRef<GameInvite[]>(outgoingMiniChessInvites);
  outgoingInvitesRef.current = outgoingMiniChessInvites;
  const noSelectCleanupRef = useRef<(() => void) | null>(null);
  const bindNoSelectRef = useCallback((el: HTMLDivElement | null) => {
    if (noSelectCleanupRef.current) {
      noSelectCleanupRef.current();
      noSelectCleanupRef.current = null;
    }
    if (!el) return;
    const prevent = (e: Event) => {
      e.preventDefault();
    };
    el.addEventListener('selectstart', prevent, { capture: true });
    el.addEventListener('copy', prevent, { capture: true });
    el.addEventListener('contextmenu', prevent, { capture: true });
    noSelectCleanupRef.current = () => {
      el.removeEventListener('selectstart', prevent, { capture: true });
      el.removeEventListener('copy', prevent, { capture: true });
      el.removeEventListener('contextmenu', prevent, { capture: true });
    };
  }, []);

  const clearWaitingTimers = useCallback(() => {
    if (countdownIntervalRef.current !== null) {
      window.clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }
    if (enterCountdownRef.current !== null) {
      window.clearInterval(enterCountdownRef.current);
      enterCountdownRef.current = null;
    }
    if (transitionTimeoutRef.current !== null) {
      window.clearTimeout(transitionTimeoutRef.current);
      transitionTimeoutRef.current = null;
    }
  }, []);

  // Sync external accepted/playing Mini Chess roomId (e.g. invited friend accepted from top banner or lobby)
  useEffect(() => {
    if (!activeRoomId) return;
    setWaitingRoomId(activeRoomId);
    setFailureReason(null);
    setWaitingError(null);
    setTransitionMessage(null);
    setScreenMode((prev) => (prev === 'arena' ? prev : 'waiting_room'));
  }, [activeRoomId]);

  // Clear timers & cancel host waiting room if modal closes or unmounts while waiting
  useEffect(() => {
    if (!isOpen) {
      clearWaitingTimers();
      const targetId = waitingRoomIdRef.current;
      const curRoom = roomRef.current;
      if (targetId && curRoom && curRoom.hostUid === currentUser.uid && curRoom.status === 'waiting') {
        const ids = getRoomPendingInviteIds(targetId);
        void cancelMiniChessRoom(targetId, ids).catch(() => {});
      }
    }
    return () => {
      clearWaitingTimers();
    };
  }, [isOpen, clearWaitingTimers, currentUser.uid]);

  useEffect(() => {
    return () => {
      clearWaitingTimers();
      const targetId = waitingRoomIdRef.current;
      const curRoom = roomRef.current;
      if (targetId && curRoom && curRoom.hostUid === currentUser.uid && curRoom.status === 'waiting') {
        const ids = outgoingInvitesRef.current
          .filter((inv) => inv.roomId === targetId && (inv.status === 'pending' || inv.status === 'playing'))
          .map((inv) => inv.id);
        void cancelMiniChessRoom(targetId, ids).catch(() => {});
      }
    };
  }, [clearWaitingTimers, currentUser.uid]);

  // Subscribe to real-time Mini Chess room document
  useEffect(() => {
    if (!isOpen || !waitingRoomId || !isFirebaseConfigured) {
      setRoom(null);
      return;
    }

    const unsub = onSnapshot(
      doc(db, 'miniChessRooms', waitingRoomId),
      (snap) => {
        if (!snap.exists()) {
          setRoom(null);
          return;
        }
        const data = snap.data() as Omit<MiniChessRoom, 'id'>;
        setRoom({
          id: snap.id,
          ...data,
        });
      },
      (err) => {
        console.warn('MiniChess room listener error:', err);
      }
    );

    return () => unsub();
  }, [isOpen, waitingRoomId]);

  const invitesForCurrentRoom = useMemo(
    () =>
      waitingRoomId
        ? outgoingMiniChessInvites.filter((inv) => inv.roomId === waitingRoomId)
        : [],
    [outgoingMiniChessInvites, waitingRoomId]
  );

  const isHost = Boolean(room && room.hostUid === currentUser.uid);

  const onlineFriends = useMemo(
    () => friendsWithPresence.filter((f) => f.isOnline),
    [friendsWithPresence]
  );

  const getRoomPendingInviteIds = useCallback((targetRoomId: string) => {
    return outgoingInvitesRef.current
      .filter(
        (inv) =>
          inv.roomId === targetRoomId &&
          (inv.status === 'pending' || inv.status === 'playing')
      )
      .map((inv) => inv.id);
  }, []);

  const handleOpenVsBot = () => {
    unlockMiniChessAudio();
    clearWaitingTimers();
    setFailureReason(null);
    setTransitionMessage(null);
    setWaitingError(null);
    setWaitingRoomId(null);
    setRoom(null);
    setNoPlayerNotice(false);
    setEnterCountdownSec(null);
    onClearRoom();
    setPendingEntryMode('bot');
    setScreenMode('commander_select');
  };

  const startFreshWaitingRoom = useCallback(async () => {
    if (!isFirebaseConfigured) {
      setWaitingError(mc.errFirebaseNotConfigured);
      return;
    }

    clearWaitingTimers();
    handlingTimeoutRef.current = false;
    setFailureReason(null);
    setTransitionMessage(null);
    setWaitingError(null);
    setCreatingRoom(true);

    try {
      const expiresAtMs = Date.now() + 15000;
      const newRoomId = await createMiniChessRoom(currentUser, expiresAtMs);
      setWaitingRoomId(newRoomId);
      setSecondsLeft(15);
      setScreenMode('waiting_room');
    } catch (err) {
      setWaitingError(
        err instanceof Error ? err.message : mc.errCreateRoom
      );
      setScreenMode('mode_select');
    } finally {
      setCreatingRoom(false);
    }
  }, [clearWaitingTimers, currentUser, mc.errCreateRoom, mc.errFirebaseNotConfigured]);

  const handleOpenVsFriend = () => {
    unlockMiniChessAudio();
    clearWaitingTimers();
    setFailureReason(null);
    setTransitionMessage(null);
    setWaitingError(null);
    setNoPlayerNotice(false);
    setEnterCountdownSec(null);
    setPendingEntryMode('friend');
    setScreenMode('commander_select');
  };

  const handleConfirmCommanderAndEnter = () => {
    unlockMiniChessAudio();
    clearWaitingTimers();
    if (pendingEntryMode === 'friend') {
      void startFreshWaitingRoom();
      return;
    }

    setScreenMode('entering');
    setEnterCountdownSec(10);
    enterCountdownRef.current = window.setInterval(() => {
      setEnterCountdownSec((prev) => {
        if (prev === null || prev <= 1) {
          if (enterCountdownRef.current !== null) {
            window.clearInterval(enterCountdownRef.current);
            enterCountdownRef.current = null;
          }
          setEnterCountdownSec(null);
          setScreenMode('arena');
          return null;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleCancelEntering = () => {
    clearWaitingTimers();
    setEnterCountdownSec(null);
    setScreenMode('commander_select');
  };

  const handleBackFromCommanderSelect = () => {
    clearWaitingTimers();
    setEnterCountdownSec(null);
    setPendingEntryMode(null);
    setScreenMode('mode_select');
  };

  const handleReinvite = async () => {
    if (waitingRoomId && isHost) {
      const ids = getRoomPendingInviteIds(waitingRoomId);
      void cancelMiniChessRoom(waitingRoomId, ids).catch(() => {});
    }
    await startFreshWaitingRoom();
  };

  const handleCancelWaitingToModeSelect = async () => {
    clearWaitingTimers();
    const targetRoomId = waitingRoomIdRef.current;
    if (targetRoomId && roomRef.current?.hostUid === currentUser.uid && roomRef.current.status === 'waiting') {
      const ids = getRoomPendingInviteIds(targetRoomId);
      await cancelMiniChessRoom(targetRoomId, ids).catch(() => {});
    }
    handlingTimeoutRef.current = false;
    setWaitingRoomId(null);
    setRoom(null);
    setFailureReason(null);
    setTransitionMessage(null);
    setWaitingError(null);
    onClearRoom();
    setScreenMode('mode_select');
  };

  const handleExitFromMiniChessToLobby = async () => {
    clearWaitingTimers();
    const targetRoomId = waitingRoomIdRef.current;
    if (targetRoomId && roomRef.current?.hostUid === currentUser.uid && roomRef.current.status === 'waiting') {
      const ids = getRoomPendingInviteIds(targetRoomId);
      await cancelMiniChessRoom(targetRoomId, ids).catch(() => {});
    }
    setWaitingRoomId(null);
    setRoom(null);
    onClearRoom();
    onExitToLobby();
  };

  const handleInviteFriend = async (target: FriendEntry) => {
    if (!waitingRoomId || !room || room.status !== 'waiting' || failureReason) return;
    setWaitingError(null);
    setInvitingUid(target.uid);
    try {
      // Refresh 20s timer cleanly when the very first invite for this room is sent
      const isFirstInvite = invitesForCurrentRoom.length === 0;
      const refreshedExpiresAt = isFirstInvite
        ? Date.now() + MINI_CHESS_WAITING_SECONDS * 1000
        : undefined;
      await sendMiniChessInvite(currentUser, target, waitingRoomId, refreshedExpiresAt);
      if (refreshedExpiresAt) {
        setSecondsLeft(MINI_CHESS_WAITING_SECONDS);
      }
    } catch (err) {
      setWaitingError(
        err instanceof Error ? err.message : mc.errSendInvite
      );
    } finally {
      setInvitingUid(null);
    }
  };

  // Detect room transitions: starting (4/4 humans) -> playing -> arena, or cancelled
  useEffect(() => {
    if (
      !isOpen ||
      !room ||
      screenMode === 'mode_select' ||
      screenMode === 'commander_select'
    ) {
      return;
    }

    if (room.status === 'playing') {
      clearWaitingTimers();
      setTransitionMessage(null);
      setScreenMode('arena');
      return;
    }

    if (room.status === 'starting' || (room.status === 'waiting' && room.players.length >= MINI_CHESS_MAX_PLAYERS)) {
      clearWaitingTimers();
      setTransitionMessage(mc.waitingAll4Ready);
      if (transitionTimeoutRef.current === null) {
        transitionTimeoutRef.current = window.setTimeout(() => {
          transitionTimeoutRef.current = null;
          if (room.hostUid === currentUser.uid) {
            void markMiniChessRoomPlaying(room.id).catch(() => {});
          }
          setScreenMode('arena');
        }, 1350);
      }
      return;
    }

    if (room.status === 'cancelled' && screenMode === 'waiting_room') {
      clearWaitingTimers();
      setTransitionMessage(null);
      setFailureReason((prev) => prev ?? 'timeout');
    }
  }, [
    clearWaitingTimers,
    currentUser.uid,
    isOpen,
    mc.waitingAll4Ready,
    room,
    screenMode,
  ]);

  // Detect when host sent >=1 invite, 0 joined, and EVERY invite was declined
  useEffect(() => {
    if (!isOpen || screenMode !== 'waiting_room' || !room || !isHost) return;
    if (room.status !== 'waiting' || failureReason || handlingTimeoutRef.current) return;
    if (room.players.length > 1) return;
    if (invitesForCurrentRoom.length === 0) return;

    const pendingOrPlaying = invitesForCurrentRoom.filter(
      (i) => i.status === 'pending' || i.status === 'playing'
    );
    const declinedCount = invitesForCurrentRoom.filter(
      (i) => i.status === 'declined'
    ).length;

    if (pendingOrPlaying.length === 0 && declinedCount > 0) {
      handlingTimeoutRef.current = true;
      clearWaitingTimers();
      setFailureReason('declined');
      void cancelMiniChessRoom(room.id, []).catch(() => {});
    }
  }, [
    clearWaitingTimers,
    failureReason,
    invitesForCurrentRoom,
    isHost,
    isOpen,
    room,
    screenMode,
  ]);

  // 20-second Waiting Room countdown interval
  useEffect(() => {
    if (!isOpen || screenMode !== 'waiting_room' || !room || room.status !== 'waiting' || failureReason) {
      if (countdownIntervalRef.current !== null) {
        window.clearInterval(countdownIntervalRef.current);
        countdownIntervalRef.current = null;
      }
      return;
    }

    const syncCountdown = () => {
      const currentRoom = roomRef.current;
      if (!currentRoom || currentRoom.status !== 'waiting') return;

      const remainingMs = Math.max(0, currentRoom.expiresAt - Date.now());
      const nextSec = Math.ceil(remainingMs / 1000);
      setSecondsLeft(nextSec);

      if (remainingMs <= 0 && !handlingTimeoutRef.current) {
        handlingTimeoutRef.current = true;
        if (countdownIntervalRef.current !== null) {
          window.clearInterval(countdownIntervalRef.current);
          countdownIntervalRef.current = null;
        }

        const humanCount = currentRoom.players.length;
        if (humanCount >= 2 && humanCount < MINI_CHESS_MAX_PLAYERS) {
          const neededBots = MINI_CHESS_MAX_PLAYERS - humanCount;
          setTransitionMessage(
            mc.waitingBotFillNotice.replace('{bots}', String(neededBots))
          );

          if (currentRoom.hostUid === currentUser.uid) {
            const bots = BOT_PARTICIPANT_TEMPLATES.slice(0, neededBots).map((b) => ({
              id: b.id,
              name: b.name,
              avatarHero: b.avatarHero,
              accentHex: b.accentHex,
            }));
            if (transitionTimeoutRef.current === null) {
              transitionTimeoutRef.current = window.setTimeout(() => {
                transitionTimeoutRef.current = null;
                void startMiniChessRoomWithBots(currentRoom.id, bots).catch(() => {
                  setFailureReason('timeout');
                });
              }, 1150);
            }
          }
        } else if (humanCount <= 1) {
          setTransitionMessage(null);
          setNoPlayerNotice(true);
          setFailureReason('timeout');
          if (currentRoom.hostUid === currentUser.uid) {
            const pendingIds = getRoomPendingInviteIds(currentRoom.id);
            void cancelMiniChessRoom(currentRoom.id, pendingIds).catch(() => {});
          }
        }
      }
    };

    syncCountdown();
    countdownIntervalRef.current = window.setInterval(syncCountdown, 250);

    return () => {
      if (countdownIntervalRef.current !== null) {
        window.clearInterval(countdownIntervalRef.current);
        countdownIntervalRef.current = null;
      }
    };
  }, [
    currentUser.uid,
    failureReason,
    getRoomPendingInviteIds,
    isOpen,
    mc.waitingBotFillNotice,
    room?.id,
    room?.status,
    room?.expiresAt,
    screenMode,
  ]);

  if (screenMode === 'arena') {
    return (
      <SsmMiniChessArena
        playerName={currentUser.displayName || ''}
        currentUserUid={currentUser.uid}
        room={room}
        commanderId={selectedCommanderId}
        isSoundEnabled={isSoundEnabled}
        onToggleSound={onToggleSound}
        onExitToLobby={() => {
          void handleExitFromMiniChessToLobby();
        }}
        onPlayAgainRoom={
          room
            ? () => {
                setWaitingRoomId(null);
                setRoom(null);
                setPendingEntryMode(null);
                onClearRoom();
                setScreenMode('mode_select');
              }
            : undefined
        }
        onAwardCoins={onAwardCoins}
        onGameplayActive={onGameplayActive}
      />
    );
  }

  if (screenMode === 'commander_select') {
    const selectedCmd = COMMANDER_BY_ID[selectedCommanderId];
    return (
      <div
        ref={bindNoSelectRef}
        onCopy={(e) => e.preventDefault()}
        onContextMenu={(e) => e.preventDefault()}
        className="ssm-mc-no-select relative flex-1 min-h-0 p-2.5 sm:p-4 bg-[#F8FAFB] overflow-y-auto ssm-scroll"
      >
        <div className="w-full max-w-3xl mx-auto flex flex-col gap-2.5 sm:gap-3">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleBackFromCommanderSelect}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#54656F] hover:text-[#111B21] transition-colors cursor-pointer min-h-[30px]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{mc.commanderBackBtn}</span>
            </button>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  unlockMiniChessAudio();
                  onToggleSound();
                }}
                aria-label={isSoundEnabled ? mc.muteAria : mc.unmuteAria}
                className="w-8 h-8 rounded-full border border-[#E6ECE9] bg-white flex items-center justify-center text-[#54656F] hover:bg-[#F0F2F5] hover:text-[#111B21] transition-colors cursor-pointer"
              >
                {isSoundEnabled ? (
                  <Volume2 className="w-4 h-4" />
                ) : (
                  <VolumeX className="w-4 h-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() => void handleExitFromMiniChessToLobby()}
                aria-label={mc.lobby}
                title={mc.lobby}
                className="w-8 h-8 rounded-full border border-[#E6ECE9] bg-white flex items-center justify-center text-[#54656F] hover:bg-red-50 hover:border-red-200 hover:text-red-600 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-[#E6ECE9] px-3 py-2.5 sm:px-4 sm:py-3 flex items-center justify-between gap-3 shadow-2xs">
            <div className="flex items-center gap-2.5 min-w-0">
              <CommanderVectorIcon commanderId={selectedCommanderId} size={34} />
              <div className="min-w-0">
                <h3 className="font-display text-sm sm:text-base font-extrabold text-[#111B21] leading-tight">
                  {mc.commanderSelectTitle}
                </h3>
                <p className="text-[11px] sm:text-xs text-[#54656F] leading-snug">
                  {mc.commanderSelectSub}
                </p>
              </div>
            </div>
            <span
              className={`hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-bold shrink-0 ${selectedCmd.bgTintClass} ${selectedCmd.borderTintClass} ${selectedCmd.textAccentClass}`}
            >
              {selectedCmd.name} ·{' '}
              {language === 'en' ? selectedCmd.shortDescEn : selectedCmd.shortDesc}
            </span>
          </div>

          {waitingError && (
            <div className="rounded-xl bg-red-50 border border-red-200 p-2.5 text-xs text-red-700 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{waitingError}</span>
            </div>
          )}

          <div className="grid grid-cols-2 landscape:grid-cols-4 sm:grid-cols-4 gap-2">
            {COMMANDERS.map((cmd) => {
              const isSelected = cmd.id === selectedCommanderId;
              const roleTag = language === 'en' ? cmd.roleTagEn : cmd.roleTag;
              const skillName = language === 'en' ? cmd.skillNameEn : cmd.skillName;
              const shortDesc = language === 'en' ? cmd.shortDescEn : cmd.shortDesc;
              const detailDesc =
                language === 'en' ? cmd.detailDescEn : cmd.detailDesc;

              return (
                <button
                  key={cmd.id}
                  type="button"
                  onClick={() => {
                    unlockMiniChessAudio();
                    setSelectedCommanderId(cmd.id);
                  }}
                  className={`rounded-2xl border p-2.5 sm:p-3 text-left flex flex-col gap-1.5 transition-all cursor-pointer ${
                    isSelected
                      ? `${cmd.bgTintClass} ${cmd.borderTintClass} ring-2 ring-offset-1 shadow-sm`
                      : 'bg-white border-[#D8E3DF] hover:border-[#008069]/60 hover:bg-[#F4FBF7]'
                  }`}
                  style={
                    isSelected
                      ? ({ '--tw-ring-color': cmd.accentHex } as React.CSSProperties)
                      : undefined
                  }
                >
                  <div className="flex items-start justify-between gap-1.5">
                    <CommanderVectorIcon commanderId={cmd.id} size={34} />
                    <span
                      className={`text-[9.5px] font-extrabold px-1.5 py-0.5 rounded-full border leading-none ${
                        isSelected
                          ? 'bg-white border-current'
                          : 'bg-slate-50 border-slate-200 text-[#54656F]'
                      }`}
                      style={isSelected ? { color: cmd.accentHex } : undefined}
                    >
                      {isSelected ? mc.commanderSelectedTag : roleTag}
                    </span>
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <p className="font-display text-xs sm:text-sm font-extrabold text-[#111B21] truncate">
                        {cmd.name}
                      </p>
                      {isSelected && (
                        <Check
                          className="w-3.5 h-3.5 shrink-0"
                          style={{ color: cmd.accentHex }}
                        />
                      )}
                    </div>
                    <p
                      className={`text-[10.5px] font-bold truncate ${cmd.textAccentClass}`}
                    >
                      {skillName}
                    </p>
                  </div>

                  <p className="text-[10px] font-semibold text-[#111B21] leading-snug landscape:line-clamp-2 sm:line-clamp-none">
                    {shortDesc}
                  </p>
                  <p className="hidden sm:block text-[10px] text-[#54656F] leading-snug mt-auto">
                    {detailDesc}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 pt-0.5">
            <button
              type="button"
              onClick={handleBackFromCommanderSelect}
              className="px-3.5 py-2.5 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] text-xs font-bold text-[#54656F] transition-colors cursor-pointer shrink-0"
            >
              {mc.commanderBackBtn}
            </button>
            <button
              type="button"
              disabled={creatingRoom}
              onClick={handleConfirmCommanderAndEnter}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] disabled:opacity-60 text-white text-xs sm:text-sm font-extrabold transition-colors cursor-pointer shadow-xs"
            >
              {creatingRoom
                ? mc.waitingInvitedPending
                : `${mc.commanderConfirmBtn} (${selectedCmd.name})`}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (screenMode === 'entering') {
    const selectedCmd = COMMANDER_BY_ID[selectedCommanderId];
    const secDisplay = enterCountdownSec ?? 0;
    return (
      <div
        ref={bindNoSelectRef}
        onCopy={(e) => e.preventDefault()}
        onContextMenu={(e) => e.preventDefault()}
        className="ssm-mc-no-select relative flex-1 min-h-0 p-3 sm:p-5 bg-[#F8FAFB] flex items-center justify-center overflow-y-auto ssm-scroll"
      >
        <div className="w-full max-w-md rounded-2xl bg-white border border-[#E6ECE9] p-5 text-center space-y-3.5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#008069]">
              {mc.commanderEnteringTitle}
            </span>
            <button
              type="button"
              onClick={() => {
                unlockMiniChessAudio();
                onToggleSound();
              }}
              aria-label={isSoundEnabled ? mc.muteAria : mc.unmuteAria}
              className="w-7 h-7 rounded-full border border-[#E6ECE9] bg-[#F8FAFB] flex items-center justify-center text-[#54656F] hover:bg-[#F0F2F5] cursor-pointer"
            >
              {isSoundEnabled ? (
                <Volume2 className="w-3.5 h-3.5" />
              ) : (
                <VolumeX className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          <div className="flex items-center justify-center gap-3">
            <CommanderVectorIcon commanderId={selectedCommanderId} size={46} />
            <div className="text-left min-w-0">
              <p className="text-xs font-extrabold text-[#111B21]">
                {selectedCmd.name}
              </p>
              <p className={`text-[11px] font-bold ${selectedCmd.textAccentClass}`}>
                {language === 'en' ? selectedCmd.skillNameEn : selectedCmd.skillName}
              </p>
              <p className="text-[10.5px] text-[#54656F]">
                {language === 'en' ? selectedCmd.shortDescEn : selectedCmd.shortDesc}
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-[#008069]/10 border border-[#008069]/35 p-3.5 space-y-2">
            <div className="w-11 h-11 rounded-full bg-[#008069] text-white flex items-center justify-center mx-auto text-base font-extrabold tabular-nums animate-pulse">
              {secDisplay}
            </div>
            <p className="text-xs font-bold text-[#005C4B]">
              {mc.enterArenaCountdown.replace('{sec}', String(secDisplay))}
            </p>
            <p className="text-[11px] text-[#54656F]">
              {mc.commanderEnteringSub.replace('{name}', selectedCmd.name)}
            </p>
          </div>

          <button
            type="button"
            onClick={handleCancelEntering}
            className="w-full py-2 px-4 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] text-xs font-bold text-[#54656F] transition-colors cursor-pointer"
          >
            {mc.commanderCancelEnterBtn}
          </button>
        </div>
      </div>
    );
  }

  if (screenMode === 'mode_select') {
    return (
      <div
        ref={bindNoSelectRef}
        onCopy={(e) => e.preventDefault()}
        onContextMenu={(e) => e.preventDefault()}
        className="ssm-mc-no-select relative flex-1 min-h-0 p-3 sm:p-5 bg-[#F8FAFB] overflow-y-auto ssm-scroll"
      >
        <div className="w-full max-w-2xl mx-auto space-y-3 sm:space-y-4">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => void handleExitFromMiniChessToLobby()}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#54656F] hover:text-[#111B21] transition-colors cursor-pointer min-h-[32px]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{mc.lobby}</span>
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                unlockMiniChessAudio();
                onToggleSound();
              }}
              aria-label={isSoundEnabled ? mc.muteAria : mc.unmuteAria}
              className="w-8 h-8 rounded-full border border-[#E6ECE9] bg-white flex items-center justify-center text-[#54656F] hover:bg-[#F0F2F5] hover:text-[#111B21] transition-colors cursor-pointer"
            >
              {isSoundEnabled ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => void handleExitFromMiniChessToLobby()}
              aria-label={mc.lobby}
              title={mc.lobby}
              className="w-8 h-8 rounded-full border border-[#E6ECE9] bg-white flex items-center justify-center text-[#54656F] hover:bg-red-50 hover:border-red-200 hover:text-red-600 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-[#E6ECE9] p-4 text-center space-y-2 shadow-2xs">
          <div className="w-12 h-12 rounded-2xl bg-[#008069]/12 text-[#008069] flex items-center justify-center mx-auto">
            <MiniChessLogoIcon className="w-7 h-7" />
          </div>
          <h3 className="font-display text-base font-extrabold text-[#111B21]">
            {mc.modeTitle}
          </h3>
          <p className="text-xs text-[#54656F]">{mc.modeSubtitle}</p>
        </div>

        {waitingError && (
          <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{waitingError}</span>
          </div>
        )}

        {enterCountdownSec !== null && (
          <div className="rounded-2xl bg-[#008069]/10 border border-[#008069]/40 p-4 text-center space-y-3 animate-fade-in">
            <div className="w-10 h-10 rounded-full bg-[#008069] text-white flex items-center justify-center mx-auto text-sm font-extrabold tabular-nums animate-pulse">
              {enterCountdownSec}
            </div>
            <p className="text-xs font-bold text-[#005C4B]">
              {mc.enterArenaCountdown.replace('{sec}', String(enterCountdownSec))}
            </p>
          </div>
        )}

        {noPlayerNotice && (
          <div className="rounded-2xl bg-amber-50 border border-amber-300 p-4 text-center space-y-2.5">
            <p className="text-xs font-extrabold text-amber-900">
              {mc.noPlayersNotice}
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                onClick={() => {
                  setNoPlayerNotice(false);
                  void handleOpenVsFriend();
                }}
                className="flex-1 py-2 px-3 rounded-xl bg-[#008069] hover:bg-[#006B57] text-white text-xs font-bold transition-colors cursor-pointer"
              >
                {mc.waitingReinviteBtn}
              </button>
              <button
                type="button"
                onClick={() => {
                  setNoPlayerNotice(false);
                  setWaitingRoomId(null);
                  setRoom(null);
                  onClearRoom();
                }}
                className="flex-1 py-2 px-3 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] text-[#111B21] text-xs font-bold transition-colors cursor-pointer"
              >
                {mc.waitingBackModeBtn}
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="group rounded-2xl border border-[#D8E3DF] bg-white hover:bg-[#F4FBF7] hover:border-[#008069] p-4 text-left flex flex-col gap-2.5 transition-all shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <div className="w-10 h-10 rounded-xl bg-[#008069]/12 text-[#008069] flex items-center justify-center">
                <Bot className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E7F8F2] text-[#005C4B]">
                {mc.modeVsBotBadge}
              </span>
            </div>
            <div>
              <p className="font-display text-sm font-extrabold text-[#111B21]">
                {mc.modeVsBotTitle}
              </p>
              <p className="text-[11px] text-[#54656F] mt-0.5 leading-snug">
                {mc.modeVsBotDesc}
              </p>
            </div>
            <button
              type="button"
              onClick={handleOpenVsBot}
              className="mt-2 w-full py-2 px-3 rounded-xl bg-[#008069] hover:bg-[#006B57] text-white text-xs font-bold transition-colors cursor-pointer text-center shadow-2xs"
            >
              {mc.enterGameBtn}
            </button>
          </div>

          <div className="group rounded-2xl border border-[#D8E3DF] bg-white hover:bg-sky-50/70 hover:border-sky-500 p-4 text-left flex flex-col gap-2.5 transition-all shadow-2xs">
            <div className="flex items-center justify-between gap-2">
              <div className="w-10 h-10 rounded-xl bg-sky-500/12 text-sky-700 flex items-center justify-center">
                <Users className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 tabular-nums">
                {mc.waitingOnlineCount.replace('{count}', String(onlineFriends.length))}
              </span>
            </div>
            <div>
              <p className="font-display text-sm font-extrabold text-[#111B21]">
                {mc.modeVsFriendTitle}
              </p>
              <p className="text-[11px] text-[#54656F] mt-0.5 leading-snug">
                {mc.modeVsFriendDesc}
              </p>
            </div>
            <button
              type="button"
              disabled={creatingRoom}
              onClick={handleOpenVsFriend}
              className="mt-2 w-full py-2 px-3 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white text-xs font-bold transition-colors cursor-pointer text-center shadow-2xs"
            >
              {creatingRoom ? mc.waitingInvitedPending : mc.enterGameBtn}
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void handleExitFromMiniChessToLobby()}
          className="w-full py-2.5 px-4 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] text-xs font-semibold text-[#54656F] transition-colors cursor-pointer"
        >
          {mc.modeBackLobby}
        </button>
        </div>
      </div>
    );
  }

  // Waiting Room UI (vs Friend)
  const joinedPlayers = room?.players ?? [];
  const joinedCount = joinedPlayers.length;

  return (
    <div
      ref={bindNoSelectRef}
      onCopy={(e) => e.preventDefault()}
      onContextMenu={(e) => e.preventDefault()}
      className="ssm-mc-no-select flex-1 min-h-0 p-3 sm:p-5 overflow-y-auto ssm-scroll bg-[#F8FAFB]"
    >
      <div className="w-full max-w-2xl mx-auto space-y-3">
      <div className="flex items-center justify-between gap-2 bg-white border border-[#E6ECE9] rounded-xl px-3 py-2">
        <button
          type="button"
          onClick={() => void handleCancelWaitingToModeSelect()}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#54656F] hover:text-[#111B21] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{mc.waitingCancelBtn}</span>
        </button>

        <div className="flex items-center gap-1.5">
          {!failureReason && !transitionMessage && (
            <div
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-extrabold tabular-nums ${
                secondsLeft <= 5
                  ? 'bg-red-100 text-red-700 animate-pulse'
                  : 'bg-[#E7F8F2] text-[#005C4B]'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>{mc.waitingCountdown.replace('{sec}', String(secondsLeft))}</span>
            </div>
          )}
          <button
            type="button"
            onClick={() => void handleCancelWaitingToModeSelect()}
            aria-label={mc.waitingCancelBtn}
            title={mc.waitingCancelBtn}
            className="w-7 h-7 rounded-full border border-[#E6ECE9] bg-[#F8FAFB] flex items-center justify-center text-[#54656F] hover:bg-red-50 hover:border-red-200 hover:text-red-600 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="rounded-2xl bg-white border border-[#E6ECE9] p-3.5 space-y-2">
        <div>
          <h3 className="font-display text-sm font-extrabold text-[#111B21]">
            {mc.waitingTitle}
          </h3>
          <p className="text-[11px] text-[#54656F]">
            {mc.waitingSubtitle.replace('{count}', String(joinedCount))}
          </p>
        </div>
        <div className="grid grid-cols-4 gap-1.5 pt-0.5">
          {COMMANDERS.map((cmd) => {
            const active = cmd.id === selectedCommanderId;
            return (
              <button
                key={cmd.id}
                type="button"
                onClick={() => {
                  unlockMiniChessAudio();
                  setSelectedCommanderId(cmd.id);
                }}
                className={`rounded-xl border px-1.5 py-1 flex items-center gap-1.5 min-w-0 text-left transition-all cursor-pointer ${
                  active
                    ? `${cmd.bgTintClass} ${cmd.borderTintClass} ring-1`
                    : 'bg-[#F8FAFB] border-[#E6ECE9] hover:border-[#008069]/40'
                }`}
                style={
                  active
                    ? ({ '--tw-ring-color': cmd.accentHex } as React.CSSProperties)
                    : undefined
                }
                title={language === 'en' ? cmd.shortDescEn : cmd.shortDesc}
              >
                <CommanderVectorIcon commanderId={cmd.id} size={20} />
                <div className="min-w-0">
                  <p className="text-[10.5px] font-extrabold text-[#111B21] truncate leading-tight">
                    {cmd.name}
                  </p>
                  <p className={`text-[9px] font-semibold truncate leading-tight ${cmd.textAccentClass}`}>
                    {language === 'en' ? cmd.roleTagEn : cmd.roleTag}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {waitingError && (
        <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{waitingError}</span>
        </div>
      )}

      {transitionMessage && (
        <div className="rounded-xl bg-[#E7F8F2] border border-[#008069]/40 p-3 text-xs font-bold text-[#005C4B] flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0 text-[#008069]" />
          <span>{transitionMessage}</span>
        </div>
      )}

      {failureReason ? (
        <div className="rounded-2xl bg-red-50 border border-red-200 p-4 space-y-3">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-xs font-bold text-red-900">
                {failureReason === 'declined'
                  ? mc.waitingAllDeclinedNotice
                  : mc.waitingTimeoutNotice}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <button
              type="button"
              disabled={creatingRoom}
              onClick={() => void handleReinvite()}
              className="flex-1 py-2.5 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] disabled:opacity-60 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{mc.waitingReinviteBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleCancelWaitingToModeSelect()}
              className="flex-1 py-2.5 px-4 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] text-[#111B21] text-xs font-bold transition-colors cursor-pointer"
            >
              {mc.waitingBackModeBtn}
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* 4-Slot Live Waiting Room Roster */}
          <section className="rounded-2xl bg-white border border-[#E6ECE9] p-3 space-y-2">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#008069]">
              {mc.waitingPlayersTitle.replace('{count}', String(joinedCount))}
            </h4>
            <div className="grid grid-cols-2 gap-2">
              {Array.from({ length: MINI_CHESS_MAX_PLAYERS }).map((_, idx) => {
                const player = joinedPlayers[idx] ?? null;
                const isSlotHost = player && room && player.uid === room.hostUid;
                return (
                  <div
                    key={player ? player.uid : `empty_${idx}`}
                    className={`rounded-xl border p-2.5 flex items-center gap-2 min-w-0 ${
                      player
                        ? 'bg-[#F4FBF7] border-[#008069]/35'
                        : 'bg-[#F8FAFB] border-dashed border-[#CBD5E1]'
                    }`}
                  >
                    {player ? (
                      <>
                        <ParticipantVectorAvatar
                          heroId={player.avatarHero}
                          accentHex={player.accentHex}
                          isPlayer={player.uid === currentUser.uid}
                          eliminated={false}
                          size={28}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-[#111B21] truncate">
                            {player.uid === currentUser.uid
                              ? `${player.name} (${mc.you})`
                              : player.name}
                          </p>
                          <p className="text-[10px] font-semibold text-[#008069]">
                            {isSlotHost ? mc.waitingSlotHost : mc.waitingSlotJoined}
                          </p>
                        </div>
                      </>
                    ) : (
                      <div className="flex items-center gap-2 text-[#8696A0] min-w-0">
                        <div className="w-7 h-7 rounded-full border border-dashed border-[#CBD5E1] flex items-center justify-center shrink-0">
                          <Clock className="w-3.5 h-3.5" />
                        </div>
                        <span className="text-[11px] truncate">{mc.waitingSlotEmpty}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Host Online Friends Invite List */}
          {isHost ? (
            <section className="rounded-2xl bg-white border border-[#E6ECE9] p-3 space-y-2">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#54656F]">
                {mc.waitingOnlineFriends.replace('{count}', String(onlineFriends.length))}
              </h4>

              {friendsWithPresence.length === 0 ? (
                <p className="text-xs text-[#54656F] py-2 text-center">
                  {mc.waitingNoFriends}
                </p>
              ) : onlineFriends.length === 0 ? (
                <p className="text-xs text-[#54656F] py-2 text-center">
                  {mc.waitingNoOnlineFriends}
                </p>
              ) : (
                <div className="space-y-1.5 max-h-52 overflow-y-auto ssm-scroll pr-0.5">
                  {onlineFriends.map(({ friend }) => {
                    const alreadyInRoom = room?.playerUids.includes(friend.uid) ?? false;
                    const friendInvites = invitesForCurrentRoom.filter(
                      (i) => i.toUid === friend.uid
                    );
                    const latestInvite = friendInvites[friendInvites.length - 1] ?? null;
                    const isPending = latestInvite?.status === 'pending';
                    const isDeclined = latestInvite?.status === 'declined';
                    const roomFull = joinedCount >= MINI_CHESS_MAX_PLAYERS;
                    const busy = invitingUid === friend.uid;

                    return (
                      <div
                        key={friend.uid}
                        className="rounded-xl border border-[#E6ECE9] bg-[#F8FAFB] px-2.5 py-2 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <Avatar
                            name={friend.displayName}
                            color={friend.avatarColor || '#008069'}
                            photoURL={friend.photoURL}
                            size="sm"
                            isOnline
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#111B21] truncate">
                              {friend.displayName}
                            </p>
                            <p className="text-[10px] text-[#008069] font-medium">
                              {mc.waitingOnlineBadge}
                            </p>
                          </div>
                        </div>

                        {alreadyInRoom ? (
                          <span className="px-2.5 py-1 rounded-lg bg-[#E7F8F2] text-[#005C4B] text-[11px] font-bold shrink-0">
                            {mc.waitingJoinedBadge}
                          </span>
                        ) : isPending ? (
                          <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 text-[11px] font-bold shrink-0">
                            {mc.waitingInvitedPending}
                          </span>
                        ) : (
                          <div className="flex items-center gap-1.5 shrink-0">
                            {isDeclined && (
                              <span className="text-[10px] font-semibold text-red-600">
                                {mc.waitingDeclinedBadge}
                              </span>
                            )}
                            <button
                              type="button"
                              disabled={busy || roomFull || Boolean(transitionMessage)}
                              onClick={() => void handleInviteFriend(friend)}
                              className="px-3 py-1.5 rounded-lg bg-[#008069] hover:bg-[#006B57] disabled:bg-[#D1D7DB] disabled:text-[#54656F] text-white text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                            >
                              <UserPlus className="w-3 h-3" />
                              <span>{mc.waitingInviteBtn}</span>
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          ) : (
            <div className="rounded-xl bg-[#E7F8F2] border border-[#008069]/30 p-3 text-xs text-[#005C4B] font-medium text-center">
              {mc.waitingGuestHint}
            </div>
          )}
        </>
      )}
      </div>
    </div>
  );
};
