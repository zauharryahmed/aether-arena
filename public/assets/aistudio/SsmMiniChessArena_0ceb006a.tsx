import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Crosshair, Gift, Grid3x3, Lock, Music, RefreshCw, Shield, Sparkles, Volume2, VolumeX, X } from 'lucide-react';
import { useTranslation } from '../../i18n/LanguageContext';
import {
  CoinVectorIcon,
  CommanderVectorIcon,
  EliminatedVectorIcon,
  FactionVectorIcon,
  MiniChessHeroVector,
  ParticipantVectorAvatar,
  RoleVectorIcon,
  SpecialUnitVector,
  SwordVectorIcon,
  TrophyVectorIcon,
} from './assets';
import {
  BATTLE_TICK_MS,
  BENCH_CAPACITY,
  BOARD_SIZE,
  BOT_PARTICIPANT_TEMPLATES,
  BOSS_SPECIAL_OFFERS,
  COMMANDER_BY_ID,
  CREEP_BUFF_CHOICES,
  DEPLOY_UPGRADE_COSTS,
  FACTIONS,
  GO_GO_CARD_ROUNDS,
  HERO_BY_ID,
  HERO_ROSTER,
  INITIAL_DEPLOY_CAP,
  INITIAL_GOLD,
  LOVELY_MAX_GOLD_ROUND,
  MAX_ACTIVE_POPUPS,
  MAX_BATTLE_TICKS,
  MAX_DEPLOY_CAP,
  MINI_CHESS_UI,
  REROLL_COST,
  ROLES,
  ROUND_BASE_GOLD_BOSS_WIN,
  ROUND_BASE_GOLD_LOSS,
  ROUND_BASE_GOLD_WIN,
  TACTICIAN_MAX_HP,
} from './constants';
import {
  calculateGoldInterest,
  computeSynergies,
  createBattleUnitsFromTeam,
  createRandomSummonedTower,
  createUnitUid,
  findFreeBenchIndex,
  generateBotArmy,
  generateCreepWave,
  getActiveCountsForUnits,
  getArenaRoundTheme,
  getCommanderEffects,
  getCreepRoundKind,
  getHeroFactions,
  getHeroRoles,
  getShopCostOdds,
  getTowerPositions,
  getUnitSellValue,
  grantTwoStarHeroReward,
  heroHasFaction,
  heroHasRole,
  normalizeBenchSlots,
  playMiniChessSfx,
  previewUnitCombatStats,
  resolveAutoMerges,
  resolveBotMirrorPairing,
  rollGoGoCardOptions,
  rollOneCostHeroRewardChoices,
  rollShopSlots,
  startMiniChessBgm,
  stepBattleTick,
  stopMiniChessBgm,
  trimExcessBoardUnitsForBattle,
  tryBuyHeroFromShop,
  unlockMiniChessAudio,
  type TeamPermanentBuffs,
} from './engine';
import {
  unlockMiniChessOrientation,
  useMiniChessLandscapeLock,
} from './orientation';
import type {
  BattleUnit,
  CombatVisualEffect,
  CommanderId,
  CreepBuffDef,
  FactionId,
  FloatingCombatPopup,
  GamePhase,
  GoGoCardDef,
  HeroDef,
  HeroId,
  OwnedUnit,
  ParticipantState,
  RoleId,
  RoundBannerSummary,
  ShopSlot,
  SpecialOfferDef,
  StarLevel,
  SummonedTower,
  TargetPriorityMode,
  TeamCreepBuffs,
  MiniChessRoom,
  MiniChessRoomBotState,
  MiniChessRoomParticipantState,
} from './types';
import { syncMiniChessParticipantState } from '../../services/ssmService';

interface SsmMiniChessArenaProps {
  playerName: string;
  currentUserUid?: string;
  room?: MiniChessRoom | null;
  commanderId?: CommanderId;
  isSoundEnabled?: boolean;
  onToggleSound?: () => void;
  onExitToLobby: () => void;
  onPlayAgainRoom?: () => void;
  onAwardCoins?: (coins: number) => void;
  onGameplayActive?: () => void;
}

function createInitialParticipants(
  playerName: string,
  room?: MiniChessRoom | null,
  currentUserUid?: string,
  fallbackYou = 'Kamu'
): ParticipantState[] {
  if (room) {
    const me =
      room.players.find((p) => p.uid === currentUserUid) ?? room.players[0];
    const otherHumans = room.players.filter((p) => p.uid !== me?.uid);

    const list: ParticipantState[] = [];
    if (me) {
      const meState = room.participantStates?.[me.uid];
      list.push({
        id: me.uid,
        name: me.name || playerName || fallbackYou,
        isPlayer: true,
        isHuman: true,
        photoURL: me.photoURL ?? null,
        hp: meState?.hp ?? TACTICIAN_MAX_HP,
        maxHp: TACTICIAN_MAX_HP,
        eliminated: meState?.eliminated ?? false,
        eliminatedRound: meState?.eliminatedRound ?? null,
        avatarHero: me.avatarHero,
        accentHex: me.accentHex,
        wins: meState?.wins ?? 0,
        losses: meState?.losses ?? 0,
      });
    }

    for (const human of otherHumans) {
      const hState = room.participantStates?.[human.uid];
      list.push({
        id: human.uid,
        name: human.name,
        isPlayer: false,
        isHuman: true,
        photoURL: human.photoURL ?? null,
        hp: hState?.hp ?? TACTICIAN_MAX_HP,
        maxHp: TACTICIAN_MAX_HP,
        eliminated: hState?.eliminated ?? false,
        eliminatedRound: hState?.eliminatedRound ?? null,
        avatarHero: human.avatarHero,
        accentHex: human.accentHex,
        wins: hState?.wins ?? 0,
        losses: hState?.losses ?? 0,
      });
    }

    for (const bot of room.bots) {
      const bState = room.botStates?.[bot.id];
      list.push({
        id: bot.id,
        name: bot.name,
        isPlayer: false,
        isHuman: false,
        hp: bState?.hp ?? TACTICIAN_MAX_HP,
        maxHp: TACTICIAN_MAX_HP,
        eliminated: bState?.eliminated ?? false,
        eliminatedRound: bState?.eliminatedRound ?? null,
        avatarHero: bot.avatarHero,
        accentHex: bot.accentHex,
        wins: bState?.wins ?? 0,
        losses: bState?.losses ?? 0,
        botTower: createRandomSummonedTower(),
      });
    }

    if (list.length > 0) {
      return list;
    }
  }

  return [
    {
      id: 'player',
      name: playerName || fallbackYou,
      isPlayer: true,
      isHuman: true,
      hp: TACTICIAN_MAX_HP,
      maxHp: TACTICIAN_MAX_HP,
      eliminated: false,
      eliminatedRound: null,
      avatarHero: 'salamander',
      accentHex: '#008069',
      wins: 0,
      losses: 0,
    },
    ...BOT_PARTICIPANT_TEMPLATES.map((bot) => ({
      id: bot.id,
      name: bot.name,
      isPlayer: false,
      isHuman: false,
      hp: TACTICIAN_MAX_HP,
      maxHp: TACTICIAN_MAX_HP,
      eliminated: false,
      eliminatedRound: null,
      avatarHero: bot.avatarHero,
      accentHex: bot.accentHex,
      wins: 0,
      losses: 0,
      botTower: createRandomSummonedTower(),
    })),
  ];
}

function createStarterOwnedUnits(): OwnedUnit[] {
  const oneCostPool = HERO_ROSTER.filter((h) => h.cost === 1);
  const pool = oneCostPool.length > 0 ? oneCostPool : HERO_ROSTER;
  const starterHero = pool[Math.floor(Math.random() * pool.length)];
  return [
    {
      uid: createUnitUid('start'),
      heroId: starterHero.id,
      star: 1,
      location: 'board',
      row: 4,
      col: 2,
      benchIndex: -1,
    },
  ];
}

function renderStarsText(star: StarLevel): string {
  return star === 3 ? '★★★' : star === 2 ? '★★' : '★';
}

export const SsmMiniChessArena: React.FC<SsmMiniChessArenaProps> = ({
  playerName,
  currentUserUid,
  room = null,
  commanderId = 'brave',
  isSoundEnabled: externalSoundEnabled,
  onToggleSound,
  onExitToLobby,
  onPlayAgainRoom,
  onAwardCoins,
  onGameplayActive,
}) => {
  const { language } = useTranslation();
  const mc = MINI_CHESS_UI[language];
  const languageRef = useRef(language);
  languageRef.current = language;
  const activeCommander = COMMANDER_BY_ID[commanderId];
  const commanderEffects = useMemo(
    () => getCommanderEffects(commanderId),
    [commanderId]
  );
  const commanderIdRef = useRef<CommanderId>(commanderId);
  commanderIdRef.current = commanderId;

  // Prep-only Target Priority preference (persisted for the browser session)
  const [targetPriority, setTargetPriority] = useState<TargetPriorityMode>(() => {
    if (typeof window === 'undefined') return 'nearest';
    try {
      const saved = window.sessionStorage.getItem('ssm_mini_chess_target_priority');
      return saved === 'lowest_hp' ? 'lowest_hp' : 'nearest';
    } catch {
      return 'nearest';
    }
  });
  const targetPriorityRef = useRef<TargetPriorityMode>(targetPriority);
  targetPriorityRef.current = targetPriority;

  // Lock landscape orientation safely on APK / mobile WebView while inside Mini Chess arena
  useMiniChessLandscapeLock(true);

  // Separate SFX & BGM toggles so players can mute/unmute music and SFX independently
  const [soundEnabled, setSoundEnabled] = useState<boolean>(
    externalSoundEnabled ?? true
  );
  const [bgmEnabled, setBgmEnabled] = useState<boolean>(
    externalSoundEnabled ?? true
  );
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  // Core Match State
  const [round, setRound] = useState<number>(1);
  const isLovelyExpired = commanderId === 'lovely' && round > LOVELY_MAX_GOLD_ROUND;
  const [phase, setPhase] = useState<GamePhase>('PREP');
  const [gold, setGold] = useState<number>(
    () => INITIAL_GOLD + getCommanderEffects(commanderId).startingGold
  );
  const goldRef = useRef<number>(gold);
  goldRef.current = gold;
  const [deployCap, setDeployCap] = useState<number>(INITIAL_DEPLOY_CAP);
  const [extraSlotCardAppeared, setExtraSlotCardAppeared] = useState<boolean>(false);
  const [extraSlotCardUsed, setExtraSlotCardUsed] = useState<boolean>(false);
  const [freeRerolls, setFreeRerolls] = useState<number>(0);
  const [buffs, setBuffs] = useState<TeamPermanentBuffs>({
    hpPct: 0,
    atkPct: 0,
    flatShield: 0,
  });
  const [teamCreepBuffs, setTeamCreepBuffs] = useState<TeamCreepBuffs>({
    atkPct: 0,
    hpPct: 0,
    atkSpeedPct: 0,
  });
  const [summonedTowers, setSummonedTowers] = useState<SummonedTower[]>([]);
  const summonedTowersRef = useRef<SummonedTower[]>(summonedTowers);
  summonedTowersRef.current = summonedTowers;
  const [pendingRewards, setPendingRewards] = useState<
    Array<{
      id: string;
      sourceRound: number;
      mode: 'normal_buff' | 'mid_gold_hp' | 'tower_gain' | 'tower_bonus_buff' | 'boss_special_offer';
      heroChoices?: HeroDef[];
      tower?: SummonedTower;
    }>
  >([]);
  const pendingRewardsRef = useRef(pendingRewards);
  pendingRewardsRef.current = pendingRewards;
  const [isRewardModalOpen, setIsRewardModalOpen] = useState(false);
  const activePendingReward = pendingRewards[0] ?? null;

  const [participants, setParticipants] = useState<ParticipantState[]>(() =>
    createInitialParticipants(playerName, room, currentUserUid, mc.you)
  );
  const [ownedUnits, setOwnedUnits] = useState<OwnedUnit[]>(() =>
    createStarterOwnedUnits()
  );
  const [shopSlots, setShopSlots] = useState<ShopSlot[]>(() => rollShopSlots(1));
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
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
  const [shopLocked, setShopLocked] = useState<boolean>(false);
  const shopLockedRef = useRef<boolean>(shopLocked);
  shopLockedRef.current = shopLocked;
  const [mergedHighlightUids, setMergedHighlightUids] = useState<string[]>([]);
  const [goGoChoices, setGoGoChoices] = useState<GoGoCardDef[]>([]);
  const [offeredGoGoRounds, setOfferedGoGoRounds] = useState<number[]>([]);
  const [inspectedSynergyId, setInspectedSynergyId] = useState<string | null>(null);
  const [noticeText, setNoticeText] = useState<string | null>(null);

  // Pointer Events Drag-and-Drop State (Hero & Archer Tower)
  const [dragState, setDragState] = useState<{
    kind: 'hero' | 'tower';
    unitUid: string;
    pointerId: number;
    startX: number;
    startY: number;
    currentX: number;
    currentY: number;
    active: boolean;
    hoverTarget:
      | { kind: 'board'; row: number; col: number }
      | { kind: 'bench'; index: number }
      | null;
  } | null>(null);
  const dragStateRef = useRef(dragState);
  dragStateRef.current = dragState;
  const suppressClickRef = useRef<boolean>(false);

  // Preparation Countdown, Hero Matrix & Forfeit Confirmation Modal State
  const prepSecondsDefault = 25;
  const [prepSecondsLeft, setPrepSecondsLeft] = useState<number>(prepSecondsDefault);
  const [showForfeitConfirm, setShowForfeitConfirm] = useState<boolean>(false);
  const [showHeroMatrix, setShowHeroMatrix] = useState<boolean>(false);
  const [heroTableSelectedId, setHeroTableSelectedId] = useState<HeroId>('phoenix');

  // Live Battle State
  const [battleUnits, setBattleUnits] = useState<BattleUnit[]>([]);
  const [popups, setPopups] = useState<FloatingCombatPopup[]>([]);
  const [combatEffects, setCombatEffects] = useState<CombatVisualEffect[]>([]);
  const [roundSummary, setRoundSummary] = useState<RoundBannerSummary | null>(null);
  const [activeOpponentBotId, setActiveOpponentBotId] = useState<string>(
    () =>
      room?.players.find((p) => p.uid !== currentUserUid)?.uid ??
      room?.bots[0]?.id ??
      BOT_PARTICIPANT_TEMPLATES[0].id
  );

  // Timer Refs (strictly cleared on unmount / exit / round end / reset)
  const battleIntervalRef = useRef<number | null>(null);
  const roundAdvanceTimeoutRef = useRef<number | null>(null);
  const popupTimerRef = useRef<number | null>(null);
  const fxTimerRef = useRef<number | null>(null);
  const mergeTimerRef = useRef<number | null>(null);
  const noticeTimerRef = useRef<number | null>(null);
  const prepCountdownIntervalRef = useRef<number | null>(null);

  // Latest-state refs for safe interval callbacks & single coin award
  const battleUnitsRef = useRef<BattleUnit[]>([]);
  const tickCountRef = useRef<number>(0);
  const roundRef = useRef<number>(round);
  roundRef.current = round;
  const extraSlotCardAppearedRef = useRef<boolean>(extraSlotCardAppeared);
  extraSlotCardAppearedRef.current = extraSlotCardAppeared;
  const participantsRef = useRef<ParticipantState[]>(participants);
  participantsRef.current = participants;
  const activeOpponentRef = useRef<ParticipantState | null>(null);
  const awardedFinalRef = useRef<boolean>(false);
  const reportedGameplayRef = useRef<boolean>(false);
  const onAwardCoinsRef = useRef(onAwardCoins);
  onAwardCoinsRef.current = onAwardCoins;
  const onGameplayActiveRef = useRef(onGameplayActive);
  onGameplayActiveRef.current = onGameplayActive;

  const markGameplayActiveOnce = useCallback(() => {
    if (reportedGameplayRef.current) return;
    reportedGameplayRef.current = true;
    onGameplayActiveRef.current?.();
  }, []);

  const clearBattleTimer = useCallback(() => {
    if (battleIntervalRef.current !== null) {
      window.clearInterval(battleIntervalRef.current);
      battleIntervalRef.current = null;
    }
  }, []);

  const clearPrepCountdownTimer = useCallback(() => {
    if (prepCountdownIntervalRef.current !== null) {
      window.clearInterval(prepCountdownIntervalRef.current);
      prepCountdownIntervalRef.current = null;
    }
  }, []);

  const clearAllTimers = useCallback(() => {
    clearBattleTimer();
    clearPrepCountdownTimer();
    if (roundAdvanceTimeoutRef.current !== null) {
      window.clearTimeout(roundAdvanceTimeoutRef.current);
      roundAdvanceTimeoutRef.current = null;
    }
    if (popupTimerRef.current !== null) {
      window.clearTimeout(popupTimerRef.current);
      popupTimerRef.current = null;
    }
    if (fxTimerRef.current !== null) {
      window.clearTimeout(fxTimerRef.current);
      fxTimerRef.current = null;
    }
    if (mergeTimerRef.current !== null) {
      window.clearTimeout(mergeTimerRef.current);
      mergeTimerRef.current = null;
    }
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
      noticeTimerRef.current = null;
    }
  }, [clearBattleTimer, clearPrepCountdownTimer]);

  const roomRef = useRef<MiniChessRoom | null>(room);
  roomRef.current = room;
  const currentUserUidRef = useRef<string | undefined>(currentUserUid);
  currentUserUidRef.current = currentUserUid;
  const ownedUnitsRef = useRef<OwnedUnit[]>(ownedUnits);
  ownedUnitsRef.current = ownedUnits;
  const buffsRef = useRef<TeamPermanentBuffs>(buffs);
  buffsRef.current = buffs;

  // Sync live human & bot standings from Firestore room updates without overwriting local HP
  useEffect(() => {
    if (!room) return;
    setParticipants((prev) =>
      prev.map((p) => {
        if (p.isPlayer) return p;
        if (p.isHuman) {
          const remote = room.participantStates?.[p.id];
          if (!remote) return p;
          return {
            ...p,
            hp: remote.hp,
            wins: remote.wins,
            losses: remote.losses,
            eliminated: remote.eliminated,
            eliminatedRound: remote.eliminatedRound,
          };
        }
        const remoteBot = room.botStates?.[p.id];
        if (!remoteBot || room.hostUid === currentUserUid) return p;
        return {
          ...p,
          hp: remoteBot.hp,
          wins: remoteBot.wins,
          losses: remoteBot.losses,
          eliminated: remoteBot.eliminated,
          eliminatedRound: remoteBot.eliminatedRound,
        };
      })
    );
  }, [room, currentUserUid]);

  useEffect(() => {
    const syncBgmPlayback = () => {
      if (phase === 'GAME_OVER' || !bgmEnabled || document.visibilityState === 'hidden') {
        stopMiniChessBgm();
        return;
      }
      startMiniChessBgm(true, phase === 'BATTLE');
    };

    syncBgmPlayback();

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        unlockMiniChessAudio();
      }
      syncBgmPlayback();
    };

    const handleWindowGestureUnlock = () => {
      if (bgmEnabled && phase !== 'GAME_OVER') {
        unlockMiniChessAudio();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pointerdown', handleWindowGestureUnlock, { passive: true });
    window.addEventListener('keydown', handleWindowGestureUnlock, { passive: true });
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pointerdown', handleWindowGestureUnlock);
      window.removeEventListener('keydown', handleWindowGestureUnlock);
    };
  }, [bgmEnabled, phase]);

  useEffect(() => {
    return () => {
      clearAllTimers();
      stopMiniChessBgm();
    };
  }, [clearAllTimers]);

  const showNotice = useCallback((msg: string) => {
    setNoticeText(msg);
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setNoticeText(null);
      noticeTimerRef.current = null;
    }, 2200);
  }, []);

  const triggerMergeHighlight = useCallback((uids: string[]) => {
    if (uids.length === 0) return;
    setMergedHighlightUids(uids);
    if (mergeTimerRef.current !== null) {
      window.clearTimeout(mergeTimerRef.current);
    }
    mergeTimerRef.current = window.setTimeout(() => {
      setMergedHighlightUids([]);
      mergeTimerRef.current = null;
    }, 650);
  }, []);

  const handleToggleSfx = () => {
    unlockMiniChessAudio();
    setSoundEnabled((prev) => !prev);
  };

  const handleToggleBgm = () => {
    unlockMiniChessAudio();
    setBgmEnabled((prev) => !prev);
  };

  // Derived collections
  const boardUnits = useMemo(
    () => ownedUnits.filter((u) => u.location === 'board'),
    [ownedUnits]
  );
  const benchUnits = useMemo(
    () =>
      ownedUnits
        .filter((u) => u.location === 'bench')
        .sort((a, b) => a.benchIndex - b.benchIndex),
    [ownedUnits]
  );

  const creepKind = useMemo(() => getCreepRoundKind(round), [round]);
  const arenaTheme = useMemo(
    () => getArenaRoundTheme(round, creepKind),
    [round, creepKind]
  );
  const arenaThemeName = language === 'en' ? arenaTheme.nameEn : arenaTheme.name;
  const previewCreepUnits = useMemo(
    () => (creepKind ? generateCreepWave(creepKind, round, language) : []),
    [creepKind, round, language]
  );
  const placedTowers = useMemo(
    () => getTowerPositions(summonedTowers, boardUnits),
    [summonedTowers, boardUnits]
  );

  const synergies = useMemo(
    () => computeSynergies(boardUnits, language, summonedTowers),
    [boardUnits, language, summonedTowers]
  );
  const inspectedSynergy = useMemo(
    () => synergies.find((s) => s.id === inspectedSynergyId) ?? null,
    [synergies, inspectedSynergyId]
  );
  const inspectedSynergyHeroes = useMemo(() => {
    if (!inspectedSynergy) return [];
    if (inspectedSynergy.kind === 'faction') {
      const fId = inspectedSynergy.id.replace('f_', '') as FactionId;
      return HERO_ROSTER.filter((h) => heroHasFaction(h, fId)).slice(0, 6);
    }
    const rId = inspectedSynergy.id.replace('r_', '') as RoleId;
    return HERO_ROSTER.filter((h) => heroHasRole(h, rId)).slice(0, 6);
  }, [inspectedSynergy]);
  const boardActiveCounts = useMemo(
    () => getActiveCountsForUnits(boardUnits, summonedTowers),
    [boardUnits, summonedTowers]
  );

  const selectedUnit = useMemo(
    () => ownedUnits.find((u) => u.uid === selectedUid) ?? null,
    [ownedUnits, selectedUid]
  );

  const nextOpponentBot = useMemo(() => {
    const aliveOthers = participants.filter(
      (p) => !p.isPlayer && !p.eliminated && p.hp > 0
    );
    if (aliveOthers.length === 0) return null;
    const match = aliveOthers.find((b) => b.id === activeOpponentBotId);
    if (match) return match;
    return aliveOthers[round % aliveOthers.length];
  }, [participants, activeOpponentBotId, round]);

  activeOpponentRef.current = nextOpponentBot;

  const previewBotUnits = useMemo(() => {
    if (!nextOpponentBot) return [];
    if (nextOpponentBot.isHuman) {
      const friendArmy = room?.participantStates?.[nextOpponentBot.id]?.army ?? [];
      if (friendArmy.length > 0) {
        return friendArmy.map((u, i) => ({
          uid: `friend_${nextOpponentBot.id}_${i}`,
          heroId: u.heroId,
          star: u.star,
          row: Math.min(2, Math.max(0, 5 - u.row)),
          col: Math.min(5, Math.max(0, 5 - u.col)),
        }));
      }
    }
    const botIdx = BOT_PARTICIPANT_TEMPLATES.findIndex(
      (b) => b.id === nextOpponentBot.id
    );
    return generateBotArmy(round, Math.max(0, botIdx >= 0 ? botIdx : 0));
  }, [nextOpponentBot, room, round]);

  const activeBotTowers = useMemo<SummonedTower[]>(() => {
    if (creepKind || !nextOpponentBot || nextOpponentBot.isHuman) return [];
    if (round < 10 || !nextOpponentBot.botTower) return [];
    return [nextOpponentBot.botTower];
  }, [creepKind, nextOpponentBot, round]);

  const placedBotTowers = useMemo(
    () => getTowerPositions(activeBotTowers, previewBotUnits, 'bot'),
    [activeBotTowers, previewBotUnits]
  );

  const currentShopOdds = useMemo(() => getShopCostOdds(round), [round]);

  const goGoScheduleLabel = useMemo(
    () => GO_GO_CARD_ROUNDS.map((r) => `R${r}`).join(' & '),
    []
  );

  const copyCountByHero = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const u of ownedUnits) {
      const weight = u.star === 1 ? 1 : u.star === 2 ? 3 : 9;
      counts[u.heroId] = (counts[u.heroId] ?? 0) + weight;
    }
    return counts;
  }, [ownedUnits]);

  const rankedParticipants = useMemo(() => {
    return [...participants].sort((a, b) => {
      if (a.eliminated !== b.eliminated) return a.eliminated ? 1 : -1;
      if (a.eliminated && b.eliminated) {
        const roundDiff = (b.eliminatedRound ?? 0) - (a.eliminatedRound ?? 0);
        if (roundDiff !== 0) return roundDiff;
      }
      if (b.hp !== a.hp) return b.hp - a.hp;
      return b.wins - a.wins;
    });
  }, [participants]);

  const playerPlacement = useMemo(() => {
    const idx = rankedParticipants.findIndex((p) => p.isPlayer);
    return idx >= 0 ? idx + 1 : 4;
  }, [rankedParticipants]);

  const isLocked = phase !== 'PREP' && phase !== 'BATTLE';
  const canInteractBenchAndShop = phase === 'PREP' || phase === 'BATTLE';

  const activeOpponentName = useMemo(() => {
    if (creepKind === 'boss') return mc.creepBossName;
    if (creepKind === 'tower') return mc.creepTowerName;
    if (creepKind === 'mid_gold_hp') return mc.creepMidName;
    if (creepKind === 'normal') return mc.creepNormalName;
    return nextOpponentBot?.name ?? 'Bot';
  }, [
    creepKind,
    mc.creepBossName,
    mc.creepMidName,
    mc.creepNormalName,
    mc.creepTowerName,
    nextOpponentBot,
  ]);

  const playerDisplayName = useMemo(() => {
    const rawName = participants.find((p) => p.isPlayer)?.name || playerName;
    if (!rawName || rawName === 'Kamu' || rawName === 'You') {
      return playerName || mc.you;
    }
    return rawName;
  }, [participants, playerName, mc.you]);

  const activeMatchupText = useMemo(
    () =>
      mc.battleMatchupLabel
        .replace('{player}', playerDisplayName)
        .replace('{opponent}', activeOpponentName),
    [mc.battleMatchupLabel, playerDisplayName, activeOpponentName]
  );

  // ==========================================
  // Prep Actions (Buy, Reroll, Upgrade, Move/Swap, Sell)
  // ==========================================

  const applyGoldDelta = useCallback((delta: number) => {
    const next = Math.max(0, goldRef.current + delta);
    goldRef.current = next;
    setGold(next);
  }, []);

  const setShopLockImmediate = useCallback((nextValue: boolean) => {
    shopLockedRef.current = nextValue;
    setShopLocked(nextValue);
  }, []);

  const handleToggleShopLock = useCallback(() => {
    setShopLockImmediate(!shopLockedRef.current);
  }, [setShopLockImmediate]);

  const handleRerollShop = () => {
    if (isLocked || shopLocked || shopLockedRef.current) return;
    unlockMiniChessAudio();

    if (freeRerolls > 0) {
      setFreeRerolls((prev) => prev - 1);
      setShopSlots(rollShopSlots(round));
      playMiniChessSfx('buy', soundEnabled);
      return;
    }

    if (gold < REROLL_COST) {
      showNotice(mc.noticeNeedGoldReroll.replace('{cost}', String(REROLL_COST)));
      return;
    }
    applyGoldDelta(-REROLL_COST);
    setShopSlots(rollShopSlots(round));
    playMiniChessSfx('buy', soundEnabled);
  };

  const effectiveMaxDeployCap = MAX_DEPLOY_CAP + (extraSlotCardUsed ? 1 : 0);

  const handleUpgradeCapacity = () => {
    if (isLocked) return;
    unlockMiniChessAudio();

    if (deployCap >= effectiveMaxDeployCap) {
      showNotice(
        mc.noticeCapMax.replace(
          '{max}',
          effectiveMaxDeployCap > MAX_DEPLOY_CAP
            ? `${MAX_DEPLOY_CAP}+1`
            : String(effectiveMaxDeployCap)
        )
      );
      return;
    }
    const cost = DEPLOY_UPGRADE_COSTS[deployCap] ?? 10;
    if (gold < cost) {
      showNotice(mc.noticeNeedGoldCap.replace('{cost}', String(cost)));
      return;
    }
    const nextCap = Math.min(effectiveMaxDeployCap, deployCap + 1);
    applyGoldDelta(-cost);
    setDeployCap(nextCap);
    playMiniChessSfx('place', soundEnabled);
    showNotice(
      mc.noticeCapUp.replace(
        '{cap}',
        nextCap > MAX_DEPLOY_CAP ? `${MAX_DEPLOY_CAP}+1` : String(nextCap)
      )
    );
  };
  const handleBuyFromShop = (slot: ShopSlot) => {
    if (!canInteractBenchAndShop || slot.sold) return;
    unlockMiniChessAudio();

    const isBattleBuy = phase === 'BATTLE';
    const result = tryBuyHeroFromShop({
      ownedUnits,
      heroId: slot.heroId,
      gold,
      deferMerge: isBattleBuy,
    });

    if (!result.ok) {
      if (result.reason === 'no_gold') {
        showNotice(
          mc.noticeNoGoldHero.replace('{hero}', HERO_BY_ID[slot.heroId].name)
        );
      } else {
        showNotice(mc.noticeBenchFull);
      }
      return;
    }

    ownedUnitsRef.current = result.units;
    setOwnedUnits(result.units);
    goldRef.current = result.gold;
    setGold(result.gold);
    setShopSlots((prev) =>
      prev.map((s) => (s.slotId === slot.slotId ? { ...s, sold: true } : s))
    );

    if (result.mergedStar) {
      playMiniChessSfx('merge', soundEnabled);
      triggerMergeHighlight(result.mergedUnitUids);
      showNotice(
        mc.noticeAutoMerge
          .replace('{hero}', HERO_BY_ID[slot.heroId].name)
          .replace('{stars}', renderStarsText(result.mergedStar))
      );
      if (result.mergedUnitUids[0]) {
        setSelectedUid(result.mergedUnitUids[0]);
      }
    } else {
      playMiniChessSfx('buy', soundEnabled);
      setSelectedUid(result.boughtUid);
      if (isBattleBuy) {
        const heroName = HERO_BY_ID[slot.heroId].name;
        showNotice(
          result.pendingMergeReady
            ? mc.noticeBoughtPendingMerge.replace('{hero}', heroName)
            : mc.noticeBoughtBench.replace('{hero}', heroName)
        );
      }
    }
  };

  const handleSellSelected = () => {
    const canSellSelected = Boolean(
      selectedUnit &&
        (phase === 'PREP' || (phase === 'BATTLE' && selectedUnit.location === 'bench'))
    );
    if (!canSellSelected || !selectedUnit) return;
    unlockMiniChessAudio();

    const sellVal = getUnitSellValue(selectedUnit);
    const heroName = HERO_BY_ID[selectedUnit.heroId].name;
    const nextOwned = ownedUnits.filter((u) => u.uid !== selectedUnit.uid);
    ownedUnitsRef.current = nextOwned;
    setOwnedUnits(nextOwned);
    applyGoldDelta(sellVal);
    setSelectedUid(null);
    playMiniChessSfx('sell', soundEnabled);
    showNotice(
      mc.noticeSold
        .replace('{hero}', heroName)
        .replace('{val}', String(sellVal))
    );
  };

  const deployCapRef = useRef<number>(deployCap);
  deployCapRef.current = deployCap;

  const moveOrSwapUnitToBench = useCallback(
    (unitUid: string, benchIdx: number) => {
      const currentPhase = phaseRef.current;
      if (currentPhase !== 'PREP' && currentPhase !== 'BATTLE') return;
      unlockMiniChessAudio();

      const currentOwned = ownedUnitsRef.current;
      const dragged = currentOwned.find((u) => u.uid === unitUid);
      if (!dragged) return;
      if (currentPhase === 'BATTLE' && dragged.location !== 'bench') return;

      const unitInSlot =
        currentOwned.find((u) => u.location === 'bench' && u.benchIndex === benchIdx) ?? null;

      if (unitInSlot && unitInSlot.uid === dragged.uid) {
        return;
      }

      if (!unitInSlot) {
        setOwnedUnits((prev) =>
          prev.map((u) =>
            u.uid === dragged.uid
              ? { ...u, location: 'bench', row: -1, col: -1, benchIndex: benchIdx }
              : u
          )
        );
      } else {
        setOwnedUnits((prev) =>
          prev.map((u) => {
            if (u.uid === dragged.uid) {
              return {
                ...u,
                location: 'bench',
                row: -1,
                col: -1,
                benchIndex: benchIdx,
              };
            }
            if (u.uid === unitInSlot.uid) {
              return {
                ...u,
                location: dragged.location,
                row: dragged.row,
                col: dragged.col,
                benchIndex: dragged.benchIndex,
              };
            }
            return u;
          })
        );
      }
      playMiniChessSfx('place', soundEnabledRef.current);
      setSelectedUid(dragged.uid);
    },
    []
  );

  const moveOrSwapUnitToBoard = useCallback(
    (unitUid: string, row: number, col: number) => {
      if (phase !== 'PREP') return;
      if (row < 3 || row >= BOARD_SIZE || col < 0 || col >= BOARD_SIZE) {
        showNotice(mc.noticePlayerZoneOnly);
        return;
      }

      unlockMiniChessAudio();
      const currentOwned = ownedUnitsRef.current;
      const dragged = currentOwned.find((u) => u.uid === unitUid);
      if (!dragged) return;

      const currentBoardUnits = currentOwned.filter((u) => u.location === 'board');
      const occupant =
        currentBoardUnits.find((u) => u.row === row && u.col === col) ?? null;

      if (occupant && occupant.uid === dragged.uid) {
        return;
      }

      if (!occupant) {
        if (dragged.location === 'bench' && currentBoardUnits.length >= deployCapRef.current) {
          showNotice(
            mc.noticeBoardFull
              .replace('{cur}', String(currentBoardUnits.length))
              .replace('{max}', String(deployCapRef.current))
          );
          return;
        }
        setOwnedUnits((prev) =>
          prev.map((u) =>
            u.uid === dragged.uid
              ? { ...u, location: 'board', row, col, benchIndex: -1 }
              : u
          )
        );
      } else {
        setOwnedUnits((prev) =>
          prev.map((u) => {
            if (u.uid === dragged.uid) {
              return { ...u, location: 'board', row, col, benchIndex: -1 };
            }
            if (u.uid === occupant.uid) {
              return {
                ...u,
                location: dragged.location,
                row: dragged.row,
                col: dragged.col,
                benchIndex: dragged.benchIndex,
              };
            }
            return u;
          })
        );
      }
      playMiniChessSfx('place', soundEnabledRef.current);
      setSelectedUid(dragged.uid);
    },
    [mc.noticeBoardFull, mc.noticePlayerZoneOnly, phase, showNotice]
  );

  const moveTowerToBoard = useCallback(
    (towerId: string, row: number, col: number) => {
      if (phase !== 'PREP') return;
      if (row < 3 || row >= BOARD_SIZE || col < 0 || col >= BOARD_SIZE) {
        showNotice(mc.towerEmptyTileOnly);
        return;
      }

      unlockMiniChessAudio();
      const occupiedByHero = ownedUnitsRef.current.some(
        (u) => u.location === 'board' && u.row === row && u.col === col
      );
      if (occupiedByHero) {
        showNotice(mc.towerEmptyTileOnly);
        return;
      }

      setSummonedTowers((prev) =>
        prev.map((tw) => (tw.id === towerId ? { ...tw, row, col } : tw))
      );
      playMiniChessSfx('place', soundEnabledRef.current);
      setSelectedUid(null);
    },
    [mc.towerEmptyTileOnly, phase, showNotice]
  );

  const detectDropTargetAtPoint = useCallback(
    (clientX: number, clientY: number) => {
      const el = document.elementFromPoint(clientX, clientY);
      if (!el) return null;
      if (phaseRef.current === 'PREP') {
        const boardCell = el.closest<HTMLElement>('[data-mc-drop-board]');
        if (boardCell) {
          const row = Number(boardCell.dataset.row);
          const col = Number(boardCell.dataset.col);
          if (
            Number.isInteger(row) &&
            Number.isInteger(col) &&
            row >= 3 &&
            row < BOARD_SIZE &&
            col >= 0 &&
            col < BOARD_SIZE
          ) {
            return { kind: 'board' as const, row, col };
          }
          return null;
        }
      }
      const benchCell = el.closest<HTMLElement>('[data-mc-drop-bench]');
      if (benchCell) {
        const index = Number(benchCell.dataset.benchIndex);
        if (Number.isInteger(index) && index >= 0 && index < BENCH_CAPACITY) {
          return { kind: 'bench' as const, index };
        }
      }
      return null;
    },
    []
  );

  const handleUnitPointerDown = useCallback(
    (e: React.PointerEvent, unitUid: string, kind: 'hero' | 'tower' = 'hero') => {
      const currentPhase = phaseRef.current;
      if (currentPhase !== 'PREP') {
        if (
          currentPhase !== 'BATTLE' ||
          kind !== 'hero' ||
          !ownedUnitsRef.current.some((u) => u.uid === unitUid && u.location === 'bench')
        ) {
          return;
        }
      }
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      unlockMiniChessAudio();
      setDragState({
        kind,
        unitUid,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        currentX: e.clientX,
        currentY: e.clientY,
        active: false,
        hoverTarget: null,
      });
    },
    []
  );

  useEffect(() => {
    if (!dragState) return;
    if (phase !== 'PREP' && phase !== 'BATTLE') {
      setDragState(null);
      return;
    }
    if (
      phase === 'BATTLE' &&
      (dragState.kind !== 'hero' ||
        !ownedUnitsRef.current.some(
          (u) => u.uid === dragState.unitUid && u.location === 'bench'
        ))
    ) {
      setDragState(null);
      return;
    }

    const handlePointerMove = (e: PointerEvent) => {
      const current = dragStateRef.current;
      if (!current || e.pointerId !== current.pointerId) return;
      const dist = Math.hypot(e.clientX - current.startX, e.clientY - current.startY);
      const becameActive = current.active || dist >= 8;
      if (!becameActive) return;

      const hoverTarget = detectDropTargetAtPoint(e.clientX, e.clientY);
      setDragState((prev) =>
        prev && prev.pointerId === e.pointerId
          ? {
              ...prev,
              active: true,
              currentX: e.clientX,
              currentY: e.clientY,
              hoverTarget,
            }
          : prev
      );
    };

    const handlePointerUp = (e: PointerEvent) => {
      const current = dragStateRef.current;
      if (!current || e.pointerId !== current.pointerId) return;
      if (current.active) {
        suppressClickRef.current = true;
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 90);
        const dropTarget =
          detectDropTargetAtPoint(e.clientX, e.clientY) ?? current.hoverTarget;
        if (current.kind === 'tower') {
          if (phaseRef.current === 'PREP' && dropTarget?.kind === 'board') {
            moveTowerToBoard(current.unitUid, dropTarget.row, dropTarget.col);
          } else if (phaseRef.current === 'PREP' && dropTarget?.kind === 'bench') {
            showNotice(mc.towerEmptyTileOnly);
          }
        } else if (phaseRef.current === 'PREP' && dropTarget?.kind === 'board') {
          moveOrSwapUnitToBoard(current.unitUid, dropTarget.row, dropTarget.col);
        } else if (dropTarget?.kind === 'bench') {
          moveOrSwapUnitToBench(current.unitUid, dropTarget.index);
        }
      }
      setDragState(null);
    };

    const handlePointerCancel = (e: PointerEvent) => {
      const current = dragStateRef.current;
      if (!current || e.pointerId !== current.pointerId) return;
      setDragState(null);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerCancel);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerCancel);
    };
  }, [
    Boolean(dragState),
    phase,
    mc.towerEmptyTileOnly,
    detectDropTargetAtPoint,
    moveOrSwapUnitToBench,
    moveOrSwapUnitToBoard,
    moveTowerToBoard,
    showNotice,
  ]);

  // Plain clicks/taps ONLY inspect or deselect (never move/swap heroes accidentally).
  // Bench slots remain inspectable during BATTLE without deploying/moving units.
  const handleBenchSlotClick = (benchIdx: number) => {
    if (!canInteractBenchAndShop || suppressClickRef.current) return;
    unlockMiniChessAudio();

    const unitInSlot = benchUnits.find((u) => u.benchIndex === benchIdx) ?? null;
    if (!unitInSlot) {
      setSelectedUid(null);
      return;
    }

    if (selectedUid === unitInSlot.uid) {
      setSelectedUid(null);
      return;
    }
    setSelectedUid(unitInSlot.uid);
    playMiniChessSfx('place', soundEnabled);
  };

  const handleBoardTileClick = (row: number, col: number) => {
    if (isLocked || suppressClickRef.current) return;
    if (row < 3 || row >= BOARD_SIZE || col < 0 || col >= BOARD_SIZE) {
      setSelectedUid(null);
      return;
    }

    unlockMiniChessAudio();
    const occupant =
      boardUnits.find((u) => u.row === row && u.col === col) ?? null;

    if (!occupant) {
      setSelectedUid(null);
      return;
    }

    if (selectedUid === occupant.uid) {
      setSelectedUid(null);
      return;
    }
    setSelectedUid(occupant.uid);
    playMiniChessSfx('place', soundEnabled);
  };

  const handleToggleDeploySelected = () => {
    if (isLocked || !selectedUnit) return;
    unlockMiniChessAudio();

    if (selectedUnit.location === 'board') {
      const freeBench = findFreeBenchIndex(ownedUnits);
      if (freeBench < 0) {
        showNotice(mc.noticeBenchFullShort);
        return;
      }
      setOwnedUnits((prev) =>
        prev.map((u) =>
          u.uid === selectedUnit.uid
            ? { ...u, location: 'bench', row: -1, col: -1, benchIndex: freeBench }
            : u
        )
      );
      playMiniChessSfx('place', soundEnabled);
      setSelectedUid(null);
      return;
    }

    // Moving from bench to first free player board cell (row 3..5)
    if (boardUnits.length >= deployCap) {
      showNotice(
        mc.noticeBoardFullShort
          .replace('{cur}', String(boardUnits.length))
          .replace('{max}', String(deployCap))
      );
      return;
    }
    for (let r = 3; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        if (!boardUnits.some((u) => u.row === r && u.col === c)) {
          setOwnedUnits((prev) =>
            prev.map((u) =>
              u.uid === selectedUnit.uid
                ? { ...u, location: 'board', row: r, col: c, benchIndex: -1 }
                : u
            )
          );
          playMiniChessSfx('place', soundEnabled);
          setSelectedUid(null);
          return;
        }
      }
    }
  };

  // ==========================================
  // Go Go Card Selection
  // ==========================================

  const handlePickGoGoCard = (card: GoGoCardDef) => {
    if (phase !== 'GO_GO_CARD') return;
    unlockMiniChessAudio();
    playMiniChessSfx('cardPick', soundEnabled);

    switch (card.id) {
      case 'gold_surge':
        applyGoldDelta(7);
        showNotice(mc.cardGoldSurge);
        break;
      case 'extra_slot':
        setExtraSlotCardAppeared(true);
        setExtraSlotCardUsed(true);
        setDeployCap((prev) => Math.min(MAX_DEPLOY_CAP + 1, prev + 1));
        applyGoldDelta(2);
        showNotice(mc.cardExtraSlot);
        break;
      case 'vitality_aura':
        setBuffs((prev) => ({ ...prev, hpPct: prev.hpPct + 0.18 }));
        showNotice(mc.cardVitality);
        break;
      case 'fury_aura':
        setBuffs((prev) => ({ ...prev, atkPct: prev.atkPct + 0.16 }));
        showNotice(mc.cardFury);
        break;
      case 'free_rerolls':
        setFreeRerolls((prev) => prev + 3);
        applyGoldDelta(2);
        showNotice(mc.cardRerolls);
        break;
      case 'iron_bulwark':
        setBuffs((prev) => ({ ...prev, flatShield: prev.flatShield + 140 }));
        showNotice(mc.cardBulwark);
        break;
    }

    setOfferedGoGoRounds((prev) => [...prev, round]);
    setGoGoChoices([]);
    setPhase('PREP');
  };

  // ==========================================
  // Battle Resolution, Creep Rewards & Tournament Loop
  // ==========================================

  const advanceFromRound = useCallback(
    (completedRound: number, latestParticipants: ParticipantState[]) => {
      const nextRound = completedRound + 1;
      const aliveBots = latestParticipants.filter(
        (p) => !p.isPlayer && !p.eliminated
      );
      if (aliveBots.length > 0) {
        setActiveOpponentBotId(aliveBots[nextRound % aliveBots.length].id);
      }

      // Execute any deferred auto-merges from battle-phase bench purchases right as the new round starts
      const deferredMerge = resolveAutoMerges(ownedUnitsRef.current);
      if (deferredMerge.highestMergedStar) {
        const normalizedMerged = normalizeBenchSlots(deferredMerge.units);
        ownedUnitsRef.current = normalizedMerged;
        setOwnedUnits(normalizedMerged);
        playMiniChessSfx('merge', soundEnabledRef.current);
        triggerMergeHighlight(deferredMerge.mergedUnitUids);
        const mergedHero = normalizedMerged.find((u) =>
          deferredMerge.mergedUnitUids.includes(u.uid)
        );
        if (mergedHero) {
          showNotice(
            mc.noticeAutoMerge
              .replace('{hero}', HERO_BY_ID[mergedHero.heroId].name)
              .replace('{stars}', renderStarsText(deferredMerge.highestMergedStar))
          );
        }
      }

      setSelectedUid(null);
      setRound(nextRound);
      if (!shopLockedRef.current) {
        setShopSlots(rollShopSlots(nextRound));
      }
      setBattleUnits([]);
      setPopups([]);
      setRoundSummary(null);

      if (
        (GO_GO_CARD_ROUNDS as readonly number[]).includes(nextRound) &&
        !offeredGoGoRounds.includes(nextRound)
      ) {
        const rolledCards = rollGoGoCardOptions(
          extraSlotCardAppearedRef.current ? ['extra_slot'] : []
        );
        if (rolledCards.some((c) => c.id === 'extra_slot')) {
          setExtraSlotCardAppeared(true);
        }
        setGoGoChoices(rolledCards);
        setPhase('GO_GO_CARD');
      } else {
        setPhase('PREP');
      }
    },
    [mc.noticeAutoMerge, offeredGoGoRounds, showNotice, triggerMergeHighlight]
  );

  const consumeHeadPendingReward = () => {
    setPendingRewards((prev) => {
      const next = prev.slice(1);
      if (next.length === 0) {
        setIsRewardModalOpen(false);
      }
      return next;
    });
  };

  const handlePickNormalCreepBuff = (buff: CreepBuffDef) => {
    if (
      phase !== 'PREP' ||
      !activePendingReward ||
      (activePendingReward.mode !== 'normal_buff' &&
        activePendingReward.mode !== 'tower_bonus_buff')
    ) {
      return;
    }
    unlockMiniChessAudio();
    playMiniChessSfx('cardPick', soundEnabled);

    if (activePendingReward.mode === 'tower_bonus_buff') {
      // Apply the +5 bonus Gold strictly when claimed (never while deferred)
      applyGoldDelta(5);
    }

    setTeamCreepBuffs((prev) => {
      if (buff.id === 'creep_atk') {
        return { ...prev, atkPct: prev.atkPct + 0.15 };
      }
      if (buff.id === 'creep_vitality') {
        return { ...prev, hpPct: prev.hpPct + 0.18 };
      }
      return { ...prev, atkSpeedPct: prev.atkSpeedPct + 0.2 };
    });

    const buffTitle = language === 'en' ? buff.titleEn : buff.title;
    showNotice(mc.creepBuffAppliedNotice.replace('{title}', buffTitle));
    consumeHeadPendingReward();
  };

  const handlePickMidCreepHero = (chosenHero: HeroDef) => {
    if (phase !== 'PREP' || activePendingReward?.mode !== 'mid_gold_hp') return;
    unlockMiniChessAudio();

    const rewardResult = grantTwoStarHeroReward(
      ownedUnitsRef.current,
      chosenHero.id,
      summonedTowersRef.current
    );
    if (rewardResult.granted) {
      ownedUnitsRef.current = rewardResult.units;
      setOwnedUnits(rewardResult.units);
      if (rewardResult.mergedStar) {
        triggerMergeHighlight(rewardResult.mergedUnitUids);
        playMiniChessSfx('merge', soundEnabled);
      } else {
        playMiniChessSfx('cardPick', soundEnabled);
      }
      if (rewardResult.grantedUid) {
        setSelectedUid(rewardResult.grantedUid);
      }
    } else {
      applyGoldDelta(rewardResult.fallbackGold);
      playMiniChessSfx('sell', soundEnabled);
    }

    const summaryMsg = rewardResult.granted
      ? rewardResult.mergedStar === 3
        ? mc.creepMidHeroMerged.replace('{hero}', chosenHero.name)
        : rewardResult.placedOnBoardTemporarily
          ? mc.creepMidHeroBoardTemp.replace('{hero}', chosenHero.name)
          : mc.creepMidHeroAdded.replace('{hero}', chosenHero.name)
      : mc.creepMidHeroBenchFull
          .replace('{hero}', chosenHero.name)
          .replace('{gold}', String(rewardResult.fallbackGold));
    showNotice(
      rewardResult.placedOnBoardTemporarily
        ? summaryMsg
        : mc.creepMidAppliedNotice.replace('{title}', summaryMsg)
    );

    consumeHeadPendingReward();
  };

  const handleConfirmBossTower = () => {
    if (phase !== 'PREP' || activePendingReward?.mode !== 'tower_gain') return;
    unlockMiniChessAudio();
    playMiniChessSfx('cardPick', soundEnabled);

    const towerToGrant = activePendingReward.tower;
    if (towerToGrant) {
      if (summonedTowersRef.current.length >= 1) {
        // Safety fallback in case a tower is already present when claiming
        applyGoldDelta(5);
      } else {
        setSummonedTowers((prev) => (prev.length >= 1 ? prev : [...prev, towerToGrant]));
      }
    }
    consumeHeadPendingReward();
  };

  const handlePickBossSpecialOffer = (offer: SpecialOfferDef) => {
    if (phase !== 'PREP' || activePendingReward?.mode !== 'boss_special_offer') return;
    unlockMiniChessAudio();
    playMiniChessSfx('cardPick', soundEnabled);

    switch (offer.id) {
      case 'offer_treasury':
        applyGoldDelta(12);
        setFreeRerolls((prev) => prev + 2);
        break;
      case 'offer_titan':
        setTeamCreepBuffs((prev) => ({
          ...prev,
          atkPct: prev.atkPct + 0.22,
          hpPct: prev.hpPct + 0.22,
        }));
        break;
      case 'offer_slot':
        if (!extraSlotCardUsed && !extraSlotCardAppeared) {
          setExtraSlotCardAppeared(true);
          setExtraSlotCardUsed(true);
          setDeployCap((prev) => Math.min(MAX_DEPLOY_CAP + 1, prev + 1));
          applyGoldDelta(4);
        } else {
          setBuffs((prev) => ({ ...prev, flatShield: prev.flatShield + 220 }));
        }
        break;
      case 'offer_bulwark':
        setBuffs((prev) => ({ ...prev, flatShield: prev.flatShield + 220 }));
        setTeamCreepBuffs((prev) => ({
          ...prev,
          atkSpeedPct: prev.atkSpeedPct + 0.15,
        }));
        break;
    }

    const offerTitle = language === 'en' ? offer.titleEn : offer.title;
    showNotice(mc.creepSpecialAppliedNotice.replace('{title}', offerTitle));
    consumeHeadPendingReward();
  };

  const finalizeBattleRound = useCallback(
    (finalUnits: BattleUnit[], rawWinner: 'player' | 'bot') => {
      clearBattleTimer();

      const currentRound = roundRef.current;
      const creepRoundKind = getCreepRoundKind(currentRound);
      const isCreepRound = creepRoundKind !== null;
      const opponent = activeOpponentRef.current;
      const survivingEnemyUnits = finalUnits.filter(
        (u) => u.team === 'bot' && u.currentHp > 0 && !u.isSummonedMinion
      );
      const survivingAllyUnits = finalUnits.filter(
        (u) => u.team === 'player' && u.currentHp > 0 && !u.isSummonedMinion
      );

      const allyBoardValue = survivingAllyUnits.reduce(
        (sum, u) => sum + (HERO_BY_ID[u.heroId]?.cost ?? 1) * u.star,
        0
      );
      const enemyBoardValue = survivingEnemyUnits.reduce(
        (sum, u) => sum + (HERO_BY_ID[u.heroId]?.cost ?? 1) * u.star,
        0
      );

      const playerWon = rawWinner === 'player';
      const nextParticipants = participantsRef.current.map((p) => ({ ...p }));
      const playerEntry = nextParticipants.find((p) => p.isPlayer)!;
      const botEntry =
        !isCreepRound && opponent
          ? nextParticipants.find((p) => p.id === opponent.id) ?? null
          : null;

      let hpDelta = 0;
      if (isCreepRound) {
        if (playerWon) {
          playerEntry.wins += 1;
        } else {
          const dmgToPlayer = creepRoundKind === 'boss' ? 12 : 8;
          hpDelta = -dmgToPlayer;
          playerEntry.losses += 1;
          playerEntry.hp = Math.max(0, playerEntry.hp - dmgToPlayer);
          if (playerEntry.hp === 0) {
            playerEntry.eliminated = true;
            playerEntry.eliminatedRound = currentRound;
          }
        }
      } else if (playerWon) {
        const dmgToBot = Math.max(2, allyBoardValue);
        playerEntry.wins += 1;
        if (botEntry) {
          botEntry.losses += 1;
          botEntry.hp = Math.max(0, botEntry.hp - dmgToBot);
          if (botEntry.hp === 0) {
            botEntry.eliminated = true;
            botEntry.eliminatedRound = currentRound;
          }
        }
      } else {
        const dmgToPlayer = Math.max(2, enemyBoardValue);
        hpDelta = -dmgToPlayer;
        playerEntry.losses += 1;
        playerEntry.hp = Math.max(0, playerEntry.hp - dmgToPlayer);
        if (playerEntry.hp === 0) {
          playerEntry.eliminated = true;
          playerEntry.eliminatedRound = currentRound;
        }
        if (botEntry) {
          botEntry.wins += 1;
        }
      }

      const otherUpdates = isCreepRound
        ? []
        : resolveBotMirrorPairing(
            nextParticipants,
            currentRound,
            opponent?.id ?? '',
            languageRef.current
          );

      const baseGoldEarned =
        isCreepRound &&
        (creepRoundKind === 'boss' || creepRoundKind === 'tower') &&
        playerWon
          ? ROUND_BASE_GOLD_BOSS_WIN
          : playerWon
            ? ROUND_BASE_GOLD_WIN
            : ROUND_BASE_GOLD_LOSS;
      const interestEarned = calculateGoldInterest(goldRef.current);
      const commanderGoldEarned = getCommanderEffects(
        commanderIdRef.current,
        currentRound
      ).roundGoldBonus;
      const goldEarned = baseGoldEarned + interestEarned + commanderGoldEarned;
      setParticipants(nextParticipants);
      applyGoldDelta(goldEarned);

      const aliveCount = nextParticipants.filter(
        (p) => !p.eliminated && p.hp > 0
      ).length;
      const matchFinished = playerEntry.eliminated || aliveCount <= 1;

      const activeRoom = roomRef.current;
      const myUid = currentUserUidRef.current;
      if (activeRoom && myUid) {
        const myBoardArmy = ownedUnitsRef.current
          .filter((u) => u.location === 'board')
          .map((u) => ({
            heroId: u.heroId,
            star: u.star,
            row: u.row,
            col: u.col,
          }));
        const myRemoteState: MiniChessRoomParticipantState = {
          hp: playerEntry.hp,
          wins: playerEntry.wins,
          losses: playerEntry.losses,
          eliminated: playerEntry.eliminated,
          eliminatedRound: playerEntry.eliminatedRound,
          round: currentRound,
          army: myBoardArmy,
          buffs: buffsRef.current,
          commanderId: commanderIdRef.current,
        };
        let botStatesPayload: Record<string, MiniChessRoomBotState> | undefined;
        if (activeRoom.hostUid === myUid && activeRoom.bots.length > 0) {
          botStatesPayload = {};
          for (const p of nextParticipants) {
            if (!p.isPlayer && !p.isHuman) {
              botStatesPayload[p.id] = {
                hp: p.hp,
                wins: p.wins,
                losses: p.losses,
                eliminated: p.eliminated,
                eliminatedRound: p.eliminatedRound,
              };
            }
          }
        }
        void syncMiniChessParticipantState(
          activeRoom.id,
          myUid,
          myRemoteState,
          botStatesPayload,
          matchFinished
        ).catch(() => {});
      }

      const activeLang = languageRef.current;
      const opponentDisplayName = isCreepRound
        ? creepRoundKind === 'boss'
          ? MINI_CHESS_UI[activeLang].creepBossName
          : creepRoundKind === 'tower'
            ? MINI_CHESS_UI[activeLang].creepTowerName
            : creepRoundKind === 'mid_gold_hp'
              ? MINI_CHESS_UI[activeLang].creepMidName
              : MINI_CHESS_UI[activeLang].creepNormalName
        : opponent?.name ?? 'Bot';

      setRoundSummary({
        won: playerWon,
        opponentName: opponentDisplayName,
        hpDelta,
        goldEarned,
        baseGoldEarned,
        interestEarned,
        commanderGoldEarned,
        otherUpdates,
      });

      if (matchFinished) {
        const sortedForCoins = [...nextParticipants].sort((a, b) => {
          if (a.eliminated !== b.eliminated) return a.eliminated ? 1 : -1;
          if (a.eliminated && b.eliminated) {
            const rd = (b.eliminatedRound ?? 0) - (a.eliminatedRound ?? 0);
            if (rd !== 0) return rd;
          }
          if (b.hp !== a.hp) return b.hp - a.hp;
          return b.wins - a.wins;
        });
        const rank = sortedForCoins.findIndex((p) => p.isPlayer) + 1;
        const isTopTwo = rank <= 2 && !playerEntry.eliminated;

        playMiniChessSfx(
          isTopTwo ? 'victory' : 'defeat',
          soundEnabledRef.current
        );
        setSelectedUid(null);
        setPhase('GAME_OVER');

        // Reward ONLY for Rank 1 and Rank 2 (Zero reward for Rank 3, 4, or forfeited players)
        if (!awardedFinalRef.current && onAwardCoinsRef.current) {
          awardedFinalRef.current = true;
          const coinReward = rank === 1 ? 45 : rank === 2 ? 30 : 0;
          if (coinReward > 0) {
            onAwardCoinsRef.current(coinReward);
          }
        }
        markGameplayActiveOnce();
        return;
      }

      playMiniChessSfx(
        playerWon ? 'roundWin' : 'roundLose',
        soundEnabledRef.current
      );
      setSelectedUid(null);
      setPhase('ROUND_RESULT');

      if (roundAdvanceTimeoutRef.current !== null) {
        window.clearTimeout(roundAdvanceTimeoutRef.current);
      }
      roundAdvanceTimeoutRef.current = window.setTimeout(() => {
        roundAdvanceTimeoutRef.current = null;
        if (isCreepRound && playerWon) {
          const rewardId = `creep-${currentRound}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
          const hasTowerAlready =
            summonedTowersRef.current.length >= 1 ||
            pendingRewardsRef.current.some((r) => r.mode === 'tower_gain');

          const newRewardItem =
            creepRoundKind === 'tower'
              ? hasTowerAlready
                ? {
                    id: rewardId,
                    sourceRound: currentRound,
                    mode: 'tower_bonus_buff' as const,
                  }
                : {
                    id: rewardId,
                    sourceRound: currentRound,
                    mode: 'tower_gain' as const,
                    tower: createRandomSummonedTower(),
                  }
              : creepRoundKind === 'mid_gold_hp'
                ? {
                    id: rewardId,
                    sourceRound: currentRound,
                    mode: 'mid_gold_hp' as const,
                    heroChoices: rollOneCostHeroRewardChoices(3),
                  }
                : creepRoundKind === 'boss'
                  ? {
                      id: rewardId,
                      sourceRound: currentRound,
                      mode: 'boss_special_offer' as const,
                    }
                  : {
                      id: rewardId,
                      sourceRound: currentRound,
                      mode: 'normal_buff' as const,
                    };

          // Append reward to FIFO queue without applying effects or blocking the next Prep round
          setPendingRewards((prev) => [...prev, newRewardItem]);
          setIsRewardModalOpen(true);
        }
        advanceFromRound(currentRound, nextParticipants);
      }, 1700);
    },
    [advanceFromRound, applyGoldDelta, clearBattleTimer, markGameplayActiveOnce, triggerMergeHighlight]
  );

  // Continuous preparation countdown starting right after battle (active during PREP, GO_GO_CARD, and CREEP_REWARD)
  useEffect(() => {
    if (phase !== 'PREP' && phase !== 'GO_GO_CARD' && phase !== 'CREEP_REWARD') {
      clearPrepCountdownTimer();
      return;
    }

    if (phase === 'PREP' && prepSecondsLeft <= 0) {
      setPrepSecondsLeft(25);
    }
    clearPrepCountdownTimer();

    prepCountdownIntervalRef.current = window.setInterval(() => {
      setPrepSecondsLeft((prev) => {
        if (prev <= 1) {
          clearPrepCountdownTimer();
          window.setTimeout(() => {
            if (phaseRef.current === 'PREP' || phaseRef.current === 'GO_GO_CARD' || phaseRef.current === 'CREEP_REWARD') {
              handleStartBattleRef.current();
            }
          }, 50);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      clearPrepCountdownTimer();
    };
  }, [phase, round, clearPrepCountdownTimer, prepSecondsLeft]);

  const phaseRef = useRef<GamePhase>(phase);
  phaseRef.current = phase;
  const handleStartBattleRef = useRef<() => void>(() => {});

  const handleForfeitConfirm = () => {
    clearAllTimers();
    stopMiniChessBgm();
    const nextParticipants = participants.map((p) => {
      if (p.isPlayer) {
        return {
          ...p,
          hp: 0,
          eliminated: true,
          eliminatedRound: round,
        };
      }
      return p;
    });
    setIsRewardModalOpen(false);
    setParticipants(nextParticipants);
    setPhase('GAME_OVER');
    playMiniChessSfx('defeat', soundEnabledRef.current);

    const activeRoom = roomRef.current;
    const myUid = currentUserUidRef.current;
    if (activeRoom && myUid) {
      const myBoardArmy = ownedUnitsRef.current
        .filter((u) => u.location === 'board')
        .map((u) => ({
          heroId: u.heroId,
          star: u.star,
          row: u.row,
          col: u.col,
        }));
      const forfeitState: MiniChessRoomParticipantState = {
        hp: 0,
        wins: participants.find((p) => p.isPlayer)?.wins ?? 0,
        losses: (participants.find((p) => p.isPlayer)?.losses ?? 0) + 1,
        eliminated: true,
        eliminatedRound: round,
        round,
        army: myBoardArmy,
        buffs: buffsRef.current,
        commanderId,
      };
      void syncMiniChessParticipantState(activeRoom.id, myUid, forfeitState, undefined, true).catch(() => {});
    }
  };

  const handleStartBattle = () => {
    if (phase !== 'PREP') return;
    unlockMiniChessAudio();

    // Auto-deploy 1 unit from bench if board is empty so player never enters battle with 0 units unnecessarily
    let effectiveOwned = ownedUnitsRef.current;
    const initialBoard = effectiveOwned.filter((u) => u.location === 'board');
    const initialBench = effectiveOwned
      .filter((u) => u.location === 'bench')
      .sort((a, b) => a.benchIndex - b.benchIndex);

    if (initialBoard.length === 0 && initialBench.length > 0) {
      const firstBench = initialBench[0];
      effectiveOwned = effectiveOwned.map((u) =>
        u.uid === firstBench.uid
          ? { ...u, location: 'board', row: 4, col: 2, benchIndex: -1 }
          : u
      );
      ownedUnitsRef.current = effectiveOwned;
      setOwnedUnits(effectiveOwned);
      showNotice(
        mc.noticeAutoDeploy.replace('{hero}', HERO_BY_ID[firstBench.heroId].name)
      );
    }

    // If preparation countdown ended with more heroes on board than deployCap (e.g. temporary R5 overflow),
    // automatically delete the cheapest hero(es) on the board and refund their hero gold value.
    const capLimit = deployCapRef.current;
    const excessTrim = trimExcessBoardUnitsForBattle(effectiveOwned, capLimit);
    if (excessTrim.removedUnits.length > 0) {
      effectiveOwned = excessTrim.units;
      ownedUnitsRef.current = effectiveOwned;
      setOwnedUnits(effectiveOwned);
      if (excessTrim.goldGained > 0) {
        applyGoldDelta(excessTrim.goldGained);
        playMiniChessSfx('sell', soundEnabledRef.current);
      }
      const removedLabel = excessTrim.removedUnits
        .map((u) => `${HERO_BY_ID[u.heroId].name} ${renderStarsText(u.star)}`)
        .join(', ');
      const capLabel =
        capLimit > MAX_DEPLOY_CAP ? `${MAX_DEPLOY_CAP}+1` : String(capLimit);
      showNotice(
        mc.noticeExcessAutoSold
          .replace('{max}', capLabel)
          .replace('{heroes}', removedLabel)
          .replace('{gold}', String(excessTrim.goldGained))
      );
    }

    const activeBoard = effectiveOwned.filter((u) => u.location === 'board');

    setSelectedUid(null);
    setInspectedSynergyId(null);
    setDragState(null);
    // Close any open reward modal when battle begins without auto-claiming or clearing pendingRewards
    setIsRewardModalOpen(false);

    const playerBattleUnits = createBattleUnitsFromTeam(
      activeBoard.map((u) => ({
        uid: u.uid,
        heroId: u.heroId,
        star: u.star,
        row: u.row,
        col: u.col,
      })),
      'player',
      buffs,
      teamCreepBuffs,
      summonedTowers,
      commanderId,
      targetPriorityRef.current
    );

    const activeCreepKind = getCreepRoundKind(round);
    const botArmies = previewBotUnits.length > 0 ? previewBotUnits : generateBotArmy(round, 0);
    const friendRemoteBuffs =
      nextOpponentBot?.isHuman && room?.participantStates?.[nextOpponentBot.id]?.buffs
        ? room.participantStates[nextOpponentBot.id].buffs
        : null;
    const friendRemoteCommanderId =
      nextOpponentBot?.isHuman && room?.participantStates?.[nextOpponentBot.id]?.commanderId
        ? room.participantStates[nextOpponentBot.id].commanderId
        : undefined;
    const botBuffs: TeamPermanentBuffs = friendRemoteBuffs ?? {
      hpPct: Math.max(0, (round - 2) * 0.04),
      atkPct: Math.max(0, (round - 2) * 0.03),
      flatShield: 0,
    };
    const botBattleUnits = activeCreepKind
      ? generateCreepWave(activeCreepKind, round, languageRef.current)
      : createBattleUnitsFromTeam(
          botArmies,
          'bot',
          botBuffs,
          undefined,
          activeBotTowers,
          friendRemoteCommanderId
        );

    if (room && currentUserUid) {
      const myPlayer = participants.find((p) => p.isPlayer);
      void syncMiniChessParticipantState(room.id, currentUserUid, {
        hp: myPlayer?.hp ?? TACTICIAN_MAX_HP,
        wins: myPlayer?.wins ?? 0,
        losses: myPlayer?.losses ?? 0,
        eliminated: myPlayer?.eliminated ?? false,
        eliminatedRound: myPlayer?.eliminatedRound ?? null,
        round,
        army: activeBoard.map((u) => ({
          heroId: u.heroId,
          star: u.star,
          row: u.row,
          col: u.col,
        })),
        buffs,
        commanderId,
      }).catch(() => {});
    }

    const combined = [...playerBattleUnits, ...botBattleUnits];
    battleUnitsRef.current = combined;
    tickCountRef.current = 0;
    setBattleUnits(combined);
    setPopups([]);
    setCombatEffects([]);
    setRoundSummary(null);
    setPhase('BATTLE');
    markGameplayActiveOnce();
    playMiniChessSfx('place', soundEnabled);

    clearBattleTimer();
    battleIntervalRef.current = window.setInterval(() => {
      tickCountRef.current += 1;
      const tickNum = tickCountRef.current;
      const outcome = stepBattleTick(
        battleUnitsRef.current,
        tickNum,
        languageRef.current
      );
      battleUnitsRef.current = outcome.units;
      setBattleUnits(outcome.units.filter((u) => u.currentHp > 0));

      if (outcome.popups.length > 0) {
        setPopups((prev) =>
          [...prev, ...outcome.popups].slice(-MAX_ACTIVE_POPUPS)
        );
        if (popupTimerRef.current !== null) {
          window.clearTimeout(popupTimerRef.current);
        }
        popupTimerRef.current = window.setTimeout(() => {
          setPopups([]);
          popupTimerRef.current = null;
        }, 760);
      }

      if (outcome.effects.length > 0) {
        setCombatEffects(outcome.effects);
        if (fxTimerRef.current !== null) {
          window.clearTimeout(fxTimerRef.current);
        }
        fxTimerRef.current = window.setTimeout(() => {
          setCombatEffects([]);
          fxTimerRef.current = null;
        }, Math.max(260, BATTLE_TICK_MS + 40));
      }

      for (const sfx of outcome.sfxEvents.slice(0, 2)) {
        playMiniChessSfx(sfx, soundEnabledRef.current);
      }

      if (outcome.winner) {
        setCombatEffects([]);
        finalizeBattleRound(outcome.units, outcome.winner);
        return;
      }

      if (tickNum >= MAX_BATTLE_TICKS) {
        const playerHpSum = outcome.units
          .filter((u) => u.team === 'player' && u.currentHp > 0)
          .reduce((acc, u) => acc + u.currentHp, 0);
        const botHpSum = outcome.units
          .filter((u) => u.team === 'bot' && u.currentHp > 0)
          .reduce((acc, u) => acc + u.currentHp, 0);
        finalizeBattleRound(
          outcome.units,
          playerHpSum >= botHpSum ? 'player' : 'bot'
        );
      }
    }, BATTLE_TICK_MS);
  };
  handleStartBattleRef.current = handleStartBattle;

  const handlePlayAgain = () => {
    clearAllTimers();
    unlockMiniChessAudio();

    if (room && onPlayAgainRoom) {
      onPlayAgainRoom();
      return;
    }

    const freshUnits = createStarterOwnedUnits();
    const freshParticipants = createInitialParticipants(
      playerName,
      undefined,
      undefined,
      mc.you
    );
    const freshShop = rollShopSlots(1);

    awardedFinalRef.current = false;
    reportedGameplayRef.current = false;
    battleUnitsRef.current = [];
    tickCountRef.current = 0;

    const resetGold = INITIAL_GOLD + commanderEffects.startingGold;
    setRound(1);
    setPhase('PREP');
    goldRef.current = resetGold;
    setGold(resetGold);
    setDeployCap(INITIAL_DEPLOY_CAP);
    setExtraSlotCardAppeared(false);
    setExtraSlotCardUsed(false);
    setFreeRerolls(0);
    setBuffs({ hpPct: 0, atkPct: 0, flatShield: 0 });
    setTeamCreepBuffs({ atkPct: 0, hpPct: 0, atkSpeedPct: 0 });
    setSummonedTowers([]);
    setPendingRewards([]);
    pendingRewardsRef.current = [];
    setIsRewardModalOpen(false);
    setDragState(null);
    setParticipants(freshParticipants);
    setOwnedUnits(freshUnits);
    setShopSlots(freshShop);
    setShopLockImmediate(false);
    setSelectedUid(null);
    setMergedHighlightUids([]);
    setGoGoChoices([]);
    setOfferedGoGoRounds([]);
    setInspectedSynergyId(null);
    setNoticeText(null);
    setBattleUnits([]);
    setPopups([]);
    setCombatEffects([]);
    setRoundSummary(null);
    setActiveOpponentBotId(BOT_PARTICIPANT_TEMPLATES[0].id);
    playMiniChessSfx('place', soundEnabled);
  };

  const handleExit = () => {
    clearAllTimers();
    stopMiniChessBgm();
    void unlockMiniChessOrientation();
    onExitToLobby();
  };

  const aliveParticipantsCount = participants.filter((p) => !p.eliminated && p.hp > 0).length;
  const upgradeCost = DEPLOY_UPGRADE_COSTS[deployCap] ?? 10;
  const isBoardFull = deployCap >= effectiveMaxDeployCap;
  const deployCapDisplay =
    deployCap > MAX_DEPLOY_CAP ? `${MAX_DEPLOY_CAP}+1` : String(deployCap);
  const phaseLabel =
    phase === 'PREP'
      ? `${mc.phasePrep} (${prepSecondsLeft}s)`
      : phase === 'GO_GO_CARD'
        ? mc.phaseGoGo
        : phase === 'CREEP_REWARD'
          ? activePendingReward?.mode === 'boss_special_offer'
            ? mc.creepBossName
            : activePendingReward?.mode === 'tower_gain' || activePendingReward?.mode === 'tower_bonus_buff'
              ? mc.creepTowerName
              : activePendingReward?.mode === 'mid_gold_hp'
                ? mc.creepMidName
                : mc.creepNormalName
          : phase === 'BATTLE'
            ? mc.phaseBattle
            : phase === 'ROUND_RESULT'
              ? mc.phaseResult
              : mc.phaseOver;

  return (
    <div
      ref={bindNoSelectRef}
      onCopy={(e) => e.preventDefault()}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDownCapture={() => unlockMiniChessAudio()}
      className="ssm-mc-no-select relative w-full max-w-6xl mx-auto flex-1 min-h-0 flex flex-col gap-1 lg:gap-2 p-1 sm:p-1.5 lg:p-2.5 overflow-y-auto landscape:overflow-hidden lg:overflow-hidden overflow-x-hidden ssm-scroll bg-[#F8FAFB]"
    >
      {/* Slim Top Overlay Controls & Round HUD Strip (Maximizes vertical gameplay height) */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-1.5 bg-white/95 border border-[#E6ECE9] rounded-xl px-1.5 py-0.5 lg:px-3 lg:py-1.5 shadow-2xs">
        <div className="flex items-center gap-1 min-w-0">
          <button
            type="button"
            onClick={() => setShowForfeitConfirm(true)}
            className="inline-flex items-center gap-1 text-[10px] lg:text-xs font-bold text-red-600 hover:text-red-700 bg-red-50/90 hover:bg-red-100 border border-red-200/80 px-2 py-0.5 lg:px-2.5 lg:py-1 rounded-full transition-colors cursor-pointer whitespace-nowrap shrink-0"
            aria-label={mc.exitBtn}
          >
            <X className="w-3 h-3 lg:w-3.5 lg:h-3.5 shrink-0" />
            <span>{mc.exitBtn}</span>
          </button>
        </div>

        <div className="flex items-center gap-1 text-[10px] lg:text-xs font-semibold text-[#111B21] tabular-nums min-w-0 truncate">
          <span className="font-display font-bold text-[#008069]">R{round}</span>
          <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
          <span className="truncate">{phaseLabel}</span>
          <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
          <span
            className={`font-bold shrink-0 ${
              boardUnits.length > deployCap ? 'text-amber-600' : 'text-[#008069]'
            }`}
          >
            {mc.teamLabel} {boardUnits.length}/{deployCapDisplay}
          </span>
          <span className="hidden sm:inline text-[#CBD5E1]" aria-hidden="true">·</span>
          <span className="hidden sm:inline font-bold text-[#008069] shrink-0">
            GoGo: {goGoScheduleLabel}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <div
            className={`hidden md:inline-flex items-center gap-1 h-6 lg:h-7 px-1.5 lg:px-2 rounded-lg border text-[10px] lg:text-[11px] font-bold ${
              isLovelyExpired
                ? 'bg-slate-100 border-slate-300 text-slate-500'
                : `${activeCommander.bgTintClass} ${activeCommander.borderTintClass} ${activeCommander.textAccentClass}`
            }`}
            title={`${activeCommander.name} · ${
              isLovelyExpired
                ? mc.lovelyExpiredDesc
                : language === 'en'
                  ? activeCommander.detailDescEn
                  : activeCommander.detailDesc
            }`}
          >
            <CommanderVectorIcon commanderId={commanderId} size={15} />
            <span>{activeCommander.name}</span>
            {commanderId === 'lovely' && (
              <span className="text-[8px] font-bold opacity-80">
                ({isLovelyExpired ? `R${LOVELY_MAX_GOLD_ROUND}` : `R1–${LOVELY_MAX_GOLD_ROUND}`})
              </span>
            )}
          </div>

          {pendingRewards.length > 0 && (
            <button
              type="button"
              disabled={phase !== 'PREP'}
              onClick={() => {
                if (phase !== 'PREP') return;
                unlockMiniChessAudio();
                setIsRewardModalOpen(true);
              }}
              aria-label={`${mc.pendingRewardBtn} (${pendingRewards.length})${
                phase !== 'PREP' ? ` · ${mc.targetPrepOnly}` : ''
              }`}
              title={`${mc.pendingRewardTooltip}${
                phase !== 'PREP' ? ` · ${mc.targetPrepOnly}` : ''
              }`}
              className={`inline-flex items-center gap-1 h-6 lg:h-7 px-1.5 lg:px-2 rounded-lg border text-[9px] lg:text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 ${
                phase !== 'PREP'
                  ? 'bg-slate-100 border-slate-200 text-slate-500 opacity-70 cursor-not-allowed'
                  : 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100 cursor-pointer'
              }`}
            >
              <Gift className="w-3 h-3 lg:w-3.5 lg:h-3.5 shrink-0" />
              <span className="hidden sm:inline">{mc.pendingRewardBtn}</span>
              <span
                className={`inline-flex items-center justify-center min-w-[15px] h-[15px] px-1 rounded-full text-[9px] font-extrabold tabular-nums leading-none ${
                  phase !== 'PREP'
                    ? 'bg-slate-400 text-white'
                    : 'bg-amber-600 text-white'
                }`}
              >
                {pendingRewards.length}
              </span>
            </button>
          )}

          <button
            type="button"
            disabled={phase !== 'PREP'}
            onClick={() => {
              if (phase !== 'PREP') return;
              setTargetPriority((prev) => {
                const next: TargetPriorityMode =
                  prev === 'nearest' ? 'lowest_hp' : 'nearest';
                try {
                  window.sessionStorage.setItem(
                    'ssm_mini_chess_target_priority',
                    next
                  );
                } catch {
                  // Ignore storage errors
                }
                return next;
              });
            }}
            aria-label={`${mc.targetPrefix}: ${
              targetPriority === 'lowest_hp' ? mc.targetLowestHp : mc.targetNearest
            }${phase !== 'PREP' ? ` (${mc.targetPrepOnly})` : ''}`}
            title={`${mc.targetToggleTooltip}${
              phase !== 'PREP' ? ` · ${mc.targetPrepOnly}` : ''
            }`}
            className={`inline-flex items-center gap-1 h-6 lg:h-7 px-1.5 lg:px-2 rounded-lg border text-[9px] lg:text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 ${
              phase !== 'PREP'
                ? 'bg-slate-100 border-slate-200 text-slate-500 opacity-70 cursor-not-allowed'
                : targetPriority === 'lowest_hp'
                  ? 'bg-rose-50 border-rose-300 text-rose-700 hover:bg-rose-100 cursor-pointer'
                  : 'bg-[#F4FBF7] border-[#008069]/35 text-[#008069] hover:bg-[#E7F8F2] cursor-pointer'
            }`}
          >
            {phase !== 'PREP' ? (
              <Lock className="w-2.5 h-2.5 lg:w-3 lg:h-3 shrink-0" />
            ) : (
              <Crosshair className="w-2.5 h-2.5 lg:w-3 lg:h-3 shrink-0" />
            )}
            <span>
              <span className="hidden sm:inline">{mc.targetPrefix}: </span>
              {targetPriority === 'lowest_hp' ? mc.targetLowestHp : mc.targetNearest}
            </span>
            {phase !== 'PREP' && (
              <span className="text-[7.5px] lg:text-[9px] font-semibold text-slate-500 border-l border-slate-300 pl-1">
                {mc.targetPrepOnly}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowHeroMatrix(true)}
            className="inline-flex items-center gap-1 h-6 lg:h-7 px-1.5 lg:px-2 rounded-lg border border-[#D8E3DF] bg-[#F4FBF7] hover:bg-[#E7F8F2] text-[#008069] text-[10px] lg:text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
            title={mc.heroTableTitle}
          >
            <Grid3x3 className="w-3 h-3 lg:w-3.5 lg:h-3.5" />
            <span className="hidden sm:inline">{mc.heroTableBtn}</span>
          </button>

          <button
            type="button"
            onClick={handleToggleBgm}
            aria-label={bgmEnabled ? mc.bgmMuteAria : mc.bgmUnmuteAria}
            title={bgmEnabled ? mc.bgmMuteAria : mc.bgmUnmuteAria}
            className={`w-6 h-6 lg:w-7 lg:h-7 rounded-lg flex items-center justify-center transition-colors cursor-pointer shrink-0 relative ${
              bgmEnabled
                ? 'text-[#008069] bg-[#E7F8F2] hover:bg-[#D1FAE5]'
                : 'text-slate-400 bg-slate-100 hover:bg-slate-200'
            }`}
          >
            <Music className="w-3 h-3 lg:w-3.5 lg:h-3.5" />
            {!bgmEnabled && (
              <span
                aria-hidden="true"
                className="absolute w-3.5 h-[1.5px] bg-slate-500 rotate-45 rounded-full"
              />
            )}
          </button>

          <button
            type="button"
            onClick={handleToggleSfx}
            aria-label={soundEnabled ? mc.muteAria : mc.unmuteAria}
            title={soundEnabled ? mc.muteAria : mc.unmuteAria}
            className="w-6 h-6 lg:w-7 lg:h-7 rounded-lg flex items-center justify-center text-[#54656F] hover:bg-[#F0F2F5] hover:text-[#111B21] transition-colors cursor-pointer shrink-0"
          >
            {soundEnabled ? (
              <Volume2 className="w-3 h-3 lg:w-3.5 lg:h-3.5" />
            ) : (
              <VolumeX className="w-3 h-3 lg:w-3.5 lg:h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* MCGG Landscape Layout: Left Synergies + Enlarged 6x6 Board & Bench + Vertical 4-Player HP Column + Compact Right Panel */}
      <div className="flex-1 min-h-0 flex flex-col landscape:flex-row lg:flex-row gap-1 lg:gap-2 items-stretch">
        {/* Left/Center Main Stage: Slim Status Line + (Left Vertical Synergies | 6x6 Board & Bench | Vertical 4-Player HP) */}
        <div className="flex-1 min-w-0 min-h-0 flex flex-col gap-0.5 lg:gap-1">
          {/* Ultra-Compact Matchup / Notice Status Strip */}
          <div className="shrink-0 bg-white border border-[#E6ECE9] rounded-xl px-2 py-0.5 lg:px-2.5 lg:py-1 flex items-center justify-between gap-2 text-[9.5px] lg:text-[11px] leading-tight text-[#54656F]">
            {phase === 'BATTLE' || phase === 'ROUND_RESULT' ? (
              <>
                <span
                  className={`truncate font-bold flex items-center gap-1 ${
                    creepKind ? 'text-amber-700' : 'text-[#008069]'
                  }`}
                >
                  <SwordVectorIcon className="w-3 h-3 shrink-0" />
                  <span className="truncate">{activeMatchupText}</span>
                </span>
                {noticeText ? (
                  <span className="truncate text-right font-semibold text-[#008069] max-w-[48%]">
                    {noticeText}
                  </span>
                ) : (
                  <span className="sm:hidden shrink-0 font-semibold text-[#008069] tabular-nums">
                    GoGo: {goGoScheduleLabel}
                  </span>
                )}
              </>
            ) : (
              <>
                <span
                  className={`truncate font-medium ${
                    noticeText
                      ? 'text-[#008069] font-semibold'
                      : boardUnits.length > deployCap
                        ? 'text-amber-700 font-bold'
                        : creepKind
                          ? 'text-amber-700 font-bold'
                          : ''
                  }`}
                >
                  {noticeText ??
                    (boardUnits.length > deployCap
                      ? mc.noticeOverCapPrep
                          .replace('{cur}', String(boardUnits.length))
                          .replace('{max}', deployCapDisplay)
                      : creepKind === 'boss'
                        ? mc.creepBossPrepBanner.replace('{round}', String(round))
                        : creepKind === 'tower'
                          ? mc.creepTowerPrepBanner.replace('{round}', String(round))
                          : creepKind === 'mid_gold_hp'
                            ? mc.creepMidPrepBanner.replace('{round}', String(round))
                            : creepKind === 'normal'
                              ? mc.creepNormalPrepBanner.replace('{round}', String(round))
                              : mc.top2Banner
                                  .replace('{alive}', String(aliveParticipantsCount))
                                  .replace('{name}', nextOpponentBot?.name ?? '-'))}
                </span>
                <span className="sm:hidden shrink-0 ml-1.5 font-semibold text-[#008069] tabular-nums">
                  GoGo: {goGoScheduleLabel}
                </span>
              </>
            )}
          </div>

          {/* 3-Column Stage Body: Vertical Synergies on Left + Enlarged 6x6 Board & Bench + Vertical 4-Player HP Standings */}
          <div className="flex-1 min-h-0 flex flex-col landscape:flex-row lg:flex-row gap-1 lg:gap-1.5 items-stretch">
            {/* Vertical Left Synergy List */}
            <div className="shrink-0 landscape:w-[100px] sm:landscape:w-[114px] md:landscape:w-[130px] lg:w-[160px] bg-white border border-[#E6ECE9] rounded-xl p-1 lg:p-1.5 flex flex-col gap-1 min-h-0 landscape:overflow-y-auto lg:overflow-y-auto ssm-scroll">
              {synergies.length === 0 ? (
                <p className="text-[9px] lg:text-[10.5px] leading-snug text-[#667781] text-center my-auto px-0.5">
                  {mc.synergyHint}
                </p>
              ) : (
                <div className="flex flex-wrap landscape:flex-col lg:flex-col gap-1">
                  {synergies.map((syn) => (
                    <button
                      key={syn.id}
                      type="button"
                      onClick={() =>
                        setInspectedSynergyId((prev) => (prev === syn.id ? null : syn.id))
                      }
                      className={`inline-flex items-center justify-between gap-1 px-1.5 py-0.5 lg:px-2 lg:py-1 rounded-lg border text-[9px] lg:text-[10.5px] font-bold transition-colors cursor-pointer whitespace-nowrap landscape:w-full lg:w-full ${
                        syn.tier >= syn.maxCount
                          ? 'bg-amber-50 border-amber-300 text-amber-900'
                          : syn.tier > 0
                            ? 'bg-[#E7F8F2] border-[#008069]/35 text-[#005C4B]'
                            : 'bg-slate-50 border-slate-200 text-[#54656F]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1 min-w-0">
                        {syn.kind === 'faction' ? (
                          <FactionVectorIcon
                            factionId={syn.id.replace('f_', '') as FactionId}
                            size={11}
                            className="w-2.5 h-2.5 lg:w-3 lg:h-3 shrink-0"
                          />
                        ) : (
                          <RoleVectorIcon
                            roleId={syn.id.replace('r_', '') as RoleId}
                            size={11}
                            className="w-2.5 h-2.5 lg:w-3 lg:h-3 shrink-0"
                          />
                        )}
                        <span className="truncate">{syn.name}</span>
                      </span>
                      <span className="inline-flex items-center gap-0.5 tabular-nums shrink-0">
                        <span>
                          {syn.count}/{syn.maxCount}
                        </span>
                        {syn.tier >= syn.maxCount && <span aria-hidden="true">★</span>}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {inspectedSynergy && (
                <div className="mt-auto bg-[#F4FBF7] border border-[#008069]/25 rounded-lg p-1 lg:p-1.5 space-y-1">
                  <div className="flex items-center justify-between gap-1 leading-none">
                    <span className="text-[8.5px] lg:text-[10px] font-extrabold text-[#111B21] truncate">
                      {inspectedSynergy.name} ({inspectedSynergy.count}/{inspectedSynergy.maxCount})
                    </span>
                    <button
                      type="button"
                      onClick={() => setInspectedSynergyId(null)}
                      aria-label={mc.cancelBtn}
                      className="text-[10px] leading-none font-bold text-[#54656F] hover:text-[#111B21] px-0.5 cursor-pointer shrink-0"
                    >
                      ×
                    </button>
                  </div>

                  {inspectedSynergyHeroes.length > 0 && (
                    <div className="flex flex-wrap gap-0.5 lg:gap-1">
                      {inspectedSynergyHeroes.map((hero) => {
                        const onBoard = boardUnits.some((u) => u.heroId === hero.id);
                        const onBench =
                          !onBoard && benchUnits.some((u) => u.heroId === hero.id);
                        return (
                          <div
                            key={hero.id}
                            className={`inline-flex items-center gap-0.5 px-1 py-[1px] rounded border text-[7.5px] lg:text-[9px] font-bold leading-tight max-w-full ${
                              onBoard
                                ? 'bg-[#D1FAE5] border-[#008069]/55 text-[#005C4B]'
                                : onBench
                                  ? 'bg-amber-50 border-amber-300 text-amber-900'
                                  : 'bg-white border-slate-200 text-[#54656F]'
                            }`}
                          >
                            <MiniChessHeroVector
                              heroId={hero.id}
                              team={onBoard ? 'player' : 'neutral'}
                              size={12}
                              className="w-2.5 h-2.5 lg:w-3 lg:h-3 shrink-0"
                            />
                            <span className="truncate max-w-[44px] lg:max-w-[60px]">
                              {hero.name}
                            </span>
                            <span className="text-[7px] lg:text-[8px] font-extrabold text-amber-700 tabular-nums shrink-0">
                              {hero.cost}G
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <p className="text-[8px] lg:text-[9.5px] font-semibold text-[#005C4B] leading-snug">
                    [{inspectedSynergy.thresholds.join('/')}]{' '}
                    {inspectedSynergy.tier === 0
                      ? mc.synergyNeedMore
                          .replace(
                            '{n}',
                            String(
                              Math.max(
                                1,
                                (inspectedSynergy.nextThreshold ?? 2) - inspectedSynergy.count
                              )
                            )
                          )
                          .replace('{desc}', inspectedSynergy.activeText)
                      : inspectedSynergy.activeText}
                  </p>
                </div>
              )}
            </div>

            {/* Enlarged 6x6 Tactical Board + Horizontal 6-Slot Bench */}
            <div className="flex-1 min-w-0 min-h-0 flex flex-col justify-between gap-0.5 lg:gap-1">
              <div
                className={`relative flex-1 min-h-0 flex items-center justify-center rounded-xl pt-1 px-0.5 transition-colors duration-700 ${arenaTheme.stageTintClass}`}
              >
                <div
                  className={`relative w-full max-w-[min(100%,390px)] landscape:max-w-[min(100%,calc(100dvh-6.9rem),490px)] lg:max-w-[min(100%,calc(100dvh-9.5rem),540px)] mx-auto border rounded-xl p-1 lg:p-1.5 shadow-2xs transition-all duration-700 ${arenaTheme.boardFrameClass}`}
                >
                  {/* Decorative Dynamic Round Background Layer (Non-interactive, preserves unit & HP bar contrast) */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-xl overflow-hidden z-0"
                  >
                    <div
                      className={`absolute -top-6 -left-6 w-28 h-28 rounded-full blur-2xl transition-colors duration-700 ${arenaTheme.topGlowClass}`}
                    />
                    <div
                      className={`absolute -bottom-6 -right-6 w-32 h-32 rounded-full blur-2xl transition-colors duration-700 ${arenaTheme.bottomGlowClass}`}
                    />
                    <svg className="w-full h-full opacity-25" xmlns="http://www.w3.org/2000/svg">
                      <defs>
                        {arenaTheme.patternType === 'dots' && (
                          <pattern
                            id={`ssm-mc-pat-${arenaTheme.id}`}
                            width="16"
                            height="16"
                            patternUnits="userSpaceOnUse"
                          >
                            <circle cx="4" cy="4" r="1.2" fill={arenaTheme.patternStrokeHex} />
                            <circle cx="12" cy="12" r="1" fill={arenaTheme.patternStrokeHex} />
                          </pattern>
                        )}
                        {arenaTheme.patternType === 'grid' && (
                          <pattern
                            id={`ssm-mc-pat-${arenaTheme.id}`}
                            width="18"
                            height="18"
                            patternUnits="userSpaceOnUse"
                          >
                            <path
                              d="M 18 0 L 0 0 0 18"
                              fill="none"
                              stroke={arenaTheme.patternStrokeHex}
                              strokeWidth="0.7"
                            />
                          </pattern>
                        )}
                        {arenaTheme.patternType === 'diamond' && (
                          <pattern
                            id={`ssm-mc-pat-${arenaTheme.id}`}
                            width="18"
                            height="18"
                            patternUnits="userSpaceOnUse"
                          >
                            <path
                              d="M 9 1 L 17 9 L 9 17 L 1 9 Z"
                              fill="none"
                              stroke={arenaTheme.patternStrokeHex}
                              strokeWidth="0.65"
                            />
                          </pattern>
                        )}
                        {arenaTheme.patternType === 'waves' && (
                          <pattern
                            id={`ssm-mc-pat-${arenaTheme.id}`}
                            width="24"
                            height="12"
                            patternUnits="userSpaceOnUse"
                          >
                            <path
                              d="M 0 6 Q 6 1, 12 6 T 24 6"
                              fill="none"
                              stroke={arenaTheme.patternStrokeHex}
                              strokeWidth="0.75"
                            />
                          </pattern>
                        )}
                      </defs>
                      <rect
                        width="100%"
                        height="100%"
                        fill={`url(#ssm-mc-pat-${arenaTheme.id})`}
                      />
                    </svg>
                  </div>

                  {/* Subtle Corner Round Theme Indicator */}
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute -top-2 right-2 z-20 inline-flex items-center gap-1 px-1.5 py-[1px] rounded-md border text-[7.5px] lg:text-[9px] font-bold leading-tight shadow-2xs transition-colors duration-700 ${arenaTheme.badgeClass}`}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: arenaTheme.patternStrokeHex }}
                    />
                    <span className="truncate max-w-[130px] lg:max-w-[180px]">
                      R{round} · {arenaThemeName}
                    </span>
                  </div>

                  <div className="relative z-10 grid grid-cols-6 gap-0.5 sm:gap-1">
                    {Array.from({ length: BOARD_SIZE * BOARD_SIZE }).map((_, idx) => {
                      const row = Math.floor(idx / BOARD_SIZE);
                      const col = idx % BOARD_SIZE;
                      const isEnemyZone = row <= 2;
                      const isPlayerZone = row >= 3;

                      const activeBattleUnit =
                        phase === 'BATTLE' || phase === 'ROUND_RESULT'
                          ? battleUnits.find(
                              (u) => u.currentHp > 0 && u.row === row && u.col === col
                            ) ?? null
                          : null;

                      const prepPlayerUnit =
                        phase === 'PREP' || phase === 'GO_GO_CARD' || phase === 'CREEP_REWARD'
                          ? boardUnits.find((u) => u.row === row && u.col === col) ?? null
                          : null;

                      const prepTower =
                        !prepPlayerUnit &&
                        (phase === 'PREP' || phase === 'GO_GO_CARD' || phase === 'CREEP_REWARD')
                          ? placedTowers.find((t) => t.row === row && t.col === col) ?? null
                          : null;

                      const prepCreepUnit =
                        (phase === 'PREP' || phase === 'GO_GO_CARD' || phase === 'CREEP_REWARD') &&
                        creepKind
                          ? previewCreepUnits.find((u) => u.row === row && u.col === col) ?? null
                          : null;

                      const prepBotUnit =
                        (phase === 'PREP' || phase === 'GO_GO_CARD' || phase === 'CREEP_REWARD') &&
                        !creepKind
                          ? previewBotUnits.find((u) => u.row === row && u.col === col) ?? null
                          : null;

                      const prepBotTower =
                        !prepCreepUnit &&
                        !prepBotUnit &&
                        (phase === 'PREP' || phase === 'GO_GO_CARD' || phase === 'CREEP_REWARD') &&
                        !creepKind
                          ? placedBotTowers.find((t) => t.row === row && t.col === col) ?? null
                          : null;

                      const isSelected = Boolean(prepPlayerUnit && prepPlayerUnit.uid === selectedUid);
                      const isMergedPop = Boolean(
                        prepPlayerUnit && mergedHighlightUids.includes(prepPlayerUnit.uid)
                      );
                      const isDragSource = Boolean(
                        dragState?.active &&
                          ((dragState.kind === 'hero' &&
                            prepPlayerUnit &&
                            prepPlayerUnit.uid === dragState.unitUid) ||
                            (dragState.kind === 'tower' &&
                              prepTower &&
                              prepTower.tower.id === dragState.unitUid))
                      );
                      const isDragHoverTarget = Boolean(
                        dragState?.active &&
                          dragState.hoverTarget?.kind === 'board' &&
                          dragState.hoverTarget.row === row &&
                          dragState.hoverTarget.col === col
                      );
                      const isValidDragDropZone = Boolean(
                        dragState?.active &&
                          phase === 'PREP' &&
                          isPlayerZone &&
                          (dragState.kind === 'hero' || (!prepPlayerUnit && !prepTower))
                      );

                      const cellPopups = popups.filter((p) => p.row === row && p.col === col);

                      const battleDef = activeBattleUnit ? HERO_BY_ID[activeBattleUnit.heroId] : null;
                      const battleFactions = activeBattleUnit
                        ? activeBattleUnit.customFactions ?? (battleDef ? getHeroFactions(battleDef) : [])
                        : [];
                      const battleRoles = activeBattleUnit
                        ? activeBattleUnit.customRoles ?? (battleDef ? getHeroRoles(battleDef) : [])
                        : [];
                      const prepPlayerDef = prepPlayerUnit ? HERO_BY_ID[prepPlayerUnit.heroId] : null;
                      const prepBotDef = prepBotUnit ? HERO_BY_ID[prepBotUnit.heroId] : null;

                      return (
                        <button
                          key={`${row}-${col}`}
                          type="button"
                          disabled={phase !== 'PREP' || !isPlayerZone}
                          data-mc-drop-board={isPlayerZone ? '1' : undefined}
                          data-row={row}
                          data-col={col}
                          style={isPlayerZone && phase === 'PREP' ? { touchAction: 'none' } : undefined}
                          onPointerDown={(e) => {
                            if (phase !== 'PREP' || !isPlayerZone) return;
                            if (prepPlayerUnit) {
                              handleUnitPointerDown(e, prepPlayerUnit.uid, 'hero');
                            } else if (prepTower) {
                              handleUnitPointerDown(e, prepTower.tower.id, 'tower');
                            }
                          }}
                          onClick={() => handleBoardTileClick(row, col)}
                          className={`relative aspect-square rounded-lg border flex flex-col items-center justify-center transition-all select-none overflow-hidden ${
                            isDragHoverTarget
                              ? 'border-[#008069] ring-2 ring-[#008069] bg-[#A7F3D0] scale-[1.03]'
                              : isSelected
                                ? 'border-[#008069] ring-2 ring-[#008069]/60 bg-[#D1FAE5]'
                                : isValidDragDropZone
                                  ? 'border-[#008069]/60 bg-[#ECFDF5]'
                                  : isEnemyZone
                                    ? arenaTheme.enemyTileClass
                                    : `${arenaTheme.playerTileClass} cursor-pointer`
                          } ${row === 2 ? 'border-b-2 border-b-rose-300/80' : ''} ${
                            row === 3 ? 'border-t-2 border-t-[#008069]/45' : ''
                          } ${isDragSource ? 'opacity-35' : ''} ${
                            isPlayerZone && phase === 'PREP' ? 'touch-none' : ''
                          } disabled:cursor-default`}
                          aria-label={mc.tileAria
                            .replace('{row}', String(row + 1))
                            .replace('{col}', String(col + 1))}
                        >
                          {/* Zone Subtle Hint on Empty Corner Cells (Top 3 Enemy Rows vs Bottom 3 Player Rows) */}
                          {!activeBattleUnit &&
                            !prepPlayerUnit &&
                            !prepTower &&
                            !prepCreepUnit &&
                            !prepBotUnit &&
                            !prepBotTower &&
                            row === 0 &&
                            col === 0 && (
                              <span className="text-[6.5px] md:text-[8.5px] font-bold text-rose-500/85">
                                {creepKind
                                  ? 'PvE'
                                  : nextOpponentBot?.isHuman
                                    ? mc.enemyZoneFriend
                                    : mc.zoneBot}
                              </span>
                            )}
                          {!activeBattleUnit &&
                            !prepPlayerUnit &&
                            !prepTower &&
                            !prepCreepUnit &&
                            !prepBotUnit &&
                            !prepBotTower &&
                            row === 3 &&
                            col === 0 && (
                              <span className="text-[6.5px] md:text-[8.5px] font-bold text-[#008069]/75">
                                {mc.zonePlayer}
                              </span>
                            )}

                          {/* Battle Unit Rendering (Alive Units Only: Uniform Thin Green/Red HP Line on Mobile & Laptop) */}
                          {activeBattleUnit && (
                            <div
                              className={`relative w-full h-full flex flex-col items-center justify-center gap-[1px] pt-0.5 pb-[6px] px-0.5 ${
                                activeBattleUnit.isHitFlash ? 'ssm-mc-hit-shake' : ''
                              }`}
                            >
                              <span
                                className={`absolute top-[1px] left-[2px] text-[6px] lg:text-[8px] font-black leading-none z-10 ${
                                  activeBattleUnit.isBoss
                                    ? 'text-red-600'
                                    : activeBattleUnit.specialKind === 'archer_tower'
                                      ? activeBattleUnit.team === 'bot'
                                        ? 'text-rose-700'
                                        : 'text-amber-600'
                                      : activeBattleUnit.isSummonedMinion
                                        ? activeBattleUnit.star >= 2
                                          ? 'text-violet-700'
                                          : 'text-purple-600'
                                        : activeBattleUnit.star === 3
                                          ? 'text-amber-500'
                                          : activeBattleUnit.star === 2
                                            ? 'text-sky-600'
                                            : 'text-[#54656F]'
                                }`}
                              >
                                {activeBattleUnit.isBoss
                                  ? 'BOSS'
                                  : activeBattleUnit.specialKind === 'archer_tower'
                                    ? 'TWR'
                                    : renderStarsText(activeBattleUnit.star)}
                              </span>
                              {activeBattleUnit.specialKind ? (
                                <SpecialUnitVector
                                  kind={activeBattleUnit.specialKind}
                                  team={activeBattleUnit.team}
                                  size={24}
                                  className="relative z-[16] mt-0.5 w-4 h-4 md:w-5 md:h-5 lg:w-6 lg:h-6 xl:w-7 xl:h-7 shrink-0"
                                />
                              ) : (
                                <MiniChessHeroVector
                                  heroId={activeBattleUnit.heroId}
                                  team={activeBattleUnit.team}
                                  size={24}
                                  className="relative z-[16] mt-0.5 w-4 h-4 md:w-5 md:h-5 lg:w-6 lg:h-6 xl:w-7 xl:h-7 shrink-0"
                                />
                              )}
                              <div className="relative z-[16] flex items-center justify-center gap-0.5 leading-none shrink-0">
                                {battleFactions.map((fid) => (
                                  <FactionVectorIcon
                                    key={fid}
                                    factionId={fid}
                                    size={9}
                                    className="w-2 h-2 lg:w-2.5 lg:h-2.5"
                                  />
                                ))}
                                {battleRoles.map((rid) => (
                                  <RoleVectorIcon
                                    key={rid}
                                    roleId={rid}
                                    size={9}
                                    className="w-2 h-2 lg:w-2.5 lg:h-2.5"
                                  />
                                ))}
                              </div>
                              {/* Uniform Thin HP Line (Green = Player, Red = Enemy/Creep; visible & unclipped on all screens, cleared when HP <= 0) */}
                              <div className="pointer-events-none absolute bottom-[2px] inset-x-[3px] z-20 flex flex-col gap-[1px]">
                                {activeBattleUnit.shield > 0 && activeBattleUnit.currentHp > 0 && (
                                  <div className="h-[1.5px] w-full bg-slate-900/15 rounded-full overflow-hidden">
                                    <div
                                      className="h-full bg-sky-400 transition-[width] duration-150"
                                      style={{
                                        width: `${Math.min(
                                          100,
                                          Math.round((activeBattleUnit.shield / activeBattleUnit.maxHp) * 100)
                                        )}%`,
                                      }}
                                    />
                                  </div>
                                )}
                                <div className="h-[2.5px] w-full bg-slate-900/15 rounded-full overflow-hidden">
                                  <div
                                    className={`h-full transition-[width] duration-150 ${
                                      activeBattleUnit.team === 'player'
                                        ? 'bg-emerald-500'
                                        : 'bg-red-500'
                                    }`}
                                    style={{
                                      width: `${Math.max(
                                        0,
                                        Math.min(
                                          100,
                                          Math.round(
                                            (activeBattleUnit.currentHp / activeBattleUnit.maxHp) * 100
                                          )
                                        )
                                      )}%`,
                                    }}
                                  />
                                </div>
                              </div>
                            </div>
                          )}

                      {/* Prep Player Unit Rendering */}
                      {prepPlayerUnit && prepPlayerDef && (
                        <div
                          className={`relative w-full h-full flex flex-col items-center justify-between py-0.5 px-0.5 ${
                            isMergedPop ? 'ssm-mc-merge-pop' : ''
                          }`}
                        >
                          <span
                            className={`absolute top-[1px] left-[2px] text-[6px] lg:text-[8.5px] font-black leading-none z-10 ${
                              prepPlayerUnit.star === 3
                                ? 'text-amber-500'
                                : prepPlayerUnit.star === 2
                                  ? 'text-sky-600'
                                  : 'text-[#005C4B]'
                            }`}
                          >
                            {renderStarsText(prepPlayerUnit.star)}
                          </span>
                          <MiniChessHeroVector
                            heroId={prepPlayerUnit.heroId}
                            team="player"
                            size={24}
                            className="mt-0.5 w-4 h-4 sm:w-5 sm:h-5 lg:w-7 lg:h-7 xl:w-9 xl:h-9"
                          />
                          <div className="flex items-center justify-center gap-0.5 leading-none">
                            {getHeroFactions(prepPlayerDef).map((fid) => (
                              <FactionVectorIcon
                                key={fid}
                                factionId={fid}
                                size={9}
                                className="w-2 h-2 lg:w-2.5 lg:h-2.5"
                              />
                            ))}
                            {getHeroRoles(prepPlayerDef).map((rid) => (
                              <RoleVectorIcon
                                key={rid}
                                roleId={rid}
                                size={9}
                                className="w-2 h-2 lg:w-2.5 lg:h-2.5"
                              />
                            ))}
                          </div>
                          <span className="text-[6.5px] lg:text-[9px] font-bold text-[#111B21] leading-none truncate max-w-full">
                            {prepPlayerDef.name}
                          </span>
                        </div>
                      )}

                      {/* Prep Player Archer Tower (Draggable to any empty green tile) */}
                      {prepTower && (
                        <div className="relative w-full h-full flex flex-col items-center justify-between py-0.5 px-0.5 bg-amber-50/50">
                          <span className="absolute top-[1px] left-[2px] text-[6px] lg:text-[8.5px] font-black text-amber-700 leading-none z-10">
                            TWR
                          </span>
                          <SpecialUnitVector
                            kind="archer_tower"
                            team="player"
                            size={24}
                            className="mt-0.5 w-4 h-4 sm:w-5 sm:h-5 lg:w-7 lg:h-7 xl:w-9 xl:h-9"
                          />
                          <div className="flex items-center justify-center gap-0.5 leading-none">
                            <FactionVectorIcon
                              factionId={prepTower.tower.faction}
                              size={9}
                              className="w-2 h-2 lg:w-2.5 lg:h-2.5"
                            />
                            <RoleVectorIcon
                              roleId={prepTower.tower.role}
                              size={9}
                              className="w-2 h-2 lg:w-2.5 lg:h-2.5"
                            />
                          </div>
                          <span className="text-[6px] lg:text-[8.5px] font-bold text-amber-900 leading-none truncate max-w-full">
                            {mc.towerShortLabel}
                          </span>
                        </div>
                      )}

                      {/* Prep Creep Preview Rendering */}
                      {prepCreepUnit && prepCreepUnit.specialKind && (
                        <div className="relative w-full h-full flex flex-col items-center justify-between py-0.5 px-0.5 opacity-90">
                          <span
                            className={`absolute top-[1px] left-[2px] text-[6px] lg:text-[8.5px] font-black leading-none z-10 ${
                              prepCreepUnit.isBoss ? 'text-red-600' : 'text-amber-700'
                            }`}
                          >
                            {prepCreepUnit.isBoss ? 'BOSS' : 'PvE'}
                          </span>
                          <SpecialUnitVector
                            kind={prepCreepUnit.specialKind}
                            team="bot"
                            size={24}
                            className="mt-0.5 w-4 h-4 sm:w-5 sm:h-5 lg:w-7 lg:h-7 xl:w-9 xl:h-9"
                          />
                          <span className="text-[6px] lg:text-[8.5px] font-bold text-rose-900 leading-none truncate max-w-full">
                            {prepCreepUnit.customName}
                          </span>
                        </div>
                      )}

                      {/* Prep Bot Archer Tower Backline Preview */}
                      {prepBotTower && (
                        <div className="relative w-full h-full flex flex-col items-center justify-between py-0.5 px-0.5 bg-rose-50/70 opacity-85">
                          <span className="absolute top-[1px] left-[2px] text-[6px] lg:text-[8.5px] font-black text-rose-700 leading-none z-10">
                            TWR
                          </span>
                          <SpecialUnitVector
                            kind="archer_tower"
                            team="bot"
                            size={24}
                            className="mt-0.5 w-4 h-4 sm:w-5 sm:h-5 lg:w-7 lg:h-7 xl:w-9 xl:h-9"
                          />
                          <div className="flex items-center justify-center gap-0.5 leading-none">
                            <FactionVectorIcon
                              factionId={prepBotTower.tower.faction}
                              size={9}
                              className="w-2 h-2 lg:w-2.5 lg:h-2.5"
                            />
                            <RoleVectorIcon
                              roleId={prepBotTower.tower.role}
                              size={9}
                              className="w-2 h-2 lg:w-2.5 lg:h-2.5"
                            />
                          </div>
                          <span className="text-[6px] lg:text-[8.5px] font-bold text-rose-900 leading-none truncate max-w-full">
                            {mc.towerShortLabel}
                          </span>
                        </div>
                      )}

                      {/* Prep Bot Preview Rendering */}
                      {prepBotUnit && prepBotDef && (
                        <div className="relative w-full h-full flex flex-col items-center justify-between py-0.5 px-0.5 opacity-85">
                          <span
                            className={`absolute top-[1px] left-[2px] text-[6px] lg:text-[8.5px] font-black leading-none z-10 ${
                              prepBotUnit.star === 3
                                ? 'text-amber-500'
                                : prepBotUnit.star === 2
                                  ? 'text-sky-600'
                                  : 'text-rose-700'
                            }`}
                          >
                            {renderStarsText(prepBotUnit.star)}
                          </span>
                          <MiniChessHeroVector
                            heroId={prepBotUnit.heroId}
                            team="bot"
                            size={24}
                            className="mt-0.5 w-4 h-4 sm:w-5 sm:h-5 lg:w-7 lg:h-7 xl:w-9 xl:h-9"
                          />
                          <div className="flex items-center justify-center gap-0.5 leading-none">
                            {getHeroFactions(prepBotDef).map((fid) => (
                              <FactionVectorIcon
                                key={fid}
                                factionId={fid}
                                size={9}
                                className="w-2 h-2 lg:w-2.5 lg:h-2.5"
                              />
                            ))}
                            {getHeroRoles(prepBotDef).map((rid) => (
                              <RoleVectorIcon
                                key={rid}
                                roleId={rid}
                                size={9}
                                className="w-2 h-2 lg:w-2.5 lg:h-2.5"
                              />
                            ))}
                          </div>
                          <span className="text-[6px] lg:text-[8.5px] font-bold text-rose-900 leading-none truncate max-w-full">
                            {prepBotDef.name}
                          </span>
                        </div>
                      )}

                      {/* Floating Damage / Heal / Dodge / Arcane Popups */}
                      {cellPopups.map((pop) => (
                        <span
                          key={pop.id}
                          className={`ssm-mc-float-up pointer-events-none absolute -top-1 left-1/2 z-20 text-[9px] md:text-xs font-black whitespace-nowrap drop-shadow-xs ${
                            pop.tone === 'heal'
                              ? 'text-emerald-600'
                              : pop.tone === 'crit'
                                ? 'text-amber-500'
                                : pop.tone === 'arcane'
                                  ? 'text-violet-600'
                                  : pop.tone === 'shield'
                                    ? 'text-sky-600'
                                    : pop.tone === 'dodge'
                                      ? 'text-slate-600'
                                      : 'text-red-600'
                          }`}
                        >
                          {pop.text}
                        </span>
                      ))}
                    </button>
                  );
                })}

                {/* Minimalist Low-Opacity Combat Visual Effects (Thin Lines, Skill Rings, & 2-Mage AoE Ripples; No Screen Shake) */}
                {(phase === 'BATTLE' || phase === 'ROUND_RESULT') &&
                  combatEffects.length > 0 && (
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 600 600"
                      preserveAspectRatio="none"
                      className="pointer-events-none absolute inset-0 w-full h-full z-[12] overflow-visible"
                    >
                      {combatEffects.map((fx) => {
                        const sx = fx.fromCol * 100 + 50;
                        const sy = fx.fromRow * 100 + 50;
                        const tx = fx.toCol * 100 + 50;
                        const ty = fx.toRow * 100 + 50;

                        return (
                          <g key={fx.id}>
                            <line
                              x1={sx}
                              y1={sy}
                              x2={tx}
                              y2={ty}
                              stroke={fx.accentHex}
                              strokeWidth={fx.kind === 'basic' ? 2.2 : 2.8}
                              strokeOpacity={fx.kind === 'basic' ? 0.42 : 0.46}
                              strokeLinecap="round"
                              strokeDasharray={fx.kind === 'skill' ? '7 4' : undefined}
                              className="ssm-mc-fx-line"
                            />
                            {fx.kind === 'basic' && (
                              <circle
                                cx={tx}
                                cy={ty}
                                r={18}
                                fill="none"
                                stroke={fx.accentHex}
                                strokeWidth={1.6}
                                strokeOpacity={0.38}
                                className="ssm-mc-fx-ring"
                              />
                            )}
                            {(fx.kind === 'skill' || fx.kind === 'aoe_splash') && (
                              <circle
                                cx={sx}
                                cy={sy}
                                r={34}
                                fill="none"
                                stroke={fx.accentHex}
                                strokeWidth={2}
                                strokeOpacity={0.44}
                                className="ssm-mc-fx-ring"
                              />
                            )}
                            {fx.kind === 'skill' && (
                              <circle
                                cx={tx}
                                cy={ty}
                                r={24}
                                fill="none"
                                stroke={fx.accentHex}
                                strokeWidth={1.8}
                                strokeOpacity={0.4}
                                className="ssm-mc-fx-ring"
                              />
                            )}
                            {fx.kind === 'aoe_splash' && (
                              <circle
                                cx={tx}
                                cy={ty}
                                r={126}
                                fill={fx.accentHex}
                                fillOpacity={0.07}
                                stroke={fx.accentHex}
                                strokeWidth={2.4}
                                strokeOpacity={0.42}
                                className="ssm-mc-fx-aoe-ripple"
                              />
                            )}
                          </g>
                        );
                      })}
                    </svg>
                  )}
              </div>

              {/* Round Result Quick Banner */}
              {phase === 'ROUND_RESULT' && roundSummary && (
                <div className="absolute inset-x-2 top-1/2 -translate-y-1/2 z-20 rounded-xl bg-white/95 border-2 border-[#008069]/30 shadow-lg p-3 text-center space-y-0.5">
                  <p
                    className={`font-display text-xs md:text-sm font-extrabold ${
                      roundSummary.won ? 'text-[#008069]' : 'text-red-600'
                    }`}
                  >
                    {roundSummary.won
                      ? mc.roundWon.replace('{name}', roundSummary.opponentName)
                      : mc.roundLost
                          .replace('{name}', roundSummary.opponentName)
                          .replace('{hp}', String(roundSummary.hpDelta))}
                  </p>
                  <p className="text-[10.5px] md:text-xs font-semibold text-[#54656F] tabular-nums">
                    {roundSummary.interestEarned && roundSummary.interestEarned > 0
                      ? mc.roundNextHintWithInterest
                          .replace('{gold}', String(roundSummary.goldEarned))
                          .replace(
                            '{base}',
                            String(
                              roundSummary.baseGoldEarned ??
                                roundSummary.goldEarned -
                                  roundSummary.interestEarned -
                                  (roundSummary.commanderGoldEarned ?? 0)
                            )
                          )
                          .replace('{interest}', String(roundSummary.interestEarned))
                      : mc.roundNextHint.replace('{gold}', String(roundSummary.goldEarned))}
                    {roundSummary.commanderGoldEarned && roundSummary.commanderGoldEarned > 0
                      ? ` · ${mc.roundGoldCommanderNote.replace(
                          '{cmd}',
                          String(roundSummary.commanderGoldEarned)
                        )}`
                      : ''}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Horizontal 6-Slot Bench Directly Underneath the Arena Board (MCGG-Style) */}
          <div className="shrink-0 grid grid-cols-6 gap-1">
            {Array.from({ length: BENCH_CAPACITY }).map((_, bIdx) => {
              const unit = benchUnits.find((u) => u.benchIndex === bIdx) ?? null;
              const isSelected = Boolean(unit && unit.uid === selectedUid);
              const isMergedPop = Boolean(unit && mergedHighlightUids.includes(unit.uid));
              const isDragSource = Boolean(
                dragState?.active &&
                  dragState.kind === 'hero' &&
                  unit &&
                  unit.uid === dragState.unitUid
              );
              const isBenchDropTarget = Boolean(
                dragState?.active &&
                  dragState.kind === 'hero' &&
                  dragState.hoverTarget?.kind === 'bench' &&
                  dragState.hoverTarget.index === bIdx
              );
              const isValidBenchDrop = Boolean(
                dragState?.active && dragState.kind === 'hero' && canInteractBenchAndShop
              );
              const def = unit ? HERO_BY_ID[unit.heroId] : null;
              const isBenchSlotDisabled = !canInteractBenchAndShop;

              return (
                <button
                  key={bIdx}
                  type="button"
                  disabled={isBenchSlotDisabled}
                  data-mc-drop-bench="1"
                  data-bench-index={bIdx}
                  style={canInteractBenchAndShop ? { touchAction: 'none' } : undefined}
                  onPointerDown={(e) => {
                    if (canInteractBenchAndShop && unit) {
                      handleUnitPointerDown(e, unit.uid, 'hero');
                    }
                  }}
                  onClick={() => handleBenchSlotClick(bIdx)}
                  className={`min-h-[34px] landscape:min-h-[34px] lg:min-h-[52px] rounded-lg border px-0.5 py-0.5 flex flex-col items-center justify-center transition-all select-none cursor-pointer disabled:opacity-65 disabled:cursor-not-allowed overflow-hidden ${
                    isBenchDropTarget
                      ? 'bg-[#A7F3D0] border-[#008069] ring-2 ring-[#008069] scale-[1.03]'
                      : isSelected
                        ? 'bg-[#D1FAE5] border-[#008069] ring-2 ring-[#008069]/45'
                        : isValidBenchDrop
                          ? 'bg-[#F4FBF7] border-[#008069]/55'
                          : unit
                            ? 'bg-white border-[#D8E3DF] hover:border-[#008069]/50'
                            : 'bg-slate-50/85 border-dashed border-slate-300 hover:border-[#008069]/40'
                  } ${isDragSource ? 'opacity-35' : ''} ${
                    canInteractBenchAndShop ? 'touch-none' : ''
                  } ${isMergedPop ? 'ssm-mc-merge-pop' : ''}`}
                >
                  {unit && def ? (
                    <>
                      <span
                        className={`text-[6.5px] lg:text-[8.5px] font-black leading-none ${
                          unit.star === 3
                            ? 'text-amber-500'
                            : unit.star === 2
                              ? 'text-sky-600'
                              : 'text-[#005C4B]'
                        }`}
                      >
                        {renderStarsText(unit.star)}
                      </span>
                      <MiniChessHeroVector
                        heroId={unit.heroId}
                        team="player"
                        size={24}
                        className="w-4 h-4 sm:w-5 sm:h-5 lg:w-7 lg:h-7"
                      />
                      <div className="flex items-center justify-center gap-0.5 leading-none">
                        {getHeroFactions(def).map((fid) => (
                          <FactionVectorIcon
                            key={fid}
                            factionId={fid}
                            size={8}
                            className="w-2 h-2 lg:w-2.5 lg:h-2.5"
                          />
                        ))}
                        {getHeroRoles(def).map((rid) => (
                          <RoleVectorIcon
                            key={rid}
                            roleId={rid}
                            size={8}
                            className="w-2 h-2 lg:w-2.5 lg:h-2.5"
                          />
                        ))}
                      </div>
                      <span className="text-[6.5px] lg:text-[9px] font-bold text-[#111B21] leading-none truncate max-w-full">
                        {def.name}
                      </span>
                    </>
                  ) : (
                    <span className="text-[8px] lg:text-[10px] font-medium text-[#8696A0] truncate max-w-full">
                      {bIdx + 1}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
            </div>

            {/* Compact Vertical 4-Player HP Column (Right Side of 6x6 Board) */}
            <div className="shrink-0 grid grid-cols-4 landscape:flex landscape:flex-col lg:flex lg:flex-col gap-1 landscape:w-[82px] sm:landscape:w-[94px] md:landscape:w-[106px] lg:w-[122px] landscape:justify-start">
              {participants.map((p) => {
                const isCurrentOpponent =
                  !p.isPlayer && nextOpponentBot?.id === p.id && !p.eliminated;
                const hpPct = Math.max(0, Math.min(100, Math.round((p.hp / p.maxHp) * 100)));
                return (
                  <div
                    key={p.id}
                    className={`rounded-lg border px-1.5 py-0.5 landscape:py-1 lg:px-2 lg:py-1.5 flex items-center gap-1 min-w-0 bg-white ${
                      p.eliminated
                        ? 'border-slate-200 opacity-60'
                        : isCurrentOpponent
                          ? 'border-red-300 bg-red-50/50'
                          : p.isPlayer
                            ? 'border-[#008069]/45'
                            : 'border-[#E6ECE9]'
                    }`}
                  >
                    <ParticipantVectorAvatar
                      heroId={p.avatarHero}
                      accentHex={p.accentHex}
                      isPlayer={p.isPlayer}
                      eliminated={p.eliminated}
                      size={18}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-0.5 leading-none">
                        <span className="text-[8.5px] lg:text-[10.5px] font-bold text-[#111B21] truncate">
                          {p.isPlayer ? mc.you : p.name.replace('Bot ', '')}
                        </span>
                        <span className="text-[8.5px] lg:text-[10.5px] font-extrabold tabular-nums text-[#54656F] shrink-0">
                          {p.eliminated ? 'KO' : p.hp}
                        </span>
                      </div>
                      <div className="h-[3px] w-full bg-slate-100 rounded-full overflow-hidden mt-1">
                        <div
                          className={`h-full transition-[width] duration-200 ${
                            p.isPlayer ? 'bg-[#008069]' : 'bg-red-500'
                          }`}
                          style={{ width: `${hpPct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Panel: Commander + Buffs + Compact Hero Inspector + Controls + 2x2 Shop (Fits 100dvh without scroll) */}
        <div className="shrink-0 w-full landscape:w-[228px] sm:landscape:w-[244px] md:landscape:w-[280px] lg:w-[372px] flex flex-col gap-1 lg:gap-1.5 min-w-0 min-h-0 landscape:overflow-y-auto lg:overflow-y-auto ssm-scroll pr-0.5">
          {/* Active Commander Badge Card */}
          <div
            className={`shrink-0 rounded-xl border px-1.5 py-0.5 lg:px-2 lg:py-1 flex items-center gap-1.5 min-w-0 ${
              isLovelyExpired
                ? 'bg-slate-100/90 border-slate-300'
                : `${activeCommander.bgTintClass} ${activeCommander.borderTintClass}`
            }`}
            title={
              isLovelyExpired
                ? mc.lovelyExpiredDesc
                : language === 'en'
                  ? activeCommander.detailDescEn
                  : activeCommander.detailDesc
            }
          >
            <CommanderVectorIcon commanderId={commanderId} size={20} className="w-5 h-5 lg:w-6 lg:h-6 shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1 leading-none">
                <span className={`text-[9px] lg:text-[11px] font-extrabold truncate ${
                  isLovelyExpired ? 'text-slate-600' : 'text-[#111B21]'
                }`}>
                  {mc.commanderActiveLabel}: {activeCommander.name}
                </span>
                {commanderId === 'lovely' ? (
                  <span
                    className={`text-[7px] lg:text-[9px] font-bold shrink-0 px-1 py-[1px] rounded border leading-none ${
                      isLovelyExpired
                        ? 'bg-slate-200/80 border-slate-300 text-slate-600'
                        : 'bg-pink-100 border-pink-300 text-pink-700'
                    }`}
                  >
                    {isLovelyExpired ? mc.lovelyExpiredBadge : mc.lovelyActiveBadge}
                  </span>
                ) : (
                  <span
                    className={`text-[7.5px] lg:text-[9.5px] font-bold shrink-0 ${activeCommander.textAccentClass}`}
                  >
                    {language === 'en'
                      ? activeCommander.skillNameEn
                      : activeCommander.skillName}
                  </span>
                )}
              </div>
              <p className={`text-[8px] lg:text-[10px] font-semibold truncate leading-tight mt-0.5 ${
                isLovelyExpired ? 'text-slate-500' : 'text-[#54656F]'
              }`}>
                {isLovelyExpired
                  ? mc.lovelyExpiredDesc
                  : language === 'en'
                    ? activeCommander.shortDescEn
                    : activeCommander.shortDesc}
              </p>
            </div>
          </div>

          {/* Active Creep Buffs / Tower Badges + Compact Selected Unit Inspector */}
          {(teamCreepBuffs.atkPct > 0 ||
            teamCreepBuffs.hpPct > 0 ||
            teamCreepBuffs.atkSpeedPct > 0 ||
            summonedTowers.length > 0 ||
            (selectedUnit &&
              (phase === 'PREP' ||
                (phase === 'BATTLE' && selectedUnit.location === 'bench')))) && (
            <div className="shrink-0 space-y-1">
              {(teamCreepBuffs.atkPct > 0 ||
                teamCreepBuffs.hpPct > 0 ||
                teamCreepBuffs.atkSpeedPct > 0 ||
                summonedTowers.length > 0) && (
                <div className="flex items-center gap-1 flex-wrap text-[8px] lg:text-[10px] font-bold leading-none">
                  {teamCreepBuffs.atkPct > 0 && (
                    <span className="px-1 py-0.5 rounded bg-rose-50 border border-rose-200 text-rose-700">
                      +{Math.round(teamCreepBuffs.atkPct * 100)}% ATK
                    </span>
                  )}
                  {teamCreepBuffs.hpPct > 0 && (
                    <span className="px-1 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700">
                      +{Math.round(teamCreepBuffs.hpPct * 100)}% HP
                    </span>
                  )}
                  {teamCreepBuffs.atkSpeedPct > 0 && (
                    <span className="px-1 py-0.5 rounded bg-sky-50 border border-sky-200 text-sky-700">
                      +{Math.round(teamCreepBuffs.atkSpeedPct * 100)}% SPD
                    </span>
                  )}
                  {summonedTowers.map((tw) => (
                    <span
                      key={tw.id}
                      className="inline-flex items-center gap-1 px-1 py-0.5 rounded bg-amber-50 border border-amber-300 text-amber-900"
                    >
                      <FactionVectorIcon factionId={tw.faction} size={9} />
                      <RoleVectorIcon roleId={tw.role} size={9} />
                      <span>{mc.towerBadgeLabel}</span>
                    </span>
                  ))}
                </div>
              )}

              {/* Selected Unit Inspector (PREP: all owned units · BATTLE: bench units only with Sell option) */}
              {selectedUnit &&
                (phase === 'PREP' ||
                  (phase === 'BATTLE' && selectedUnit.location === 'bench')) && (
                <div className="bg-white border border-[#008069]/35 rounded-xl px-1.5 py-1 lg:px-2.5 lg:py-1.5">
                  {(() => {
                    const def = HERO_BY_ID[selectedUnit.heroId];
                    const heroFactions = getHeroFactions(def);
                    const heroRoles = getHeroRoles(def);
                    const stats = previewUnitCombatStats(
                      selectedUnit,
                      boardActiveCounts.factions,
                      boardActiveCounts.roles,
                      buffs,
                      teamCreepBuffs,
                      commanderId
                    );
                    const sellVal = getUnitSellValue(selectedUnit);
                    const windCount = boardActiveCounts.factions.bayu_angin ?? 0;
                    const windReduction =
                      heroHasFaction(def, 'bayu_angin') && windCount >= 2 ? 1 : 0;
                    const effCd = Math.max(1, def.attackCooldownTicks - windReduction);
                    const atkPerSec = (
                      (1000 / (effCd * BATTLE_TICK_MS)) *
                      (1 + teamCreepBuffs.atkSpeedPct + commanderEffects.atkSpeedPct)
                    ).toFixed(1);
                    const defenderCount = boardActiveCounts.roles.defender ?? 0;
                    const dmgRedPct =
                      defenderCount >= 4
                        ? 25
                        : defenderCount >= 2 && heroHasRole(def, 'defender')
                          ? 12
                          : 0;
                    const defLabel =
                      dmgRedPct > 0
                        ? stats.shield > 0
                          ? `${stats.shield}/-${dmgRedPct}%`
                          : `-${dmgRedPct}%`
                        : String(stats.shield);

                    return (
                      <div className="space-y-0.5">
                        <div className="flex items-center justify-between gap-1 min-w-0">
                          <div className="flex items-center gap-1 min-w-0 flex-1">
                            <MiniChessHeroVector
                              heroId={selectedUnit.heroId}
                              team="player"
                              size={22}
                              className="w-5 h-5 lg:w-7 lg:h-7 shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-0.5 flex-wrap leading-none">
                                <p className="text-[9.5px] lg:text-xs font-bold text-[#111B21] truncate">
                                  {def.name} {renderStarsText(selectedUnit.star)}
                                </p>
                                <span className="text-[7.5px] lg:text-[8.5px] font-extrabold text-amber-700 bg-amber-50 border border-amber-200 rounded px-0.5 leading-tight shrink-0">
                                  {def.cost}G
                                </span>
                                <div className="flex items-center gap-0.5 shrink-0">
                                  {heroFactions.map((fid) => (
                                    <FactionVectorIcon
                                      key={fid}
                                      factionId={fid}
                                      size={9}
                                      className="w-2 h-2 lg:w-2.5 lg:h-2.5"
                                    />
                                  ))}
                                  {heroRoles.map((rid) => (
                                    <RoleVectorIcon
                                      key={rid}
                                      roleId={rid}
                                      size={9}
                                      className="w-2 h-2 lg:w-2.5 lg:h-2.5"
                                    />
                                  ))}
                                </div>
                              </div>
                              <p className="text-[8px] lg:text-[10px] font-bold text-[#008069] tabular-nums leading-tight truncate mt-0.5">
                                HP {stats.maxHp} · ATK {stats.atk} · DEF {defLabel} · SPD {atkPerSec}/s
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-0.5 lg:gap-1 shrink-0">
                            {phase === 'PREP' && (
                              <button
                                type="button"
                                onClick={handleToggleDeploySelected}
                                className="px-1 py-0.5 lg:px-1.5 lg:py-1 rounded-md lg:rounded-lg border border-[#D1D7DB] bg-[#F8FAFB] hover:bg-[#E7F8F2] text-[8.5px] lg:text-[11px] font-bold text-[#111B21] cursor-pointer whitespace-nowrap leading-none"
                              >
                                {selectedUnit.location === 'board' ? mc.toBench : mc.toBoard}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={handleSellSelected}
                              className="px-1 py-0.5 lg:px-1.5 lg:py-1 rounded-md lg:rounded-lg bg-amber-50 border border-amber-300 hover:bg-amber-100 text-[8.5px] lg:text-[11px] font-bold text-amber-900 cursor-pointer whitespace-nowrap leading-none"
                            >
                              {mc.sellBtn.replace('{val}', String(sellVal))}
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelectedUid(null)}
                              className="px-1 py-0.5 lg:px-1.5 lg:py-1 rounded-md lg:rounded-lg border border-slate-200 hover:bg-slate-100 text-[9px] lg:text-[11px] font-semibold text-[#54656F] cursor-pointer leading-none"
                            >
                              ×
                            </button>
                          </div>
                        </div>

                        <div className="space-y-[1px] text-[7.5px] lg:text-[9.5px] leading-tight text-[#54656F]">
                          <p className="truncate">
                            <span className="font-bold text-[#111B21]">
                              {mc.basicAtkLabel}:
                            </span>{' '}
                            {language === 'en'
                              ? def.combatKit.basicNameEn
                              : def.combatKit.basicName}{' '}
                            ({language === 'en'
                              ? def.combatKit.basicDescEn
                              : def.combatKit.basicDesc})
                          </p>
                          <p className="truncate flex items-center gap-1">
                            <span className="font-bold text-violet-700 shrink-0">
                              {mc.skillLabel}:
                            </span>
                            <span className="truncate">
                              {language === 'en'
                                ? def.combatKit.nameEn
                                : def.combatKit.name}{' '}
                              —{' '}
                              {language === 'en'
                                ? def.combatKit.skillDescEn
                                : def.combatKit.skillDesc}
                            </span>
                            {def.combatKit.isAoe && (
                              <span className="shrink-0 px-1 py-[0.5px] rounded bg-violet-100 border border-violet-300 text-violet-800 text-[6.5px] lg:text-[8px] font-black leading-none">
                                {mc.aoeTag}
                              </span>
                            )}
                          </p>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          )}

          {/* Bottom Block: Gold + Action Controls Row + Shop Odds + 2x2 Shop Grid */}
          <div className="shrink-0 mt-auto flex flex-col gap-1 lg:gap-1.5">
            <div className="flex flex-wrap items-center gap-1 lg:gap-1.5">
              <div
                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 lg:px-2.5 lg:py-1 rounded-xl bg-amber-50 border border-amber-300 text-amber-800 text-[9.5px] lg:text-xs font-extrabold tabular-nums shrink-0 min-h-[26px] lg:min-h-[36px]"
                aria-label={`Gold ${gold}`}
                title={mc.goldInterestTooltip.replace(
                  '{interest}',
                  String(calculateGoldInterest(gold))
                )}
              >
                <CoinVectorIcon className="w-2.5 h-2.5 lg:w-3.5 lg:h-3.5 shrink-0" />
                <span>{gold}</span>
              </div>

              <button
                type="button"
                disabled={isLocked || shopLocked || (freeRerolls <= 0 && gold < REROLL_COST)}
                onClick={handleRerollShop}
                className="flex-1 min-w-[50px] px-1.5 py-0.5 lg:px-2.5 lg:py-1 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] disabled:opacity-50 text-[#111B21] text-[9px] lg:text-xs font-bold inline-flex items-center justify-center gap-0.5 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap min-h-[26px] lg:min-h-[36px]"
              >
                <RefreshCw className="w-2.5 h-2.5 lg:w-3 lg:h-3 text-[#008069] shrink-0" />
                <span className="truncate">
                  {freeRerolls > 0
                    ? mc.rerollFree.replace('{n}', String(freeRerolls))
                    : mc.rerollPaid.replace('{cost}', String(REROLL_COST))}
                </span>
              </button>

              <button
                type="button"
                disabled={isLocked || isBoardFull || gold < upgradeCost}
                onClick={handleUpgradeCapacity}
                className="flex-1 min-w-[52px] px-1.5 py-0.5 lg:px-2.5 lg:py-1 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] disabled:opacity-50 text-[#111B21] text-[9px] lg:text-xs font-bold inline-flex items-center justify-center gap-0.5 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap min-h-[26px] lg:min-h-[36px]"
              >
                <span className="truncate">
                  {isBoardFull
                    ? deployCap > MAX_DEPLOY_CAP
                      ? mc.teamMaxPlus
                      : mc.teamMax
                    : mc.addSlot.replace('{cost}', String(upgradeCost))}
                </span>
              </button>

              <button
                type="button"
                onClick={handleToggleShopLock}
                className={`flex-1 min-w-[52px] px-1.5 py-0.5 lg:px-2.5 lg:py-1 rounded-xl border text-[9px] lg:text-xs font-bold inline-flex items-center justify-center gap-0.5 cursor-pointer whitespace-nowrap min-h-[26px] lg:min-h-[36px] transition-colors ${
                  shopLocked
                    ? 'bg-amber-500 border-amber-600 text-white'
                    : 'border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] text-[#111B21]'
                }`}
              >
                <Lock className="w-2.5 h-2.5 lg:w-3 lg:h-3 shrink-0" />
                <span className="truncate">
                  {shopLocked ? mc.lockShopActive : mc.lockShopBtn}
                </span>
              </button>
            </div>

            <div className="flex items-center justify-between text-[8px] lg:text-[10px] font-bold text-[#54656F] tabular-nums px-0.5 leading-none">
              <span className="truncate">
                {mc.shopOddsLabel
                  .replace('{tier}', currentShopOdds.label)
                  .replace('{c1}', String(currentShopOdds.cost1))
                  .replace('{c2}', String(currentShopOdds.cost2))
                  .replace('{c3}', String(currentShopOdds.cost3))}
              </span>
            </div>

            {/* 4-Card 2x2 Shop */}
            <div className="grid grid-cols-2 gap-1 lg:gap-1.5">
              {shopSlots.map((slot) => {
                const hero = HERO_BY_ID[slot.heroId];
                const heroFactions = getHeroFactions(hero);
                const heroRoles = getHeroRoles(hero);
                const primaryRole = ROLES[hero.role];
                const copies = copyCountByHero[hero.id] ?? 0;

                return (
                  <button
                    key={slot.slotId}
                    type="button"
                    disabled={!canInteractBenchAndShop || slot.sold}
                    onClick={() => handleBuyFromShop(slot)}
                    className={`rounded-xl border px-1.5 py-0.5 lg:px-2 lg:py-1.5 text-left flex items-center gap-1 lg:gap-1.5 transition-all min-h-[38px] landscape:min-h-[38px] lg:min-h-[70px] xl:min-h-[80px] ${
                      slot.sold
                        ? 'bg-slate-100 border-slate-200 opacity-45 cursor-not-allowed'
                        : !canInteractBenchAndShop
                          ? 'bg-white border-[#E6ECE9] opacity-60 cursor-not-allowed'
                          : gold < hero.cost
                            ? 'bg-white border-[#E6ECE9] opacity-75 cursor-pointer hover:border-amber-300'
                            : 'bg-white border-[#D8E3DF] hover:border-[#008069] hover:bg-[#F4FBF7] cursor-pointer active:scale-[0.98]'
                    }`}
                  >
                    <MiniChessHeroVector
                      heroId={hero.id}
                      team="neutral"
                      size={36}
                      className="w-5 h-5 lg:w-10 lg:h-10 xl:w-11 xl:h-11 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-0.5 leading-tight">
                        <span className="text-[9px] lg:text-xs xl:text-sm font-bold text-[#111B21] truncate">
                          {hero.name}
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-[8.5px] lg:text-xs font-extrabold text-amber-700 tabular-nums shrink-0">
                          {slot.sold ? (
                            mc.soldLabel
                          ) : (
                            <>
                              {hero.cost}
                              <CoinVectorIcon className="w-2.5 h-2.5 lg:w-3.5 lg:h-3.5" />
                            </>
                          )}
                        </span>
                      </div>
                      <div className="flex items-center gap-0.5 text-[7.5px] lg:text-[10px] font-semibold text-[#54656F] truncate leading-tight mt-[1px] lg:mt-0.5">
                        <span className="inline-flex items-center gap-0.5 shrink-0">
                          {heroFactions.map((fid) => (
                            <FactionVectorIcon
                              key={fid}
                              factionId={fid}
                              size={10}
                              className="w-2 h-2 lg:w-2.5 lg:h-2.5"
                            />
                          ))}
                        </span>
                        <span className="truncate">
                          {heroFactions.map((fid) => FACTIONS[fid].name).join(' + ')}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-0.5 mt-[1px] lg:mt-0.5 leading-tight">
                        <span
                          className="inline-flex items-center gap-0.5 text-[7.5px] lg:text-[10px] font-bold truncate"
                          style={{ color: primaryRole.colorHex }}
                        >
                          <span className="inline-flex items-center gap-0.5 shrink-0">
                            {heroRoles.map((rid) => (
                              <RoleVectorIcon
                                key={rid}
                                roleId={rid}
                                size={10}
                                className="w-2 h-2 lg:w-2.5 lg:h-2.5"
                              />
                            ))}
                          </span>
                          <span className="truncate">
                            {heroRoles.map((rid) => ROLES[rid].name).join(' + ')}
                          </span>
                        </span>
                        {copies > 0 && !slot.sold && (
                          <span className="text-[7.5px] lg:text-[10px] font-extrabold text-[#008069] tabular-nums shrink-0">
                            {copies % 3}/3
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {phase === 'PREP' && (
              <p className="hidden lg:block text-center text-[10px] font-medium text-[#667781] leading-none">
                {mc.dragHintText}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Floating Drag Ghost Preview (Pointer Events: Hero & Archer Tower) */}
      {dragState?.active &&
        (() => {
          if (dragState.kind === 'tower') {
            const draggedTower = summonedTowers.find((t) => t.id === dragState.unitUid);
            if (!draggedTower) return null;
            return (
              <div
                aria-hidden="true"
                className="fixed z-[95] pointer-events-none -translate-x-1/2 -translate-y-1/2 rounded-xl border-2 border-amber-500 bg-white/95 shadow-xl px-2 py-1.5 flex flex-col items-center gap-0.5"
                style={{
                  left: dragState.currentX,
                  top: dragState.currentY,
                }}
              >
                <SpecialUnitVector kind="archer_tower" team="player" size={34} />
                <div className="flex items-center gap-1">
                  <FactionVectorIcon factionId={draggedTower.faction} size={10} />
                  <RoleVectorIcon roleId={draggedTower.role} size={10} />
                  <span className="text-[9.5px] font-extrabold text-amber-900 leading-none">
                    {mc.towerShortLabel}
                  </span>
                </div>
              </div>
            );
          }

          const draggedUnit = ownedUnits.find((u) => u.uid === dragState.unitUid);
          if (!draggedUnit) return null;
          const draggedDef = HERO_BY_ID[draggedUnit.heroId];
          return (
            <div
              aria-hidden="true"
              className="fixed z-[95] pointer-events-none -translate-x-1/2 -translate-y-1/2 rounded-xl border-2 border-[#008069] bg-white/95 shadow-xl px-2 py-1.5 flex flex-col items-center gap-0.5"
              style={{
                left: dragState.currentX,
                top: dragState.currentY,
              }}
            >
              <MiniChessHeroVector heroId={draggedUnit.heroId} team="player" size={36} />
              <span className="text-[10px] font-extrabold text-[#111B21] leading-none">
                {draggedDef.name} {renderStarsText(draggedUnit.star)}
              </span>
            </div>
          );
        })()}

      {/* Creep Round Reward Modal (FIFO Queue, Deferrable without pausing Prep Timer) */}
      {isRewardModalOpen && activePendingReward && phase === 'PREP' && (
        <div
          className="fixed inset-0 z-[75] flex items-center justify-center p-2.5 sm:p-4 bg-black/55 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          onClick={() => setIsRewardModalOpen(false)}
        >
          <div
            className="w-full max-w-md max-h-[94dvh] overflow-y-auto bg-white rounded-2xl shadow-2xl border border-[#E6ECE9] p-3 sm:p-4 space-y-2.5"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Queue & Defer Top Bar (timer keeps running visibly) */}
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#E6ECE9]">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold whitespace-nowrap">
                  <Gift className="w-3 h-3 shrink-0" />
                  <span>
                    {mc.rewardSourceRound.replace('{r}', String(activePendingReward.sourceRound))}
                  </span>
                </span>
                {pendingRewards.length > 1 && (
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-700 text-[10px] font-bold tabular-nums whitespace-nowrap">
                    {mc.rewardQueueStep.replace('{n}', String(pendingRewards.length))}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-[#F4FBF7] border border-[#008069]/30 text-[#008069] text-[10px] font-extrabold tabular-nums">
                  {prepSecondsLeft}s
                </span>
                <button
                  type="button"
                  onClick={() => setIsRewardModalOpen(false)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-[#CBD5E1] bg-white hover:bg-slate-50 text-[#334155] text-[10px] font-bold transition-colors cursor-pointer"
                >
                  <span>{mc.deferRewardBtn}</span>
                  <X className="w-3 h-3 shrink-0" />
                </button>
              </div>
            </div>

            {activePendingReward.mode === 'normal_buff' || activePendingReward.mode === 'tower_bonus_buff' ? (
              <>
                <div className="text-center space-y-0.5">
                  <div className="inline-flex items-center gap-1.5 text-[#008069] font-display text-xs sm:text-sm font-extrabold">
                    <Shield className="w-4 h-4" />
                    <span>
                      {activePendingReward.mode === 'tower_bonus_buff'
                        ? mc.creepBossBonusBuffTitle
                        : mc.creepNormalRewardTitle}
                    </span>
                  </div>
                  <p className="text-[11px] sm:text-xs text-[#54656F]">
                    {activePendingReward.mode === 'tower_bonus_buff'
                      ? mc.creepBossBonusBuffSub
                      : mc.creepNormalRewardSub}
                  </p>
                </div>
                <div className="space-y-1.5">
                  {CREEP_BUFF_CHOICES.map((buff) => (
                    <button
                      key={buff.id}
                      type="button"
                      onClick={() => handlePickNormalCreepBuff(buff)}
                      className="w-full text-left rounded-xl border border-[#D8E3DF] bg-[#F8FAFB] hover:bg-[#E7F8F2] hover:border-[#008069] p-2.5 transition-colors cursor-pointer"
                    >
                      <p
                        className="font-display text-xs font-extrabold"
                        style={{ color: buff.accentHex }}
                      >
                        {language === 'en' ? buff.titleEn : buff.title}
                      </p>
                      <p className="text-[10.5px] sm:text-[11px] text-[#54656F] mt-0.5">
                        {language === 'en' ? buff.descEn : buff.desc}
                      </p>
                    </button>
                  ))}
                </div>
              </>
            ) : activePendingReward.mode === 'mid_gold_hp' ? (
              <>
                <div className="text-center space-y-0.5">
                  <div className="inline-flex items-center gap-1.5 text-amber-700 font-display text-xs sm:text-sm font-extrabold">
                    <Sparkles className="w-4 h-4" />
                    <span>{mc.creepMidRewardTitle}</span>
                  </div>
                  <p className="text-[11px] sm:text-xs text-[#54656F]">{mc.creepMidRewardSub}</p>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(activePendingReward.heroChoices ?? []).map((hero) => (
                    <button
                      key={hero.id}
                      type="button"
                      onClick={() => handlePickMidCreepHero(hero)}
                      className="flex flex-col items-center gap-1 rounded-xl border border-[#D8E3DF] bg-[#F8FAFB] hover:bg-[#E7F8F2] hover:border-[#008069] p-2 transition-colors cursor-pointer text-center"
                    >
                      <span className="text-[10px] font-black text-sky-600 leading-none">
                        ★★
                      </span>
                      <MiniChessHeroVector heroId={hero.id} team="player" size={38} />
                      <div className="space-y-0.5 w-full">
                        <p className="font-display text-xs font-extrabold text-[#111B21] truncate">
                          {hero.name}
                        </p>
                        <p className="text-[10px] font-bold text-amber-700 tabular-nums">
                          {hero.cost}G
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-0.5">
                        {getHeroFactions(hero).map((fid) => (
                          <span
                            key={fid}
                            className="inline-flex items-center gap-0.5 px-1 py-0.5 rounded bg-white border border-[#E6ECE9] text-[9px] font-semibold text-[#54656F]"
                          >
                            <FactionVectorIcon factionId={fid} size={10} />
                            <span className="truncate max-w-[58px]">{FACTIONS[fid].name}</span>
                          </span>
                        ))}
                        {getHeroRoles(hero).map((rid) => (
                          <span
                            key={rid}
                            className="inline-flex items-center gap-0.5 px-1 py-0.5 rounded bg-white border border-[#E6ECE9] text-[9px] font-semibold text-[#54656F]"
                          >
                            <RoleVectorIcon roleId={rid} size={10} />
                            <span className="truncate max-w-[58px]">{ROLES[rid].name}</span>
                          </span>
                        ))}
                      </div>
                    </button>
                  ))}
                </div>
              </>
            ) : activePendingReward.mode === 'boss_special_offer' ? (
              <>
                <div className="text-center space-y-0.5">
                  <div className="inline-flex items-center gap-1.5 text-[#008069] font-display text-xs sm:text-sm font-extrabold">
                    <Sparkles className="w-4 h-4" />
                    <span>{mc.creepSpecialOfferTitle}</span>
                  </div>
                  <p className="text-[11px] sm:text-xs text-[#54656F]">{mc.creepSpecialOfferSub}</p>
                </div>
                <div className="space-y-1.5">
                  {(extraSlotCardUsed || extraSlotCardAppeared
                    ? BOSS_SPECIAL_OFFERS.filter((o) => o.id !== 'offer_slot')
                    : BOSS_SPECIAL_OFFERS.filter((o) => o.id !== 'offer_bulwark')
                  ).map((offer) => (
                    <button
                      key={offer.id}
                      type="button"
                      onClick={() => handlePickBossSpecialOffer(offer)}
                      className="w-full text-left rounded-xl border border-[#D8E3DF] bg-[#F8FAFB] hover:bg-[#E7F8F2] hover:border-[#008069] p-2.5 transition-colors cursor-pointer"
                    >
                      <p
                        className="font-display text-xs font-extrabold"
                        style={{ color: offer.accentHex }}
                      >
                        {language === 'en' ? offer.titleEn : offer.title}
                      </p>
                      <p className="text-[10.5px] sm:text-[11px] text-[#54656F] mt-0.5">
                        {language === 'en' ? offer.descEn : offer.desc}
                      </p>
                    </button>
                  ))}
                </div>
              </>
            ) : (
              activePendingReward.tower && (
                <div className="text-center space-y-2">
                  <div className="inline-flex items-center gap-1.5 text-amber-700 font-display text-xs sm:text-sm font-extrabold">
                    <Sparkles className="w-4 h-4" />
                    <span>{mc.creepBossRewardTitle}</span>
                  </div>
                  <div className="mx-auto w-20 h-20 rounded-2xl bg-amber-50 border border-amber-300 flex items-center justify-center">
                    <SpecialUnitVector kind="archer_tower" team="player" size={56} />
                  </div>
                  <p className="text-[11px] sm:text-xs text-[#54656F] leading-relaxed">
                    {mc.creepBossRewardSub}
                  </p>
                  <div className="rounded-xl bg-[#F8FAFB] border border-[#E6ECE9] p-2 space-y-1">
                    <p className="text-[11px] font-bold text-[#111B21]">
                      {mc.creepTowerTraitsLabel}
                    </p>
                    <div className="flex items-center justify-center gap-2">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white border border-[#D8E3DF] text-xs font-bold text-[#111B21]">
                        <FactionVectorIcon factionId={activePendingReward.tower.faction} size={14} />
                        <span>{FACTIONS[activePendingReward.tower.faction].name}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white border border-[#D8E3DF] text-xs font-bold text-[#111B21]">
                        <RoleVectorIcon roleId={activePendingReward.tower.role} size={14} />
                        <span>{ROLES[activePendingReward.tower.role].name}</span>
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleConfirmBossTower}
                    className="w-full py-2 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    {mc.creepContinueBtn}
                  </button>
                </div>
              )
            )}
          </div>
        </div>
      )}

      {/* Go Go Card Overlay (Dynamic Schedule: Round 4 & Round 10) */}
      {phase === 'GO_GO_CARD' && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/50 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-[#E6ECE9] p-4 space-y-3">
            <div className="text-center space-y-1">
              <div className="inline-flex items-center gap-1.5 text-[#008069] font-display text-sm font-extrabold">
                <Sparkles className="w-4 h-4" />
                <span>{mc.goGoTitle.replace('{round}', String(round))}</span>
              </div>
              <p className="text-xs text-[#54656F]">
                {mc.goGoSubtitle}
              </p>
            </div>
            <div className="space-y-2">
              {goGoChoices.map((card) => (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => handlePickGoGoCard(card)}
                  className="w-full text-left rounded-xl border border-[#D8E3DF] bg-[#F8FAFB] hover:bg-[#E7F8F2] hover:border-[#008069] p-3 transition-colors cursor-pointer"
                >
                  <p
                    className="font-display text-xs font-extrabold"
                    style={{ color: card.accentHex }}
                  >
                    {language === 'en' ? card.titleEn : card.title}
                  </p>
                  <p className="text-[11px] text-[#54656F] mt-0.5">
                    {language === 'en' ? card.descEn : card.desc}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Forfeit Confirmation Modal */}
      {showForfeitConfirm && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/60 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm bg-white rounded-2xl shadow-2xl border border-red-200 p-4 space-y-3">
            <div className="text-center space-y-1.5">
              <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mx-auto">
                <AlertCircle className="w-6 h-6" />
              </div>
              <h3 className="font-display text-base font-extrabold text-[#111B21]">
                {mc.forfeitTitle}
              </h3>
              <p className="text-xs text-[#54656F] leading-relaxed">
                {mc.forfeitDesc}
              </p>
            </div>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setShowForfeitConfirm(false);
                  handleForfeitConfirm();
                }}
                className="flex-1 py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-colors cursor-pointer"
              >
                {mc.forfeitConfirmBtn}
              </button>
              <button
                type="button"
                onClick={() => setShowForfeitConfirm(false)}
                className="flex-1 py-2.5 px-4 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] text-[#111B21] text-xs font-bold transition-colors cursor-pointer"
              >
                {mc.cancelBtn}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hero Synergy Matrix Modal (Compact Faction × Role table, sized to fit cleanly without scrolling) */}
      {showHeroMatrix && (
        <div
          className="fixed inset-0 z-[85] flex items-center justify-center p-1 sm:p-2 bg-black/60 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowHeroMatrix(false)}
        >
          <div
            className="w-[98vw] max-w-[1120px] max-h-[97dvh] bg-white rounded-xl sm:rounded-2xl shadow-2xl border border-[#E6ECE9] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="shrink-0 flex items-center justify-between gap-2 px-2 py-0.5 sm:px-3 sm:py-1 border-b border-[#E6ECE9] bg-[#F8FAFB]">
              <div className="flex items-center gap-2 min-w-0">
                <h3 className="font-display text-[10.5px] sm:text-xs lg:text-sm font-extrabold text-[#111B21] flex items-center gap-1 whitespace-nowrap">
                  <Grid3x3 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#008069] shrink-0" />
                  <span>{mc.heroTableTitle}</span>
                </h3>
                <p className="hidden md:inline text-[9.5px] text-[#54656F] truncate">
                  {mc.heroTableSub}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowHeroMatrix(false)}
                className="w-5 h-5 sm:w-6 sm:h-6 rounded-lg flex items-center justify-center text-[#54656F] hover:bg-[#E6ECE9] hover:text-[#111B21] cursor-pointer shrink-0"
                aria-label={mc.heroTableClose}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-hidden landscape:overflow-hidden sm:overflow-auto p-1 sm:p-1.5">
              <table className="w-full h-full table-fixed border-collapse text-[8px] sm:text-[9px] lg:text-[10px] leading-none">
                <thead>
                  <tr>
                    <th className="w-[74px] sm:w-[86px] lg:w-[104px] bg-white border border-[#E6ECE9] px-1 py-0.5 text-left text-[7.5px] sm:text-[9px] font-bold text-[#54656F] whitespace-nowrap">
                      {mc.heroTableCorner}
                    </th>
                    {(Object.keys(ROLES) as RoleId[]).map((roleId) => {
                      const roleDef = ROLES[roleId];
                      const roleThreshLabel =
                        roleDef.thresholds.length === 1
                          ? `${roleDef.thresholds[0]}/${roleDef.maxThreshold}`
                          : roleDef.thresholds.join('/');
                      return (
                        <th
                          key={roleId}
                          className="border border-[#E6ECE9] bg-[#F8FAFB] px-0.5 py-0.5 sm:px-1 sm:py-0.5 text-center"
                        >
                          <div className="flex items-center justify-center gap-0.5 flex-wrap">
                            <RoleVectorIcon
                              roleId={roleId}
                              size={11}
                              className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0"
                            />
                            <span
                              className="font-extrabold text-[7.5px] sm:text-[9px] lg:text-[10px] whitespace-nowrap"
                              style={{ color: roleDef.colorHex }}
                            >
                              {roleDef.name}
                            </span>
                            <span className="text-[6.5px] sm:text-[8px] font-semibold text-[#667781] tabular-nums">
                              ({roleThreshLabel})
                            </span>
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {(Object.keys(FACTIONS) as FactionId[]).map((factionId) => {
                    const facDef = FACTIONS[factionId];
                    const facThreshLabel = facDef.maxThreshold === 2 ? '2' : '2/3';
                    return (
                      <tr key={factionId}>
                        <td className="bg-[#F8FAFB] border border-[#E6ECE9] px-1 py-[1px] sm:px-1.5 sm:py-[2px]">
                          <div className="flex items-center gap-1 min-w-0">
                            <FactionVectorIcon
                              factionId={factionId}
                              size={11}
                              className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0"
                            />
                            <div className="min-w-0 leading-none">
                              <span className="font-extrabold text-[#111B21] text-[7.5px] sm:text-[8.5px] lg:text-[10px] truncate block">
                                {facDef.name}
                              </span>
                              <span className="text-[6.5px] sm:text-[7.5px] font-semibold text-[#667781] tabular-nums block mt-[1px]">
                                ({facThreshLabel})
                              </span>
                            </div>
                          </div>
                        </td>
                        {(Object.keys(ROLES) as RoleId[]).map((roleId) => {
                          const matches = HERO_ROSTER.filter(
                            (h) => heroHasFaction(h, factionId) && heroHasRole(h, roleId)
                          );
                          return (
                            <td
                              key={`${factionId}-${roleId}`}
                              className="border border-[#E6ECE9] p-[1px] sm:p-[2px] align-middle text-center bg-white"
                            >
                              {matches.length === 0 ? (
                                <span className="text-slate-300 text-[8px]">—</span>
                              ) : (
                                <div className="flex flex-row items-stretch justify-center gap-[2px] min-w-0">
                                  {matches.map((hero) => {
                                    const ownedCount = copyCountByHero[hero.id] ?? 0;
                                    const isOwned = ownedCount > 0;
                                    const hFactions = getHeroFactions(hero);
                                    const hRoles = getHeroRoles(hero);
                                    const isCompactMulti = matches.length > 1;
                                    return (
                                      <div
                                        key={hero.id}
                                        role="button"
                                        tabIndex={0}
                                        onClick={() => setHeroTableSelectedId(hero.id)}
                                        onMouseEnter={() => setHeroTableSelectedId(hero.id)}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter' || e.key === ' ') {
                                            e.preventDefault();
                                            setHeroTableSelectedId(hero.id);
                                          }
                                        }}
                                        className={`flex-1 min-w-0 rounded border flex items-center gap-[2px] sm:gap-1 cursor-pointer transition-colors ${
                                          isCompactMulti
                                            ? 'px-[2px] py-[1px] sm:px-1 sm:py-[2px]'
                                            : 'px-1 py-[1px] sm:px-1.5 sm:py-[2px]'
                                        } ${
                                          heroTableSelectedId === hero.id
                                            ? 'bg-violet-50 border-violet-400 ring-1 ring-violet-300'
                                            : isOwned
                                              ? 'bg-[#E7F8F2] border-[#008069]'
                                              : 'bg-[#F8FAFB] border-[#E6ECE9] hover:border-[#008069]/45'
                                        }`}
                                      >
                                        <MiniChessHeroVector
                                          heroId={hero.id}
                                          team={isOwned ? 'player' : 'neutral'}
                                          size={18}
                                          className={`shrink-0 ${
                                            isCompactMulti
                                              ? 'w-3.5 h-3.5 sm:w-4 sm:h-4'
                                              : 'w-4 h-4 sm:w-4.5 sm:h-4.5 lg:w-5 lg:h-5'
                                          }`}
                                        />
                                        <div className="min-w-0 flex-1 text-left">
                                          <div className="flex items-center justify-between gap-[1px] leading-none">
                                            <span
                                              className={`font-bold text-[#111B21] truncate ${
                                                isCompactMulti
                                                  ? 'text-[6.5px] sm:text-[7.5px] lg:text-[9px]'
                                                  : 'text-[7px] sm:text-[8.5px] lg:text-[10px]'
                                              }`}
                                            >
                                              {hero.name}
                                            </span>
                                            <span className="inline-flex items-center gap-[0.5px] text-[6.5px] sm:text-[7.5px] font-extrabold text-amber-700 leading-none shrink-0 tabular-nums">
                                              {hero.cost}
                                              <CoinVectorIcon className="w-1.5 h-1.5 sm:w-2 sm:h-2" />
                                            </span>
                                          </div>
                                          <div className="flex items-center gap-[1px] mt-[1px]">
                                            {hFactions.map((fid) => (
                                              <FactionVectorIcon
                                                key={fid}
                                                factionId={fid}
                                                size={7}
                                                className="w-[7px] h-[7px] sm:w-2 sm:h-2"
                                              />
                                            ))}
                                            {hRoles.map((rid) => (
                                              <RoleVectorIcon
                                                key={rid}
                                                roleId={rid}
                                                size={7}
                                                className="w-[7px] h-[7px] sm:w-2 sm:h-2"
                                              />
                                            ))}
                                            {hero.combatKit.isAoe && (
                                              <span className="ml-auto px-[2px] rounded bg-violet-100 border border-violet-300 text-violet-800 text-[5.5px] sm:text-[6.5px] font-black leading-none shrink-0">
                                                {mc.aoeTag}
                                              </span>
                                            )}
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Compact Selected Hero Basic Attack & Skill Summary Footer */}
            {(() => {
              const inspected = HERO_BY_ID[heroTableSelectedId] ?? HERO_ROSTER[0];
              const isOwned = (copyCountByHero[inspected.id] ?? 0) > 0;
              return (
                <div className="shrink-0 border-t border-[#E6ECE9] bg-[#F8FAFB] px-2 py-1 sm:px-3 flex items-center justify-between gap-2 text-[8.5px] sm:text-[10px] lg:text-[10.5px]">
                  <div className="flex items-center gap-1.5 min-w-0 flex-1">
                    <MiniChessHeroVector
                      heroId={inspected.id}
                      team={isOwned ? 'player' : 'neutral'}
                      size={20}
                      className="w-4 h-4 sm:w-5 sm:h-5 shrink-0"
                    />
                    <div className="min-w-0 flex items-center gap-x-2 overflow-hidden">
                      <span className="font-extrabold text-[#111B21] inline-flex items-center gap-1 shrink-0">
                        <span>{inspected.name}</span>
                        <span className="text-[9px] font-bold text-amber-700">
                          {inspected.cost}G
                        </span>
                        {inspected.combatKit.isAoe && (
                          <span className="px-1 py-[0.5px] rounded bg-violet-100 border border-violet-300 text-violet-800 text-[8px] font-black leading-none">
                            {mc.aoeTag}
                          </span>
                        )}
                      </span>
                      <span className="text-[#54656F] truncate">
                        <strong className="text-[#111B21]">
                          {mc.basicAtkLabel}:
                        </strong>{' '}
                        {language === 'en'
                          ? `${inspected.combatKit.basicNameEn} (${inspected.combatKit.basicDescEn})`
                          : `${inspected.combatKit.basicName} (${inspected.combatKit.basicDesc})`}
                      </span>
                      <span className="text-[#54656F] truncate">
                        <strong className="text-violet-700">
                          {mc.skillLabel}:
                        </strong>{' '}
                        {language === 'en'
                          ? `${inspected.combatKit.nameEn} — ${inspected.combatKit.skillDescEn}`
                          : `${inspected.combatKit.name} — ${inspected.combatKit.skillDesc}`}
                      </span>
                    </div>
                  </div>
                  <span className="hidden lg:inline text-[9.5px] text-[#667781] shrink-0">
                    {mc.heroTableSkillHint}
                  </span>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* Game Over / Top 2 Victory Overlay */}
      {phase === 'GAME_OVER' && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/55 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm bg-white rounded-2xl shadow-2xl border border-[#E6ECE9] p-4 space-y-3">
            <div className="text-center space-y-1">
              <div className="flex justify-center">
                {playerPlacement <= 2 ? (
                  <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center">
                    <TrophyVectorIcon className="w-7 h-7" />
                  </div>
                ) : (
                  <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-700 flex items-center justify-center">
                    <EliminatedVectorIcon className="w-7 h-7" />
                  </div>
                )}
              </div>
              <h3 className="font-display text-base font-extrabold text-[#111B21]">
                {playerPlacement <= 2
                  ? mc.winTitle.replace('{rank}', String(playerPlacement))
                  : mc.loseTitle.replace('{rank}', String(playerPlacement))}
              </h3>
              <p className="text-xs font-semibold text-[#008069]">
                {playerPlacement <= 2
                  ? mc.coinRewardLabel.replace(
                      '{coins}',
                      String(playerPlacement === 1 ? 45 : 30)
                    )
                  : mc.noRewardTop2Note}
              </p>
            </div>

            <div className="space-y-1.5">
              {rankedParticipants.map((p, idx) => (
                <div
                  key={p.id}
                  className={`rounded-xl border px-3 py-2 flex items-center justify-between gap-2 ${
                    p.isPlayer
                      ? 'bg-[#E7F8F2] border-[#008069]/40'
                      : 'bg-[#F8FAFB] border-[#E6ECE9]'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs font-extrabold text-[#54656F] tabular-nums w-4">
                      #{idx + 1}
                    </span>
                    <ParticipantVectorAvatar
                      heroId={p.avatarHero}
                      accentHex={p.accentHex}
                      isPlayer={p.isPlayer}
                      eliminated={p.eliminated}
                      size={26}
                    />
                    <span className="text-xs font-bold text-[#111B21] truncate">
                      {p.isPlayer
                        ? mc.youTag.replace('{name}', playerName || mc.you)
                        : p.name}
                    </span>
                  </div>
                  <span className="text-[11px] font-bold tabular-nums text-[#54656F]">
                    {p.eliminated ? `KO R${p.eliminatedRound ?? round}` : `${p.hp} HP`}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={handlePlayAgain}
                className="flex-1 py-2.5 px-4 rounded-xl bg-[#008069] hover:bg-[#006B57] text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                {mc.playAgain}
              </button>
              <button
                type="button"
                onClick={handleExit}
                className="flex-1 py-2.5 px-4 rounded-xl border border-[#D1D7DB] bg-white hover:bg-[#F0F2F5] text-[#111B21] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                {mc.backToLobby}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
