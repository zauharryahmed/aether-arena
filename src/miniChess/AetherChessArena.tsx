import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Box,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Gift,
  Grid3x3,
  Lock,
  Play,
  RefreshCw,
  Shield,
  Sparkles,
  Store,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import {
  clearCommanderSpriteCache,
  clearHeroSpriteCache,
  CoinVectorIcon,
  CommanderVectorIcon,
  EliminatedVectorIcon,
  FactionVectorIcon,
  MiniChessHeroVector,
  ParticipantVectorAvatar,
  preloadAllCommanderSprites,
  preloadAllHeroSprites,
  RoleVectorIcon,
  SpecialUnitVector,
  SwordVectorIcon,
  TrophyVectorIcon,
} from './assets';
import {
  ARCHER_TOWER_STATS,
  BATTLE_TICK_MS,
  BENCH_CAPACITY,
  BOARD_COLS,
  BOARD_ROWS,
  BOSS_SPECIAL_OFFERS,
  BOT_PARTICIPANT_TEMPLATES,
  COMMANDER_BY_ID,
  CREEP_BUFF_CHOICES,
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
  MID_MONSTER_REWARD_CHOICES,
  MINI_CHESS_UI,
  PLAYER_ZONE_MIN_ROW,
  REROLL_COST,
  ROLES,
  ROUND_BASE_GOLD_BOSS_WIN,
  ROUND_BASE_GOLD_LOSS,
  ROUND_BASE_GOLD_WIN,
  TACTICIAN_MAX_HP,
} from './constants';
import {
  calculateGoldInterest,
  computeBattleDamageFromUnits,
  computeSynergies,
  createBattleUnitsFromTeam,
  createBotVsBotBattleUnits,
  createRandomSummonedTower,
  createSeededRng,
  createUnitUid,
  findFreeBenchIndex,
  generateBotArmy,
  generateCreepWave,
  getActiveCountsForUnits,
  getArenaRoundTheme,
  getCommanderEffects,
  getCreepRoundKind,
  getEffectiveDeployUpgradeCost,
  getHeroFactions,
  getHeroRoles,
  getHeroSellPrice,
  getShopCostOdds,
  getTowerPositions,
  grantTwoStarHeroReward,
  heroHasFaction,
  heroHasRole,
  normalizeBenchSlots,
  playMiniChessSfx,
  previewUnitCombatStats,
  resolveAutoMerges,
  rollGoGoCardOptions,
  rollTwoCostHeroRewardChoices,
  rollShopSlots,
  setMiniChessBgmVolume,
  setMiniChessSfxVolume,
  startMiniChessBgmScene,
  stepBattleTick,
  stopMiniChessBgm,
  trimExcessBoardUnitsForBattle,
  tryBuyHeroFromShop,
  unlockMiniChessAudio,
  type MiniChessBgmScene,
  type TeamPermanentBuffs,
} from './engine';
import { AudioSettingsControl } from './AudioSettingsControl';
import {
  unlockMiniChessOrientation,
  useMiniChessLandscapeLock,
} from './orientation';
import type {
  ArenaThemeId,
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
  Language,
  LiveMatchupInfo,
  MidMonsterRewardDef,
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
} from './types';
import type { Board3DDragState } from './arena3d/Arena3DStage';
import { isEnemyZoneRow, isNeutralZoneRow, isPlayerZoneRow } from './arena3d/BoardAdapter';
import { detectWebGLSupport } from './arena3d/WebGLGuard';
import { CommanderPedestalOverlay } from './CommanderPedestalOverlay';

const LazyArena3DStage = React.lazy(() => import('./arena3d/Arena3DStage'));

interface AetherChessArenaProps {
  playerName: string;
  commanderId: CommanderId;
  arenaThemeId?: ArenaThemeId;
  language: Language;
  isSoundEnabled: boolean;
  isBgmEnabled?: boolean;
  bgmVolume?: number;
  sfxVolume?: number;
  onToggleBgm?: () => void;
  onToggleSound: () => void;
  onChangeBgmVolume?: (vol: number) => void;
  onChangeSfxVolume?: (vol: number) => void;
  onExitToModes: () => void;
  onMatchFinished?: (rank: number, awardedPoints: number) => void;
}

interface PendingRewardItem {
  id: string;
  sourceRound: number;
  mode:
    | 'normal_buff'
    | 'mid_gold_hp'
    | 'mid_monster_reward'
    | 'boss_special_offer';
  heroChoices?: HeroDef[];
}

interface BotMirrorSimRuntime {
  round: number;
  aId: string;
  aName: string;
  bId: string;
  bName: string;
  bIsMirror: boolean;
  units: BattleUnit[];
  aStartUnits: number;
  bStartUnits: number;
  aAliveUnits: number;
  bAliveUnits: number;
  aStartHp: number;
  bStartHp: number;
  tick: number;
  rng: () => number;
  finished: boolean;
  applied: boolean;
  winnerSide: 'a' | 'b' | null;
  dmg: number;
  finishTick: number | null;
}

function createInitialParticipants(
  playerName: string,
  fallbackYou: string
): ParticipantState[] {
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
      accentHex: '#0F766E',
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
  const starterHero =
    oneCostPool[Math.floor(Math.random() * oneCostPool.length)] ?? HERO_ROSTER[0];
  return [
    {
      uid: createUnitUid('start'),
      heroId: starterHero.id,
      baseCost: starterHero.cost,
      star: 1,
      location: 'board',
      row: 4,
      col: 3,
      benchIndex: -1,
    },
  ];
}

function renderStarsText(star: StarLevel): string {
  return star === 3 ? '★★★' : star === 2 ? '★★' : '★';
}

const ROLE_SHORT_LABELS_2D: Record<string, string> = {
  defender: 'DEF',
  bruiser: 'BRU',
  swordsman: 'SWD',
  marksman: 'MKS',
  mage: 'MAG',
  assassin: 'ASN',
};

export const AetherChessArena: React.FC<AetherChessArenaProps> = ({
  playerName,
  commanderId,
  arenaThemeId = 'emerald_meadow',
  language,
  isSoundEnabled,
  isBgmEnabled: isBgmEnabledProp,
  bgmVolume: bgmVolumeProp,
  sfxVolume: sfxVolumeProp,
  onToggleBgm,
  onToggleSound,
  onChangeBgmVolume,
  onChangeSfxVolume,
  onExitToModes,
  onMatchFinished,
}) => {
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

  useMiniChessLandscapeLock(true);

  const [targetPriority, setTargetPriority] = useState<TargetPriorityMode>(() => {
    try {
      const saved = window.sessionStorage.getItem('aether_chess_target_priority');
      return saved === 'lowest_hp' ? 'lowest_hp' : 'nearest';
    } catch {
      return 'nearest';
    }
  });
  const targetPriorityRef = useRef(targetPriority);
  targetPriorityRef.current = targetPriority;

  const [localBgmEnabled, setLocalBgmEnabled] = useState<boolean>(isSoundEnabled);
  const bgmEnabled = isBgmEnabledProp ?? localBgmEnabled;
  const [localBgmVolume, setLocalBgmVolume] = useState<number>(85);
  const [localSfxVolume, setLocalSfxVolume] = useState<number>(85);
  const bgmVolume = bgmVolumeProp ?? localBgmVolume;
  const sfxVolume = sfxVolumeProp ?? localSfxVolume;
  const handleChangeBgmVolume = (vol: number) => {
    if (onChangeBgmVolume) onChangeBgmVolume(vol);
    else setLocalBgmVolume(vol);
  };
  const handleChangeSfxVolume = (vol: number) => {
    if (onChangeSfxVolume) onChangeSfxVolume(vol);
    else setLocalSfxVolume(vol);
  };

  useEffect(() => {
    setMiniChessBgmVolume(bgmVolume / 100);
  }, [bgmVolume]);

  useEffect(() => {
    setMiniChessSfxVolume(sfxVolume / 100);
  }, [sfxVolume]);

  const handleToggleBgm = () => {
    unlockMiniChessAudio();
    if (onToggleBgm) {
      onToggleBgm();
    } else {
      setLocalBgmEnabled((v) => !v);
    }
  };
  const soundEnabledRef = useRef(isSoundEnabled);
  soundEnabledRef.current = isSoundEnabled;

  // Core Match State
  const [round, setRound] = useState<number>(1);
  const isLovelyExpired = commanderId === 'lovely' && round > LOVELY_MAX_GOLD_ROUND;
  const [phase, setPhase] = useState<GamePhase>('PREP');
  const [gold, setGold] = useState<number>(
    () => INITIAL_GOLD + getCommanderEffects(commanderId).startingGold
  );
  const goldRef = useRef(gold);
  goldRef.current = gold;

  const [deployCap, setDeployCap] = useState<number>(INITIAL_DEPLOY_CAP);
  const [extraSlotCardAppeared, setExtraSlotCardAppeared] = useState(false);
  const [extraSlotCardUsed, setExtraSlotCardUsed] = useState(false);
  const [freeRerolls, setFreeRerolls] = useState(0);
  const [buffs, setBuffs] = useState<TeamPermanentBuffs>({
    hpPct: 0,
    atkPct: 0,
    flatShield: 0,
  });
  const [teamCreepBuffs, setTeamCreepBuffs] = useState<TeamCreepBuffs>({
    atkPct: 0,
    hpPct: 0,
    defPct: 0,
    atkSpeedPct: 0,
    commanderRegenPerRound: 0,
    commanderGoldPerRound: 0,
  });
  const teamCreepBuffsRef = useRef(teamCreepBuffs);
  teamCreepBuffsRef.current = teamCreepBuffs;
  const [bonusFactions, setBonusFactions] = useState<FactionId[]>([]);
  const bonusFactionsRef = useRef(bonusFactions);
  bonusFactionsRef.current = bonusFactions;
  const [summonedTowers, setSummonedTowers] = useState<SummonedTower[]>([]);
  const summonedTowersRef = useRef(summonedTowers);
  summonedTowersRef.current = summonedTowers;
  const placedTowersRef = useRef<
    Array<{ tower: SummonedTower; row: number; col: number }>
  >([]);

  const [pendingRewards, setPendingRewards] = useState<PendingRewardItem[]>([]);
  const pendingRewardsRef = useRef(pendingRewards);
  pendingRewardsRef.current = pendingRewards;
  const [isRewardModalOpen, setIsRewardModalOpen] = useState(false);
  const [isGoldTooltipOpen, setIsGoldTooltipOpen] = useState(false);
  const activePendingReward = pendingRewards[0] ?? null;

  const [participants, setParticipants] = useState<ParticipantState[]>(() =>
    createInitialParticipants(playerName, mc.you)
  );
  const [ownedUnits, setOwnedUnits] = useState<OwnedUnit[]>(() =>
    createStarterOwnedUnits()
  );
  const [shopSlots, setShopSlots] = useState<ShopSlot[]>(() => rollShopSlots(1));
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const selectedUidRef = useRef<string | null>(null);
  selectedUidRef.current = selectedUid;
  const heroInspectorRef = useRef<HTMLDivElement | null>(null);
  const dismissedUidOnPointerDownRef = useRef<string | null>(null);
  const synergyPopupRef = useRef<HTMLDivElement | null>(null);
  const dismissedSynergyOnPointerDownRef = useRef(false);
  const board3DHitTestRef = useRef<
    ((clientX: number, clientY: number) => { row: number; col: number } | null) | null
  >(null);
  const webglSupport = useMemo(() => detectWebGLSupport(), []);
  const [renderMode, setRenderMode] = useState<'3d' | '2d'>(() => {
    try {
      const saved = window.sessionStorage.getItem('aether_chess_render_mode');
      if (saved === '2d' || saved === '3d') return saved;
    } catch {
      // Ignore storage access errors
    }
    return webglSupport.supported ? '3d' : '2d';
  });
  const [webglFailed, setWebglFailed] = useState(false);
  const [arena3dQuality, setArena3dQuality] = useState<'auto' | 'low'>(() => {
    try {
      const saved = window.sessionStorage.getItem('aether_chess_3d_quality');
      if (saved === 'low' || saved === 'auto') return saved;
    } catch {
      // Ignore storage access errors
    }
    return 'auto';
  });
  const [matchResetKey, setMatchResetKey] = useState(0);
  const use3DView = renderMode === '3d' && webglSupport.supported && !webglFailed;
  const [shopLocked, setShopLocked] = useState(false);
  const shopLockedRef = useRef(shopLocked);
  shopLockedRef.current = shopLocked;
  const [isShopCollapsed, setIsShopCollapsed] = useState(false);
  const shopOpen = !isShopCollapsed;
  const shopPanelRef = useRef<HTMLDivElement | null>(null);
  const shopToggleBtnRef = useRef<HTMLButtonElement | null>(null);
  const pointerDownInsideShopRef = useRef(false);

  const [mergedHighlightUids, setMergedHighlightUids] = useState<string[]>([]);
  const [goGoChoices, setGoGoChoices] = useState<GoGoCardDef[]>([]);
  const [offeredGoGoRounds, setOfferedGoGoRounds] = useState<number[]>([]);
  const [inspectedSynergyId, setInspectedSynergyId] = useState<string | null>(null);
  const [synergyOpen, setSynergyOpen] = useState(false);
  const synergyPanelRef = useRef<HTMLDivElement | null>(null);
  const synergyToggleBtnRef = useRef<HTMLButtonElement | null>(null);
  const pointerDownInsideSynergyRef = useRef(false);
  const [noticeText, setNoticeText] = useState<string | null>(null);

  // Drag & Drop State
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
      | { kind: 'sell' }
      | null;
  } | null>(null);
  const dragStateRef = useRef(dragState);
  dragStateRef.current = dragState;
  const [board3DDrag, setBoard3DDrag] = useState<Board3DDragState | null>(null);
  const board3DDragRef = useRef(board3DDrag);
  board3DDragRef.current = board3DDrag;
  const isDraggingRef = useRef(false);
  isDraggingRef.current = Boolean(dragState?.active || board3DDrag);
  const suppressClickRef = useRef(false);
  const sellingUidsRef = useRef<Set<string>>(new Set());

  const isDraggingBenchHero = useMemo(() => {
    return Boolean(
      dragState?.active &&
      dragState.kind === 'hero' &&
      ownedUnits.some((u) => u.uid === dragState.unitUid && u.location === 'bench')
    );
  }, [dragState, ownedUnits]);

  useEffect(() => {
    if (isDraggingBenchHero) {
      setIsShopCollapsed(true);
    }
  }, [isDraggingBenchHero]);

  useEffect(() => {
    if (phase !== 'PREP' || !use3DView) {
      setBoard3DDrag(null);
    }
  }, [phase, use3DView]);

  useEffect(() => {
    preloadAllHeroSprites();
    preloadAllCommanderSprites();
  }, []);

  const [prepSecondsLeft, setPrepSecondsLeft] = useState(25);
  const [showForfeitConfirm, setShowForfeitConfirm] = useState(false);
  const [showHeroMatrix, setShowHeroMatrix] = useState(false);
  const [heroTableSelectedId, setHeroTableSelectedId] = useState<HeroId>('phoenix');

  useEffect(() => {
    if (
      phase !== 'PREP' ||
      showForfeitConfirm ||
      showHeroMatrix ||
      isRewardModalOpen ||
      goGoChoices.length > 0 ||
      isShopCollapsed
    ) {
      setIsGoldTooltipOpen(false);
    }
  }, [phase, showForfeitConfirm, showHeroMatrix, isRewardModalOpen, goGoChoices.length, isShopCollapsed]);

  // Battle State
  const [battleUnits, setBattleUnits] = useState<BattleUnit[]>([]);
  const [popups, setPopups] = useState<FloatingCombatPopup[]>([]);
  const [combatEffects, setCombatEffects] = useState<CombatVisualEffect[]>([]);
  const [unit2DMotion, setUnit2DMotion] = useState<
    Record<string, { kind: 'lunge' | 'lunge-skill' | 'recoil' | 'spawn'; key: string; dx: number; dy: number }>
  >({});
  const seen2DEffectIdsRef = useRef<Set<string>>(new Set());
  const seen2DUnitUidsRef = useRef<Set<string>>(new Set());
  const [roundSummary, setRoundSummary] = useState<RoundBannerSummary | null>(null);
  const [playerDuelResult, setPlayerDuelResult] = useState<LiveMatchupInfo | null>(null);
  const [botDuelMatchup, setBotDuelMatchup] = useState<LiveMatchupInfo | null>(null);
  const [inspectedMatchupKey, setInspectedMatchupKey] = useState<string | null>(null);
  const [activeOpponentBotId, setActiveOpponentBotId] = useState<string>(
    BOT_PARTICIPANT_TEMPLATES[0].id
  );

  // Refs & Timers
  const battleIntervalRef = useRef<number | null>(null);
  const roundAdvanceTimeoutRef = useRef<number | null>(null);
  const popupTimerRef = useRef<number | null>(null);
  const fxTimerRef = useRef<number | null>(null);
  const mergeTimerRef = useRef<number | null>(null);
  const noticeTimerRef = useRef<number | null>(null);
  const prepCountdownIntervalRef = useRef<number | null>(null);

  const battleUnitsRef = useRef<BattleUnit[]>([]);
  const tickCountRef = useRef(0);
  const roundRef = useRef(round);
  roundRef.current = round;
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const prevPhaseRef = useRef<GamePhase>(phase);
  useEffect(() => {
    if (prevPhaseRef.current !== phase) {
      prevPhaseRef.current = phase;
      pointerDownInsideShopRef.current = false;
      pointerDownInsideSynergyRef.current = false;
      setIsShopCollapsed(true);
      setSynergyOpen(false);
      setInspectedSynergyId(null);
      if (phase !== 'BATTLE' && phase !== 'ROUND_RESULT') {
        seen2DEffectIdsRef.current.clear();
        seen2DUnitUidsRef.current.clear();
        setUnit2DMotion({});
      }
    }
  }, [phase]);

  // Reset transient 2D motion state whenever round or match changes
  useEffect(() => {
    seen2DEffectIdsRef.current.clear();
    seen2DUnitUidsRef.current.clear();
    setUnit2DMotion({});
  }, [round, matchResetKey]);

  // Track newly spawned 2D units (including summons & creeps) for landing squash-and-stretch
  useEffect(() => {
    if (phase !== 'BATTLE' && phase !== 'ROUND_RESULT') return;
    const spawned: Array<{ uid: string; key: string }> = [];
    for (const u of battleUnits) {
      if (u.currentHp <= 0) continue;
      if (!seen2DUnitUidsRef.current.has(u.uid)) {
        seen2DUnitUidsRef.current.add(u.uid);
        spawned.push({ uid: u.uid, key: `spawn-${u.uid}` });
      }
    }
    if (!spawned.length) return;
    setUnit2DMotion((prev) => {
      const next = { ...prev };
      for (const s of spawned) {
        if (!next[s.uid]) {
          next[s.uid] = { kind: 'spawn', key: s.key, dx: 0, dy: 0 };
        }
      }
      return next;
    });
  }, [battleUnits, phase]);

  // Derive 2D directional attacker lunge & target hit recoil from CombatVisualEffect vectors
  useEffect(() => {
    if ((phase !== 'BATTLE' && phase !== 'ROUND_RESULT') || combatEffects.length === 0) return;
    const updates: Record<string, { kind: 'lunge' | 'lunge-skill' | 'recoil'; key: string; dx: number; dy: number }> = {};
    const liveUnits = battleUnitsRef.current;

    for (const fx of combatEffects) {
      if (seen2DEffectIdsRef.current.has(fx.id)) continue;
      seen2DEffectIdsRef.current.add(fx.id);

      let dx = fx.toCol - fx.fromCol;
      let dy = fx.toRow - fx.fromRow;
      const len = Math.hypot(dx, dy);
      if (len > 0.05) {
        dx /= len;
        dy /= len;
      } else {
        dx = 0;
        dy = -1;
      }

      const attacker = liveUnits.find(
        (u) => u.currentHp > 0 && u.row === fx.fromRow && u.col === fx.fromCol
      );
      const target = liveUnits.find(
        (u) => u.currentHp > 0 && u.row === fx.toRow && u.col === fx.toCol
      );

      if (attacker && fx.kind !== 'aoe_splash') {
        const isSkill = fx.kind === 'skill';
        const amp = isSkill ? 11 : 7;
        updates[attacker.uid] = {
          kind: isSkill ? 'lunge-skill' : 'lunge',
          key: `${fx.id}-atk`,
          dx: Math.round(dx * amp * 10) / 10,
          dy: Math.round(dy * amp * 10) / 10,
        };
      }
      if (target && target !== attacker) {
        updates[target.uid] = {
          kind: 'recoil',
          key: `${fx.id}-hit`,
          dx: Math.round(dx * 6 * 10) / 10,
          dy: Math.round(dy * 6 * 10) / 10,
        };
      }
    }

    if (seen2DEffectIdsRef.current.size > 160) {
      seen2DEffectIdsRef.current.clear();
      for (const fx of combatEffects) {
        seen2DEffectIdsRef.current.add(fx.id);
      }
    }

    if (Object.keys(updates).length > 0) {
      setUnit2DMotion((prev) => ({ ...prev, ...updates }));
    }
  }, [combatEffects, phase]);
  const ownedUnitsRef = useRef(ownedUnits);
  ownedUnitsRef.current = ownedUnits;
  const deployCapRef = useRef(deployCap);
  deployCapRef.current = deployCap;
  const extraSlotCardAppearedRef = useRef(extraSlotCardAppeared);
  extraSlotCardAppearedRef.current = extraSlotCardAppeared;
  const extraSlotCardUsedRef = useRef(extraSlotCardUsed);
  extraSlotCardUsedRef.current = extraSlotCardUsed;
  const autoSlotGrantedRoundRef = useRef<number>(0);
  const participantsRef = useRef(participants);
  participantsRef.current = participants;
  const activeOpponentRef = useRef<ParticipantState | null>(null);
  const botMirrorSimRef = useRef<BotMirrorSimRuntime | null>(null);
  const playerDuelMetaRef = useRef<{
    round: number;
    aId: string;
    aName: string;
    bId: string;
    bName: string;
    bIsCreep: boolean;
    aStartUnits: number;
    bStartUnits: number;
    aStartHp: number;
    bStartHp: number;
  } | null>(null);
  const koCounterRef = useRef(0);
  const matchResetKeyRef = useRef(matchResetKey);
  matchResetKeyRef.current = matchResetKey;
  const matchupRailRef = useRef<HTMLDivElement | null>(null);
  const awardedFinalRef = useRef(false);
  const onMatchFinishedRef = useRef(onMatchFinished);
  onMatchFinishedRef.current = onMatchFinished;
  const handleStartBattleRef = useRef<() => void>(() => {});

  const markParticipantEliminated = useCallback(
    (entry: ParticipantState, currentRound: number) => {
      if (!entry.eliminated && entry.hp <= 0) {
        entry.hp = 0;
        entry.eliminated = true;
        entry.eliminatedRound = currentRound;
        koCounterRef.current += 1;
        entry.koOrder = koCounterRef.current;
      }
    },
    []
  );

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

  useEffect(() => {
    return () => {
      clearAllTimers();
      stopMiniChessBgm();
    };
  }, [clearAllTimers]);

  const showNotice = useCallback((msg: string) => {
    setNoticeText(msg);
    if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => {
      setNoticeText(null);
      noticeTimerRef.current = null;
    }, 2200);
  }, []);

  const triggerMergeHighlight = useCallback((uids: string[]) => {
    if (uids.length === 0) return;
    setMergedHighlightUids(uids);
    if (mergeTimerRef.current !== null) window.clearTimeout(mergeTimerRef.current);
    mergeTimerRef.current = window.setTimeout(() => {
      setMergedHighlightUids([]);
      mergeTimerRef.current = null;
    }, 650);
  }, []);

  const applyGoldDelta = useCallback((delta: number) => {
    const next = Math.max(0, goldRef.current + delta);
    goldRef.current = next;
    setGold(next);
  }, []);

  // Derived data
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
    () => getArenaRoundTheme(round, creepKind, arenaThemeId),
    [round, creepKind, arenaThemeId]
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
  useEffect(() => {
    placedTowersRef.current = placedTowers;
  }, [placedTowers]);
  const synergies = useMemo(
    () => computeSynergies(boardUnits, language, summonedTowers, bonusFactions),
    [boardUnits, language, summonedTowers, bonusFactions]
  );
  const activeSynergyCount = useMemo(
    () => synergies.filter((s) => s.tier > 0).length,
    [synergies]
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
    () => getActiveCountsForUnits(boardUnits, summonedTowers, bonusFactions),
    [boardUnits, summonedTowers, bonusFactions]
  );
  const isSummonedMinionUid = useCallback(
    (uid: string | null | undefined): boolean =>
      Boolean(
        uid &&
          (uid.startsWith('sum_') ||
            battleUnitsRef.current.some((u) => u.uid === uid && u.isSummonedMinion))
      ),
    []
  );

  const selectedUnit = useMemo(() => {
    if (!selectedUid || isSummonedMinionUid(selectedUid)) return null;
    return ownedUnits.find((u) => u.uid === selectedUid) ?? null;
  }, [ownedUnits, selectedUid, isSummonedMinionUid]);

  useEffect(() => {
    if (selectedUid && isSummonedMinionUid(selectedUid)) {
      setSelectedUid(null);
    }
  }, [selectedUid, isSummonedMinionUid]);

  const isHeroInspectorVisible = Boolean(
    selectedUnit &&
      !isSummonedMinionUid(selectedUnit.uid) &&
      (phase === 'PREP' || (phase === 'BATTLE' && selectedUnit.location === 'bench'))
  );

  useEffect(() => {
    if (!isHeroInspectorVisible) return;
    const handleOutsidePointerDown = (e: PointerEvent) => {
      const box = heroInspectorRef.current;
      if (!box) return;
      if (e.target instanceof Node && !box.contains(e.target)) {
        dismissedUidOnPointerDownRef.current = selectedUidRef.current;
        setSelectedUid(null);
        window.setTimeout(() => {
          dismissedUidOnPointerDownRef.current = null;
        }, 250);
      }
    };
    window.addEventListener('pointerdown', handleOutsidePointerDown);
    return () => {
      window.removeEventListener('pointerdown', handleOutsidePointerDown);
    };
  }, [isHeroInspectorVisible]);

  useEffect(() => {
    if (!inspectedSynergyId) return;
    const handleOutsidePointerDown = (e: PointerEvent) => {
      const box = synergyPopupRef.current;
      if (!box) return;
      if (e.target instanceof Node && box.contains(e.target)) return;
      if (
        e.target instanceof Element &&
        e.target.closest('[data-mc-synergy-item="1"], [data-mc-synergy-panel="1"], [data-mc-synergy-toggle="1"]')
      ) {
        return;
      }
      dismissedSynergyOnPointerDownRef.current = true;
      setInspectedSynergyId(null);
      window.setTimeout(() => {
        dismissedSynergyOnPointerDownRef.current = false;
      }, 250);
    };
    window.addEventListener('pointerdown', handleOutsidePointerDown, true);
    return () => {
      window.removeEventListener('pointerdown', handleOutsidePointerDown, true);
    };
  }, [inspectedSynergyId]);

  useEffect(() => {
    const clearPointerInsidePanels = () => {
      pointerDownInsideShopRef.current = false;
      pointerDownInsideSynergyRef.current = false;
    };
    window.addEventListener('pointerup', clearPointerInsidePanels, true);
    window.addEventListener('pointercancel', clearPointerInsidePanels, true);
    window.addEventListener('blur', clearPointerInsidePanels);
    return () => {
      window.removeEventListener('pointerup', clearPointerInsidePanels, true);
      window.removeEventListener('pointercancel', clearPointerInsidePanels, true);
      window.removeEventListener('blur', clearPointerInsidePanels);
    };
  }, []);

  useEffect(() => {
    if (!shopOpen) {
      pointerDownInsideShopRef.current = false;
      return;
    }

    const isPointInRect = (x: number, y: number, rect: DOMRect) =>
      x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;

    const handleOutsidePointerDown = (e: PointerEvent) => {
      // Never auto-close while dragging a hero/tower or dragging to sell
      if (isDraggingRef.current || dragStateRef.current?.active || board3DDragRef.current) {
        return;
      }

      const target = e.target;
      const shopEl = shopPanelRef.current;
      const toggleEl = shopToggleBtnRef.current;

      const hitToggle =
        (toggleEl && target instanceof Node && toggleEl.contains(target)) ||
        (target instanceof Element && Boolean(target.closest('[data-mc-shop-toggle="1"]')));
      if (hitToggle) {
        pointerDownInsideShopRef.current = true;
        return;
      }

      const hitShopDom =
        (shopEl && target instanceof Node && shopEl.contains(target)) ||
        (target instanceof Element &&
          Boolean(
            target.closest(
              '[data-mc-shop-panel="1"], [data-mc-drop-sell="1"], [data-mc-gold-tooltip="1"]'
            )
          ));
      if (hitShopDom) {
        pointerDownInsideShopRef.current = true;
        return;
      }

      // Guard canvas pointer coordinates against the shop bounding box
      if (shopEl && target instanceof Element && target.tagName === 'CANVAS') {
        if (isPointInRect(e.clientX, e.clientY, shopEl.getBoundingClientRect())) {
          pointerDownInsideShopRef.current = true;
          return;
        }
      }

      if (pointerDownInsideShopRef.current) {
        return;
      }

      setIsShopCollapsed(true);
    };

    window.addEventListener('pointerdown', handleOutsidePointerDown, true);
    return () => {
      window.removeEventListener('pointerdown', handleOutsidePointerDown, true);
    };
  }, [shopOpen]);

  useEffect(() => {
    if (!synergyOpen) {
      pointerDownInsideSynergyRef.current = false;
      return;
    }

    const isPointInRect = (x: number, y: number, rect: DOMRect) =>
      x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;

    const handleOutsidePointerDown = (e: PointerEvent) => {
      // Never auto-close while dragging a hero/tower
      if (isDraggingRef.current || dragStateRef.current?.active || board3DDragRef.current) {
        return;
      }

      const target = e.target;
      const panelEl = synergyPanelRef.current;
      const toggleEl = synergyToggleBtnRef.current;

      const hitToggle =
        (toggleEl && target instanceof Node && toggleEl.contains(target)) ||
        (target instanceof Element && Boolean(target.closest('[data-mc-synergy-toggle="1"]')));
      if (hitToggle) {
        pointerDownInsideSynergyRef.current = true;
        return;
      }

      const hitPanelDom =
        (panelEl && target instanceof Node && panelEl.contains(target)) ||
        (target instanceof Element &&
          Boolean(target.closest('[data-mc-synergy-panel="1"], [data-mc-synergy-item="1"]')));
      if (hitPanelDom) {
        pointerDownInsideSynergyRef.current = true;
        return;
      }

      if (panelEl && target instanceof Element && target.tagName === 'CANVAS') {
        if (isPointInRect(e.clientX, e.clientY, panelEl.getBoundingClientRect())) {
          pointerDownInsideSynergyRef.current = true;
          return;
        }
      }

      if (pointerDownInsideSynergyRef.current) {
        return;
      }

      dismissedSynergyOnPointerDownRef.current = true;
      setSynergyOpen(false);
      setInspectedSynergyId(null);
      window.setTimeout(() => {
        dismissedSynergyOnPointerDownRef.current = false;
      }, 250);
    };

    window.addEventListener('pointerdown', handleOutsidePointerDown, true);
    return () => {
      window.removeEventListener('pointerdown', handleOutsidePointerDown, true);
    };
  }, [synergyOpen]);

  useEffect(() => {
    if (!inspectedMatchupKey) return;
    const handleOutsideMatchupPointer = (e: PointerEvent) => {
      const railEl = matchupRailRef.current;
      const target = e.target;
      if (railEl && target instanceof Node && railEl.contains(target)) {
        return;
      }
      if (target instanceof Element && target.closest('[data-mc-matchup-rail="1"]')) {
        return;
      }
      setInspectedMatchupKey(null);
    };
    window.addEventListener('pointerdown', handleOutsideMatchupPointer, true);
    return () => {
      window.removeEventListener('pointerdown', handleOutsideMatchupPointer, true);
    };
  }, [inspectedMatchupKey]);

  const nextOpponentBot = useMemo(() => {
    const aliveOthers = participants.filter(
      (p) => !p.isPlayer && !p.eliminated && p.hp > 0
    );
    if (aliveOthers.length === 0) return null;
    return (
      aliveOthers.find((b) => b.id === activeOpponentBotId) ??
      aliveOthers[round % aliveOthers.length]
    );
  }, [participants, activeOpponentBotId, round]);
  useEffect(() => {
    activeOpponentRef.current = nextOpponentBot;
  }, [nextOpponentBot]);

  const previewBotUnits = useMemo(() => {
    if (!nextOpponentBot) return [];
    const botIdx = BOT_PARTICIPANT_TEMPLATES.findIndex(
      (b) => b.id === nextOpponentBot.id
    );
    return generateBotArmy(round, Math.max(0, botIdx));
  }, [nextOpponentBot, round]);

  const activeBotTowers = useMemo<SummonedTower[]>(() => {
    if (creepKind || !nextOpponentBot || round < 10 || !nextOpponentBot.botTower) {
      return [];
    }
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

  const rankedParticipants = useMemo(
    () =>
      [...participants].sort((a, b) => {
        if (a.eliminated !== b.eliminated) return a.eliminated ? 1 : -1;
        if (a.eliminated && b.eliminated) {
          const rd = (b.eliminatedRound ?? 0) - (a.eliminatedRound ?? 0);
          if (rd !== 0) return rd;
          const ko = (b.koOrder ?? 0) - (a.koOrder ?? 0);
          if (ko !== 0) return ko;
        }
        if (b.hp !== a.hp) return b.hp - a.hp;
        return b.wins - a.wins;
      }),
    [participants]
  );
  const playerPlacement = Math.max(
    1,
    rankedParticipants.findIndex((p) => p.isPlayer) + 1
  );

  const isLocked = phase !== 'PREP' && phase !== 'BATTLE';
  const canInteractBenchAndShop = phase === 'PREP' || phase === 'BATTLE';
  const effectiveMaxDeployCap = MAX_DEPLOY_CAP + (extraSlotCardUsed ? 1 : 0);
  const upgradeCost = getEffectiveDeployUpgradeCost(deployCap, round);
  const isBoardFull = deployCap >= effectiveMaxDeployCap;
  const deployCapDisplay =
    deployCap > MAX_DEPLOY_CAP ? `${MAX_DEPLOY_CAP}+1` : String(deployCap);
  const aliveParticipantsCount = participants.filter(
    (p) => !p.eliminated && p.hp > 0
  ).length;
  const playerHp = participants.find((p) => p.isPlayer)?.hp ?? TACTICIAN_MAX_HP;

  const arenaBgmScene = useMemo<MiniChessBgmScene>(() => {
    if (phase === 'GAME_OVER') {
      return playerPlacement <= 2 ? 'arena_victory' : 'arena_defeat';
    }
    if (goGoChoices.length > 0) {
      return 'arena_aether';
    }
    if (phase === 'ROUND_RESULT') {
      return roundSummary?.won ? 'arena_result_win' : 'arena_result_loss';
    }
    if (phase === 'BATTLE') {
      if (creepKind === 'boss' || aliveParticipantsCount <= 2 || round >= 9) {
        return 'arena_boss';
      }
      return 'arena_battle';
    }
    if (creepKind === 'boss' || aliveParticipantsCount <= 2 || playerHp <= 30) {
      return 'arena_prep_tense';
    }
    return 'arena_prep';
  }, [phase, goGoChoices.length, playerPlacement, roundSummary?.won, creepKind, aliveParticipantsCount, round, playerHp]);

  useEffect(() => {
    if (!bgmEnabled) {
      stopMiniChessBgm();
      return;
    }
    startMiniChessBgmScene(true, arenaBgmScene);
  }, [bgmEnabled, arenaBgmScene]);

  const activeOpponentName = creepKind
    ? creepKind === 'boss'
      ? mc.creepBossName
      : creepKind === 'mid_monster'
        ? mc.creepMidMonsterName
        : creepKind === 'mid_gold_hp'
          ? mc.creepMidName
          : mc.creepNormalName
    : nextOpponentBot?.name ?? 'Bot';

  // Actions
  const handleToggleShopLock = () => {
    const next = !shopLockedRef.current;
    shopLockedRef.current = next;
    setShopLocked(next);
  };

  const handleRerollShop = () => {
    if (isLocked || shopLocked) return;
    unlockMiniChessAudio();
    if (freeRerolls > 0) {
      setFreeRerolls((v) => v - 1);
      setShopSlots(rollShopSlots(round));
      playMiniChessSfx('buy', isSoundEnabled);
      return;
    }
    if (gold < REROLL_COST) {
      showNotice(mc.noticeNeedGoldReroll.replace('{cost}', String(REROLL_COST)));
      return;
    }
    applyGoldDelta(-REROLL_COST);
    setShopSlots(rollShopSlots(round));
    playMiniChessSfx('buy', isSoundEnabled);
  };

  const handleUpgradeCapacity = () => {
    if (isLocked) return;
    unlockMiniChessAudio();
    if (isBoardFull) {
      showNotice(mc.noticeCapMax.replace('{max}', String(effectiveMaxDeployCap)));
      return;
    }
    if (gold < upgradeCost) {
      showNotice(mc.noticeNeedGoldCap.replace('{cost}', String(upgradeCost)));
      return;
    }
    const nextCap = Math.min(effectiveMaxDeployCap, deployCap + 1);
    applyGoldDelta(-upgradeCost);
    deployCapRef.current = nextCap;
    setDeployCap(nextCap);
    playMiniChessSfx('place', isSoundEnabled);
    showNotice(mc.noticeCapUp.replace('{cap}', String(nextCap)));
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
      showNotice(
        result.reason === 'no_gold'
          ? mc.noticeNoGoldHero.replace('{hero}', HERO_BY_ID[slot.heroId].name)
          : mc.noticeBenchFull
      );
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
      playMiniChessSfx('merge', isSoundEnabled);
      triggerMergeHighlight(result.mergedUnitUids);
      showNotice(
        mc.noticeAutoMerge
          .replace('{hero}', HERO_BY_ID[slot.heroId].name)
          .replace('{stars}', renderStarsText(result.mergedStar))
      );
      if (result.mergedUnitUids[0]) setSelectedUid(result.mergedUnitUids[0]);
    } else {
      playMiniChessSfx('buy', isSoundEnabled);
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

  const sellUnitByUid = useCallback(
    (unitUid: string, options?: { benchOnly?: boolean }): boolean => {
      if (!unitUid || isSummonedMinionUid(unitUid)) return false;
      if (sellingUidsRef.current.has(unitUid)) return false;
      const liveUnit = ownedUnitsRef.current.find((u) => u.uid === unitUid);
      if (!liveUnit) return false;
      if (options?.benchOnly && liveUnit.location !== 'bench') return false;
      const curPhase = phaseRef.current;
      if (curPhase !== 'PREP' && !(curPhase === 'BATTLE' && liveUnit.location === 'bench')) {
        return false;
      }

      sellingUidsRef.current.add(unitUid);
      try {
        const sellVal = getHeroSellPrice(liveUnit);
        const heroName = HERO_BY_ID[liveUnit.heroId].name;
        const next = normalizeBenchSlots(
          ownedUnitsRef.current.filter((u) => u.uid !== unitUid)
        );
        ownedUnitsRef.current = next;
        setOwnedUnits(next);
        applyGoldDelta(sellVal);
        setSelectedUid((prev) => (prev === unitUid ? null : prev));
        playMiniChessSfx('sell', soundEnabledRef.current);
        showNotice(
          mc.noticeSold
            .replace('{hero}', heroName)
            .replace('{val}', String(sellVal))
        );
        return true;
      } finally {
        sellingUidsRef.current.delete(unitUid);
      }
    },
    [applyGoldDelta, isSummonedMinionUid, mc.noticeSold, showNotice]
  );

  const handleSellSelected = () => {
    const uid = selectedUidRef.current ?? selectedUnit?.uid;
    if (!uid) return;
    unlockMiniChessAudio();
    sellUnitByUid(uid);
  };

  const handleToggleDeploySelected = () => {
    if (isLocked || !selectedUnit) return;
    unlockMiniChessAudio();
    if (selectedUnit.location === 'board') {
      const freeBench = findFreeBenchIndex(ownedUnitsRef.current);
      if (freeBench < 0) {
        showNotice(mc.noticeBenchFullShort);
        return;
      }
      const next = ownedUnitsRef.current.map((u) =>
        u.uid === selectedUnit.uid
          ? { ...u, location: 'bench' as const, row: -1, col: -1, benchIndex: freeBench }
          : u
      );
      ownedUnitsRef.current = next;
      setOwnedUnits(next);
      playMiniChessSfx('place', isSoundEnabled);
      setSelectedUid(null);
      return;
    }

    const curBoard = ownedUnitsRef.current.filter((u) => u.location === 'board');
    if (curBoard.length >= deployCapRef.current) {
      showNotice(
        mc.noticeBoardFullShort
          .replace('{cur}', String(curBoard.length))
          .replace('{max}', String(deployCapRef.current))
      );
      return;
    }
    for (let r = PLAYER_ZONE_MIN_ROW; r < BOARD_ROWS; r++) {
      for (let c = 0; c < BOARD_COLS; c++) {
        if (
          !curBoard.some((u) => u.row === r && u.col === c) &&
          !placedTowersRef.current.some((t) => t.row === r && t.col === c)
        ) {
          const next = ownedUnitsRef.current.map((u) =>
            u.uid === selectedUnit.uid
              ? { ...u, location: 'board' as const, row: r, col: c, benchIndex: -1 }
              : u
          );
          ownedUnitsRef.current = next;
          setOwnedUnits(next);
          playMiniChessSfx('place', isSoundEnabled);
          setSelectedUid(null);
          return;
        }
      }
    }
  };

  // Drag-and-drop helpers
  const moveTowerToBoard = useCallback(
    (towerId: string, row: number, col: number) => {
      if (phaseRef.current !== 'PREP') return;
      if (!isPlayerZoneRow(row) || !Number.isInteger(col) || col < 0 || col >= BOARD_COLS) {
        showNotice(mc.towerEmptyTileOnly);
        return;
      }
      if (ownedUnitsRef.current.some((u) => u.location === 'board' && u.row === row && u.col === col)) {
        showNotice(mc.towerEmptyTileOnly);
        return;
      }
      if (summonedTowersRef.current.some((tw) => tw.id !== towerId && tw.row === row && tw.col === col)) {
        showNotice(mc.towerEmptyTileOnly);
        return;
      }
      if (placedTowersRef.current.some((t) => t.tower.id !== towerId && t.row === row && t.col === col)) {
        showNotice(mc.towerEmptyTileOnly);
        return;
      }
      const next = summonedTowersRef.current.map((tw) =>
        tw.id === towerId ? { ...tw, row, col } : tw
      );
      summonedTowersRef.current = next;
      setSummonedTowers(next);
      playMiniChessSfx('place', soundEnabledRef.current);
      setSelectedUid(null);
    },
    [mc.towerEmptyTileOnly, showNotice]
  );

  const moveOrSwapUnitToBench = useCallback(
    (unitUid: string, benchIdx: number) => {
      const curPhase = phaseRef.current;
      if (curPhase !== 'PREP' && curPhase !== 'BATTLE') return;
      if (summonedTowersRef.current.some((tw) => tw.id === unitUid)) {
        showNotice(mc.towerEmptyTileOnly);
        return;
      }
      const currentOwned = ownedUnitsRef.current;
      const dragged = currentOwned.find((u) => u.uid === unitUid);
      if (!dragged) return;
      if (curPhase === 'BATTLE' && dragged.location !== 'bench') return;

      const targetBenchIdx =
        Number.isInteger(benchIdx) && benchIdx >= 0 && benchIdx < BENCH_CAPACITY
          ? benchIdx
          : findFreeBenchIndex(currentOwned);
      if (targetBenchIdx < 0) {
        showNotice(mc.noticeBenchFullShort);
        return;
      }

      const unitInSlot =
        currentOwned.find(
          (u) => u.location === 'bench' && u.benchIndex === targetBenchIdx
        ) ?? null;
      if (unitInSlot?.uid === dragged.uid) return;

      const next = currentOwned.map((u) => {
        if (u.uid === dragged.uid) {
          return {
            ...u,
            location: 'bench' as const,
            row: -1,
            col: -1,
            benchIndex: targetBenchIdx,
          };
        }
        if (unitInSlot && u.uid === unitInSlot.uid) {
          return {
            ...u,
            location: dragged.location,
            row: dragged.row,
            col: dragged.col,
            benchIndex: dragged.benchIndex,
          };
        }
        return u;
      });
      ownedUnitsRef.current = next;
      setOwnedUnits(next);
      playMiniChessSfx('place', soundEnabledRef.current);
      setSelectedUid(dragged.uid);
    },
    [mc.noticeBenchFullShort, mc.towerEmptyTileOnly, showNotice]
  );

  const moveOrSwapUnitToBoard = useCallback(
    (unitUid: string, row: number, col: number) => {
      if (phaseRef.current !== 'PREP') return;
      if (summonedTowersRef.current.some((tw) => tw.id === unitUid)) {
        moveTowerToBoard(unitUid, row, col);
        return;
      }
      if (!isPlayerZoneRow(row) || !Number.isInteger(col) || col < 0 || col >= BOARD_COLS) {
        showNotice(mc.noticePlayerZoneOnly);
        return;
      }
      const currentOwned = ownedUnitsRef.current;
      const dragged = currentOwned.find((u) => u.uid === unitUid);
      if (!dragged) {
        setSelectedUid(null);
        showNotice(
          language === 'en'
            ? 'Selected unit is no longer available. Please select a unit again.'
            : 'Unit terpilih sudah berubah/tidak ditemukan. Pilih ulang unit.'
        );
        return;
      }
      const towerCollision =
        placedTowersRef.current.some((t) => t.row === row && t.col === col) ||
        summonedTowersRef.current.some((tw) => tw.row === row && tw.col === col);
      if (towerCollision) {
        showNotice(mc.towerEmptyTileOnly);
        return;
      }
      const curBoard = currentOwned.filter((u) => u.location === 'board');
      const occupant = curBoard.find((u) => u.row === row && u.col === col) ?? null;
      if (occupant?.uid === dragged.uid) return;

      if (!occupant && dragged.location === 'bench' && curBoard.length >= deployCapRef.current) {
        showNotice(
          mc.noticeBoardFull
            .replace('{cur}', String(curBoard.length))
            .replace('{max}', String(deployCapRef.current))
        );
        return;
      }

      const next = currentOwned.map((u) => {
        if (u.uid === dragged.uid) {
          return { ...u, location: 'board' as const, row, col, benchIndex: -1 };
        }
        if (occupant && u.uid === occupant.uid) {
          return {
            ...u,
            location: dragged.location,
            row: dragged.row,
            col: dragged.col,
            benchIndex: dragged.benchIndex,
          };
        }
        return u;
      });
      ownedUnitsRef.current = next;
      setOwnedUnits(next);
      playMiniChessSfx('place', soundEnabledRef.current);
      setSelectedUid(dragged.uid);
    },
    [language, mc.noticeBoardFull, mc.noticePlayerZoneOnly, mc.towerEmptyTileOnly, moveTowerToBoard, showNotice]
  );

  const handle3DTileClick = useCallback(
    (row: number, col: number) => {
      if (phaseRef.current !== 'PREP') return;
      if (dismissedSynergyOnPointerDownRef.current) {
        dismissedSynergyOnPointerDownRef.current = false;
        return;
      }
      const curSelected = selectedUidRef.current;
      if (!isPlayerZoneRow(row) || !Number.isInteger(col) || col < 0 || col >= BOARD_COLS) {
        if (curSelected) {
          showNotice(mc.noticePlayerZoneOnly);
        }
        return;
      }
      const occupant = ownedUnitsRef.current.find(
        (u) => u.location === 'board' && u.row === row && u.col === col
      );
      if (occupant) {
        if (dismissedUidOnPointerDownRef.current === occupant.uid) {
          dismissedUidOnPointerDownRef.current = null;
          setSelectedUid(null);
          return;
        }
        dismissedUidOnPointerDownRef.current = null;
        setSelectedUid((prev) => (prev === occupant.uid ? null : occupant.uid));
        playMiniChessSfx('place', soundEnabledRef.current);
        return;
      }
      dismissedUidOnPointerDownRef.current = null;
      const towerOcc =
        placedTowersRef.current.some((t) => t.row === row && t.col === col) ||
        summonedTowersRef.current.some((tw) => tw.row === row && tw.col === col);
      if (towerOcc) {
        if (curSelected) {
          showNotice(mc.towerEmptyTileOnly);
        } else {
          setSelectedUid(null);
        }
        return;
      }
      if (curSelected) {
        moveOrSwapUnitToBoard(curSelected, row, col);
      } else {
        setSelectedUid(null);
      }
    },
    [mc.noticePlayerZoneOnly, mc.towerEmptyTileOnly, moveOrSwapUnitToBoard, showNotice]
  );

  const handle3DContextLost = useCallback(() => {
    setWebglFailed(true);
  }, []);

  const handle3DQualityDrop = useCallback(
    (reason: 'low_fps' | 'context_lost') => {
      if (reason === 'low_fps') {
        setArena3dQuality('low');
        try {
          window.sessionStorage.setItem('aether_chess_3d_quality', 'low');
        } catch {
          // Ignore storage access errors
        }
        showNotice(
          language === 'en'
            ? '3D switched to Eco mode (DPR 1.0, shadows off) for smoother FPS.'
            : 'Mode 3D beralih ke Eco (DPR 1.0, shadow mati) agar FPS lebih mulus.'
        );
      } else {
        setWebglFailed(true);
      }
    },
    [language, showNotice]
  );

  const detectDropTargetAtPoint = useCallback((clientX: number, clientY: number) => {
    const el = document.elementFromPoint(clientX, clientY);
    if (!el) return null;
    const sellTarget = el.closest<HTMLElement>('[data-mc-drop-sell]');
    if (sellTarget) {
      return { kind: 'sell' as const };
    }
    // Check bench overlay BEFORE full-bleed 3D board raycast so floating bench always receives drops
    const benchCell = el.closest<HTMLElement>('[data-mc-drop-bench]');
    if (benchCell) {
      const index = Number(benchCell.dataset.benchIndex);
      if (Number.isInteger(index) && index >= 0 && index < BENCH_CAPACITY) {
        return { kind: 'bench' as const, index };
      }
    }
    const benchBar = el.closest<HTMLElement>('[data-mc-drop-bench-bar]');
    if (benchBar) {
      return { kind: 'bench' as const, index: -1 };
    }
    if (el.closest('[data-mc-hud-block="1"]')) {
      return null;
    }
    if (phaseRef.current === 'PREP') {
      const boardCell = el.closest<HTMLElement>('[data-mc-drop-board]');
      if (boardCell) {
        const row = Number(boardCell.dataset.row);
        const col = Number(boardCell.dataset.col);
        if (
          Number.isInteger(row) &&
          Number.isInteger(col) &&
          isPlayerZoneRow(row) &&
          col >= 0 &&
          col < BOARD_COLS
        ) {
          return { kind: 'board' as const, row, col };
        }
        return null;
      }
      const cell3D = board3DHitTestRef.current?.(clientX, clientY);
      if (cell3D) {
        return { kind: 'board' as const, row: cell3D.row, col: cell3D.col };
      }
    }
    return null;
  }, []);

  const handleUnitPointerDown = (
    e: React.PointerEvent,
    unitUid: string,
    kind: 'hero' | 'tower' = 'hero'
  ) => {
    if (isSummonedMinionUid(unitUid)) return;
    const curPhase = phaseRef.current;
    if (curPhase !== 'PREP') {
      if (
        curPhase !== 'BATTLE' ||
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
  };

  useEffect(() => {
    if (!dragState) return;
    const onMove = (e: PointerEvent) => {
      const cur = dragStateRef.current;
      if (!cur || e.pointerId !== cur.pointerId) return;
      if (!cur.active && Math.hypot(e.clientX - cur.startX, e.clientY - cur.startY) < 8) return;
      const hoverTarget = detectDropTargetAtPoint(e.clientX, e.clientY);
      setDragState((prev) =>
        prev && prev.pointerId === e.pointerId
          ? { ...prev, active: true, currentX: e.clientX, currentY: e.clientY, hoverTarget }
          : prev
      );
    };
    const onUp = (e: PointerEvent) => {
      const cur = dragStateRef.current;
      if (!cur || e.pointerId !== cur.pointerId) return;
      if (cur.active) {
        suppressClickRef.current = true;
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 90);
        const dropTarget = detectDropTargetAtPoint(e.clientX, e.clientY) ?? cur.hoverTarget;
        if (dropTarget?.kind === 'sell' && cur.kind === 'hero') {
          sellUnitByUid(cur.unitUid, { benchOnly: true });
        } else if (cur.kind === 'tower') {
          if (phaseRef.current === 'PREP' && dropTarget?.kind === 'board') {
            moveTowerToBoard(cur.unitUid, dropTarget.row, dropTarget.col);
          } else if (dropTarget?.kind === 'bench') {
            showNotice(mc.towerEmptyTileOnly);
          }
        } else if (phaseRef.current === 'PREP' && dropTarget?.kind === 'board') {
          moveOrSwapUnitToBoard(cur.unitUid, dropTarget.row, dropTarget.col);
        } else if (dropTarget?.kind === 'bench') {
          moveOrSwapUnitToBench(cur.unitUid, dropTarget.index);
        }
      }
      setDragState(null);
    };
    const onCancel = () => setDragState(null);

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
    };
  }, [Boolean(dragState), detectDropTargetAtPoint, mc.towerEmptyTileOnly, moveOrSwapUnitToBench, moveOrSwapUnitToBoard, moveTowerToBoard, sellUnitByUid, showNotice]);

  // Aether Card & Creep Rewards
  const handlePickGoGoCard = (card: GoGoCardDef) => {
    if (phase !== 'PREP' || goGoChoices.length === 0) return;
    unlockMiniChessAudio();
    playMiniChessSfx('cardPick', isSoundEnabled);
    switch (card.id) {
      case 'random_faction': {
        if (card.bonusFaction) {
          const picked = card.bonusFaction;
          setBonusFactions((prev) => {
            const next = [...prev, picked];
            bonusFactionsRef.current = next;
            return next;
          });
          showNotice(
            mc.cardFactionApplied.replace('{faction}', FACTIONS[picked].name)
          );
        }
        break;
      }
      case 'extra_slot':
        setExtraSlotCardAppeared(true);
        extraSlotCardAppearedRef.current = true;
        setExtraSlotCardUsed(true);
        extraSlotCardUsedRef.current = true;
        setDeployCap((p) => {
          const next = Math.min(MAX_DEPLOY_CAP + 1, p + 1);
          deployCapRef.current = next;
          return next;
        });
        applyGoldDelta(2);
        showNotice(mc.cardExtraSlot);
        break;
      case 'archer_tower_role': {
        if (summonedTowersRef.current.length >= 1) {
          applyGoldDelta(6);
          setTeamCreepBuffs((prev) => ({ ...prev, atkPct: prev.atkPct + 0.12 }));
          showNotice(mc.cardTowerBonusApplied);
        } else {
          const tower = createRandomSummonedTower(card.towerRole);
          setSummonedTowers((prev) => {
            if (prev.length >= 1) return prev;
            const next = [...prev, tower];
            summonedTowersRef.current = next;
            return next;
          });
          showNotice(
            mc.cardTowerRoleApplied.replace('{role}', ROLES[tower.role].name)
          );
        }
        break;
      }
    }
    setOfferedGoGoRounds((prev) => [...prev, round]);
    setGoGoChoices([]);
    setPhase('PREP');
  };

  const consumeHeadPendingReward = () => {
    setPendingRewards((prev) => {
      const next = prev.slice(1);
      if (next.length === 0) setIsRewardModalOpen(false);
      return next;
    });
  };

  const handlePickNormalCreepBuff = (buff: CreepBuffDef) => {
    if (!activePendingReward) return;
    unlockMiniChessAudio();
    playMiniChessSfx('cardPick', isSoundEnabled);
    if (buff.id === 'creep_atk') {
      setTeamCreepBuffs((prev) => ({ ...prev, atkPct: prev.atkPct + 0.15 }));
    } else if (buff.id === 'creep_def') {
      setTeamCreepBuffs((prev) => ({ ...prev, defPct: prev.defPct + 0.15 }));
      setBuffs((prev) => ({ ...prev, flatShield: prev.flatShield + 110 }));
    } else {
      setTeamCreepBuffs((prev) => ({ ...prev, atkSpeedPct: prev.atkSpeedPct + 0.2 }));
    }
    showNotice(mc.creepBuffAppliedNotice.replace('{title}', language === 'en' ? buff.titleEn : buff.title));
    consumeHeadPendingReward();
  };

  const handlePickMidCreepHero = (chosenHero: HeroDef) => {
    if (activePendingReward?.mode !== 'mid_gold_hp') return;
    unlockMiniChessAudio();
    const res = grantTwoStarHeroReward(ownedUnitsRef.current, chosenHero.id, summonedTowersRef.current);
    if (res.granted) {
      ownedUnitsRef.current = res.units;
      setOwnedUnits(res.units);
      if (res.mergedStar) {
        triggerMergeHighlight(res.mergedUnitUids);
        playMiniChessSfx('merge', isSoundEnabled);
      } else {
        playMiniChessSfx('cardPick', isSoundEnabled);
      }
      if (res.grantedUid) setSelectedUid(res.grantedUid);
    } else {
      applyGoldDelta(res.fallbackGold);
      playMiniChessSfx('sell', isSoundEnabled);
    }
    const msg = res.granted
      ? res.mergedStar === 3
        ? mc.creepMidHeroMerged.replace('{hero}', chosenHero.name)
        : res.placedOnBoardTemporarily
          ? mc.creepMidHeroBoardTemp.replace('{hero}', chosenHero.name)
          : mc.creepMidHeroAdded.replace('{hero}', chosenHero.name)
      : mc.creepMidHeroBenchFull
          .replace('{hero}', chosenHero.name)
          .replace('{gold}', String(res.fallbackGold));
    showNotice(msg);
    consumeHeadPendingReward();
  };

  const handlePickMidMonsterReward = (choice: MidMonsterRewardDef) => {
    if (activePendingReward?.mode !== 'mid_monster_reward') return;
    unlockMiniChessAudio();
    playMiniChessSfx('cardPick', isSoundEnabled);
    switch (choice.id) {
      case 'mid_hp_boost':
        setParticipants((prev) =>
          prev.map((p) =>
            p.isPlayer ? { ...p, maxHp: p.maxHp + 20, hp: p.hp + 20 } : p
          )
        );
        break;
      case 'mid_gold_burst':
        applyGoldDelta(18);
        break;
      case 'mid_sustain_aura':
        setTeamCreepBuffs((prev) => ({
          ...prev,
          commanderRegenPerRound: prev.commanderRegenPerRound + 2,
          commanderGoldPerRound: prev.commanderGoldPerRound + 1,
        }));
        break;
    }
    showNotice(
      mc.creepMidMonsterAppliedNotice.replace(
        '{title}',
        language === 'en' ? choice.titleEn : choice.title
      )
    );
    consumeHeadPendingReward();
  };

  const handlePickBossSpecialOffer = (offer: SpecialOfferDef) => {
    if (activePendingReward?.mode !== 'boss_special_offer') return;
    unlockMiniChessAudio();
    playMiniChessSfx('cardPick', isSoundEnabled);
    switch (offer.id) {
      case 'offer_aether_crown':
        if (!extraSlotCardUsedRef.current && deployCapRef.current <= MAX_DEPLOY_CAP) {
          setExtraSlotCardAppeared(true);
          extraSlotCardAppearedRef.current = true;
          setExtraSlotCardUsed(true);
          extraSlotCardUsedRef.current = true;
          setDeployCap((p) => {
            const next = Math.min(MAX_DEPLOY_CAP + 1, p + 1);
            deployCapRef.current = next;
            return next;
          });
          applyGoldDelta(6);
          setBuffs((p) => ({ ...p, flatShield: p.flatShield + 220 }));
        } else {
          setBuffs((p) => ({ ...p, flatShield: p.flatShield + 260 }));
          setTeamCreepBuffs((p) => ({ ...p, hpPct: p.hpPct + 0.15 }));
          applyGoldDelta(8);
        }
        break;
      case 'offer_warlord':
        setTeamCreepBuffs((p) => ({
          ...p,
          atkPct: p.atkPct + 0.28,
          atkSpeedPct: p.atkSpeedPct + 0.22,
        }));
        break;
      case 'offer_titan_aegis':
        setTeamCreepBuffs((p) => ({ ...p, hpPct: p.hpPct + 0.35 }));
        setBuffs((p) => ({ ...p, flatShield: p.flatShield + 250 }));
        setParticipants((prev) =>
          prev.map((p) =>
            p.isPlayer ? { ...p, hp: Math.min(p.maxHp, p.hp + 15) } : p
          )
        );
        break;
    }
    showNotice(mc.creepSpecialAppliedNotice.replace('{title}', language === 'en' ? offer.titleEn : offer.title));
    consumeHeadPendingReward();
  };

  // Round Loop
  const advanceFromRound = useCallback(
    (completedRound: number, latestParticipants: ParticipantState[]) => {
      const nextRound = completedRound + 1;
      const aliveBots = latestParticipants.filter((p) => !p.isPlayer && !p.eliminated);
      if (aliveBots.length > 0) {
        setActiveOpponentBotId(aliveBots[nextRound % aliveBots.length].id);
      }

      const deferredMerge = resolveAutoMerges(ownedUnitsRef.current);
      if (deferredMerge.highestMergedStar) {
        const normalized = normalizeBenchSlots(deferredMerge.units);
        ownedUnitsRef.current = normalized;
        setOwnedUnits(normalized);
        playMiniChessSfx('merge', soundEnabledRef.current);
        triggerMergeHighlight(deferredMerge.mergedUnitUids);
        const mergedHero = normalized.find((u) => deferredMerge.mergedUnitUids.includes(u.uid));
        if (mergedHero) {
          showNotice(
            mc.noticeAutoMerge
              .replace('{hero}', HERO_BY_ID[mergedHero.heroId].name)
              .replace('{stars}', renderStarsText(deferredMerge.highestMergedStar))
          );
        }
      }

      setSelectedUid(null);
      setInspectedMatchupKey(null);
      setRound(nextRound);
      if (!shopLockedRef.current) setShopSlots(rollShopSlots(nextRound));
      battleUnitsRef.current = [];
      botMirrorSimRef.current = null;
      playerDuelMetaRef.current = null;
      setBattleUnits([]);
      setPopups([]);
      setRoundSummary(null);
      setPlayerDuelResult(null);
      setBotDuelMatchup(null);
      setPrepSecondsLeft(25);

      const maxAllowedCap = MAX_DEPLOY_CAP + (extraSlotCardUsedRef.current ? 1 : 0);
      if (autoSlotGrantedRoundRef.current < nextRound) {
        autoSlotGrantedRoundRef.current = nextRound;
        let nextCap = deployCapRef.current;
        let autoAdded = 0;
        let loopGuard = 0;
        while (
          nextCap < maxAllowedCap &&
          getEffectiveDeployUpgradeCost(nextCap, nextRound) <= 0 &&
          loopGuard < 3
        ) {
          nextCap += 1;
          autoAdded += 1;
          loopGuard += 1;
        }
        if (autoAdded > 0) {
          deployCapRef.current = nextCap;
          setDeployCap(nextCap);
          const capText =
            nextCap > MAX_DEPLOY_CAP ? `${MAX_DEPLOY_CAP}+1` : String(nextCap);
          showNotice(mc.noticeAutoSlotAdded.replace('{cap}', capText));
        }
      }

      if (
        (GO_GO_CARD_ROUNDS as readonly number[]).includes(nextRound) &&
        !offeredGoGoRounds.includes(nextRound)
      ) {
        const rolled = rollGoGoCardOptions(extraSlotCardAppearedRef.current ? ['extra_slot'] : []);
        if (rolled.some((c) => c.id === 'extra_slot')) setExtraSlotCardAppeared(true);
        setGoGoChoices(rolled);
        setPhase('PREP');
      } else {
        setPhase('PREP');
      }
    },
    [mc.noticeAutoMerge, mc.noticeAutoSlotAdded, offeredGoGoRounds, showNotice, triggerMergeHighlight]
  );

  const finalizeBattleRound = useCallback(
    (finalUnits: BattleUnit[], rawWinner: 'player' | 'bot') => {
      clearBattleTimer();
      const currentRound = roundRef.current;
      const creepRoundKind = getCreepRoundKind(currentRound);
      const isCreepRound = creepRoundKind !== null;
      const opponent = activeOpponentRef.current;

      const allySurv = finalUnits.filter((u) => u.team === 'player' && u.currentHp > 0 && !u.isSummonedMinion);
      const enemySurv = finalUnits.filter((u) => u.team === 'bot' && u.currentHp > 0 && !u.isSummonedMinion);
      const playerDmgDealt = computeBattleDamageFromUnits(finalUnits, rawWinner);

      const playerWon = rawWinner === 'player';
      const nextParticipants = participantsRef.current.map((p) => ({ ...p }));
      const playerEntry = nextParticipants.find((p) => p.isPlayer)!;
      const botEntry = !isCreepRound && opponent ? nextParticipants.find((p) => p.id === opponent.id) ?? null : null;

      let hpDelta = 0;
      let oppHpDelta = 0;
      if (isCreepRound) {
        if (playerWon) {
          playerEntry.wins += 1;
        } else {
          const dmg = creepRoundKind === 'boss' ? 12 : 8;
          hpDelta = -dmg;
          playerEntry.losses += 1;
          playerEntry.hp = Math.max(0, playerEntry.hp - dmg);
          if (playerEntry.hp === 0) {
            markParticipantEliminated(playerEntry, currentRound);
          }
        }
      } else if (playerWon) {
        const dmg = playerDmgDealt;
        oppHpDelta = -dmg;
        playerEntry.wins += 1;
        if (botEntry) {
          botEntry.losses += 1;
          botEntry.hp = Math.max(0, botEntry.hp - dmg);
          if (botEntry.hp === 0) {
            markParticipantEliminated(botEntry, currentRound);
          }
        }
      } else {
        const dmg = playerDmgDealt;
        hpDelta = -dmg;
        playerEntry.losses += 1;
        playerEntry.hp = Math.max(0, playerEntry.hp - dmg);
        if (playerEntry.hp === 0) {
          markParticipantEliminated(playerEntry, currentRound);
        }
        if (botEntry) botEntry.wins += 1;
      }

      const otherUpdates: string[] = [];
      const sim = botMirrorSimRef.current;
      if (!isCreepRound && sim && sim.round === currentRound) {
        while (!sim.finished && sim.tick < MAX_BATTLE_TICKS) {
          sim.tick += 1;
          const simOut = stepBattleTick(sim.units, sim.tick, languageRef.current, sim.rng);
          sim.units = simOut.units;
          sim.aAliveUnits = simOut.units.filter(
            (u) => u.team === 'player' && u.currentHp > 0 && !u.isSummonedMinion
          ).length;
          sim.bAliveUnits = simOut.units.filter(
            (u) => u.team === 'bot' && u.currentHp > 0 && !u.isSummonedMinion
          ).length;
          if (simOut.winner) {
            sim.winnerSide = simOut.winner === 'player' ? 'a' : 'b';
          } else if (sim.tick >= MAX_BATTLE_TICKS) {
            const aSum = simOut.units
              .filter((u) => u.team === 'player' && u.currentHp > 0 && !u.isSummonedMinion)
              .reduce((s, u) => s + u.currentHp, 0);
            const bSum = simOut.units
              .filter((u) => u.team === 'bot' && u.currentHp > 0 && !u.isSummonedMinion)
              .reduce((s, u) => s + u.currentHp, 0);
            sim.winnerSide = aSum >= bSum ? 'a' : 'b';
          }
          if (sim.winnerSide) {
            sim.finished = true;
            sim.finishTick = sim.tick;
            sim.units = simOut.units.filter((u) => !u.isSummonedMinion);
            sim.dmg = computeBattleDamageFromUnits(
              sim.units,
              sim.winnerSide === 'a' ? 'player' : 'bot'
            );
          }
        }

        if (sim.finished && sim.winnerSide && !sim.applied) {
          sim.applied = true;
          const aEntry = nextParticipants.find((p) => p.id === sim.aId);
          const bEntry = !sim.bIsMirror
            ? nextParticipants.find((p) => p.id === sim.bId)
            : undefined;
          if (sim.winnerSide === 'a') {
            if (aEntry) aEntry.wins += 1;
            if (bEntry) {
              bEntry.losses += 1;
              bEntry.hp = Math.max(0, bEntry.hp - sim.dmg);
              if (bEntry.hp === 0) markParticipantEliminated(bEntry, currentRound);
            }
          } else {
            if (aEntry) {
              aEntry.losses += 1;
              aEntry.hp = Math.max(0, aEntry.hp - sim.dmg);
              if (aEntry.hp === 0) markParticipantEliminated(aEntry, currentRound);
            }
            if (bEntry) bEntry.wins += 1;
          }
        }

        if (sim.winnerSide) {
          const aEntry = nextParticipants.find((p) => p.id === sim.aId);
          const bEntry = nextParticipants.find((p) => p.id === sim.bId);
          const winnerName = sim.winnerSide === 'a' ? sim.aName : sim.bName;
          const loserName = sim.winnerSide === 'a' ? sim.bName : sim.aName;
          otherUpdates.push(
            languageRef.current === 'en'
              ? `${winnerName} beat ${loserName}`
              : `${winnerName} mengalahkan ${loserName}`
          );
          setBotDuelMatchup({
            id: 'bot_duel',
            round: currentRound,
            kind: 'pvp_bot',
            aId: sim.aId,
            aName: sim.aName,
            bId: sim.bId,
            bName: sim.bName,
            bIsMirror: sim.bIsMirror,
            aStartUnits: sim.aStartUnits,
            bStartUnits: sim.bStartUnits,
            aAliveUnits: sim.aAliveUnits,
            bAliveUnits: sim.bAliveUnits,
            aHp: aEntry?.hp ?? sim.aStartHp,
            bHp: bEntry?.hp ?? sim.bStartHp,
            aMaxHp: aEntry?.maxHp ?? TACTICIAN_MAX_HP,
            bMaxHp: bEntry?.maxHp ?? TACTICIAN_MAX_HP,
            aHpDelta: sim.winnerSide === 'a' ? 0 : -sim.dmg,
            bHpDelta: sim.winnerSide === 'b' ? 0 : sim.bIsMirror ? 0 : -sim.dmg,
            damageDealt: sim.dmg,
            status: 'finished',
            winnerId: sim.winnerSide === 'a' ? sim.aId : sim.bId,
            tick: sim.finishTick ?? sim.tick,
          });
        }
      }

      const baseGoldEarned =
        isCreepRound && (creepRoundKind === 'boss' || creepRoundKind === 'mid_monster') && playerWon
          ? ROUND_BASE_GOLD_BOSS_WIN
          : playerWon
            ? ROUND_BASE_GOLD_WIN
            : ROUND_BASE_GOLD_LOSS;
      const interestEarned = calculateGoldInterest(goldRef.current);
      const sustainGold = teamCreepBuffsRef.current.commanderGoldPerRound;
      const sustainRegen = teamCreepBuffsRef.current.commanderRegenPerRound;
      if (sustainRegen > 0 && !playerEntry.eliminated) {
        const beforeHp = playerEntry.hp;
        playerEntry.hp = Math.min(playerEntry.maxHp, playerEntry.hp + sustainRegen);
        hpDelta += playerEntry.hp - beforeHp;
      }
      const commanderGoldEarned =
        getCommanderEffects(commanderIdRef.current, currentRound).roundGoldBonus + sustainGold;
      const goldEarned = baseGoldEarned + interestEarned + commanderGoldEarned;

      participantsRef.current = nextParticipants;
      setParticipants(nextParticipants);
      applyGoldDelta(goldEarned);

      const aliveCount = nextParticipants.filter((p) => !p.eliminated && p.hp > 0).length;
      const matchFinished = playerEntry.eliminated || aliveCount <= 1;

      const activeLang = languageRef.current;
      const oppName = isCreepRound
        ? creepRoundKind === 'boss'
          ? MINI_CHESS_UI[activeLang].creepBossName
          : creepRoundKind === 'mid_monster'
            ? MINI_CHESS_UI[activeLang].creepMidMonsterName
            : creepRoundKind === 'mid_gold_hp'
              ? MINI_CHESS_UI[activeLang].creepMidName
              : MINI_CHESS_UI[activeLang].creepNormalName
        : opponent?.name ?? 'Bot';

      const duelMeta = playerDuelMetaRef.current;
      const bId = duelMeta?.bId ?? (isCreepRound ? `pve_${currentRound}` : opponent?.id ?? 'bot');
      setPlayerDuelResult({
        id: 'player_duel',
        round: currentRound,
        kind: isCreepRound ? 'pve_player' : 'pvp_player',
        aId: playerEntry.id,
        aName: duelMeta?.aName ?? (MINI_CHESS_UI[activeLang].you || 'Kamu'),
        bId,
        bName: oppName,
        bIsCreep: isCreepRound,
        aStartUnits: duelMeta?.aStartUnits ?? Math.max(allySurv.length, 1),
        bStartUnits: duelMeta?.bStartUnits ?? Math.max(enemySurv.length, 1),
        aAliveUnits: allySurv.length,
        bAliveUnits: enemySurv.length,
        aHp: playerEntry.hp,
        bHp: isCreepRound ? (enemySurv.length > 0 ? 100 : 0) : (botEntry?.hp ?? 0),
        aMaxHp: playerEntry.maxHp,
        bMaxHp: isCreepRound ? 100 : (botEntry?.maxHp ?? TACTICIAN_MAX_HP),
        aHpDelta: hpDelta,
        bHpDelta: isCreepRound ? (playerWon ? -100 : 0) : oppHpDelta,
        damageDealt: playerWon ? (isCreepRound ? 100 : playerDmgDealt) : playerDmgDealt,
        status: 'finished',
        winnerId: playerWon ? playerEntry.id : bId,
        tick: tickCountRef.current,
      });

      setRoundSummary({
        won: playerWon,
        opponentName: oppName,
        hpDelta,
        goldEarned,
        baseGoldEarned,
        interestEarned,
        commanderGoldEarned,
        otherUpdates,
      });

      if (matchFinished) {
        const sorted = [...nextParticipants].sort((a, b) => {
          if (a.eliminated !== b.eliminated) return a.eliminated ? 1 : -1;
          if (a.eliminated && b.eliminated) {
            const rd = (b.eliminatedRound ?? 0) - (a.eliminatedRound ?? 0);
            if (rd !== 0) return rd;
            const ko = (b.koOrder ?? 0) - (a.koOrder ?? 0);
            if (ko !== 0) return ko;
          }
          if (b.hp !== a.hp) return b.hp - a.hp;
          return b.wins - a.wins;
        });
        const rank = sorted.findIndex((p) => p.isPlayer) + 1;
        const awarded = rank === 1 ? 45 : rank === 2 ? 30 : 0;
        playMiniChessSfx(rank <= 2 && !playerEntry.eliminated ? 'victory' : 'defeat', soundEnabledRef.current);
        setSelectedUid(null);
        setPhase('GAME_OVER');
        if (!awardedFinalRef.current) {
          awardedFinalRef.current = true;
          onMatchFinishedRef.current?.(rank, awarded);
        }
        return;
      }

      playMiniChessSfx(playerWon ? 'roundWin' : 'roundLose', soundEnabledRef.current);
      setSelectedUid(null);
      setPhase('ROUND_RESULT');

      if (roundAdvanceTimeoutRef.current !== null) window.clearTimeout(roundAdvanceTimeoutRef.current);
      roundAdvanceTimeoutRef.current = window.setTimeout(() => {
        roundAdvanceTimeoutRef.current = null;
        if (isCreepRound && playerWon) {
          const rewardId = `creep-${currentRound}-${Date.now()}`;
          const reward: PendingRewardItem =
            creepRoundKind === 'mid_monster'
              ? { id: rewardId, sourceRound: currentRound, mode: 'mid_monster_reward' }
              : creepRoundKind === 'mid_gold_hp'
                ? { id: rewardId, sourceRound: currentRound, mode: 'mid_gold_hp', heroChoices: rollTwoCostHeroRewardChoices(3) }
                : creepRoundKind === 'boss'
                  ? { id: rewardId, sourceRound: currentRound, mode: 'boss_special_offer' }
                  : { id: rewardId, sourceRound: currentRound, mode: 'normal_buff' };
          setPendingRewards((prev) => [...prev, reward]);
          setIsRewardModalOpen(true);
        }
        advanceFromRound(currentRound, nextParticipants);
      }, 1550);
    },
    [advanceFromRound, applyGoldDelta, clearBattleTimer, markParticipantEliminated]
  );

  // Prep countdown interval (fixed deps so interval never thrashes)
  useEffect(() => {
    if (phase !== 'PREP' && phase !== 'GO_GO_CARD') {
      clearPrepCountdownTimer();
      return;
    }
    clearPrepCountdownTimer();
    prepCountdownIntervalRef.current = window.setInterval(() => {
      setPrepSecondsLeft((prev) => {
        if (prev <= 1) {
          clearPrepCountdownTimer();
          window.setTimeout(() => {
            if (phaseRef.current === 'PREP') {
              handleStartBattleRef.current();
            }
          }, 30);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearPrepCountdownTimer();
  }, [phase, round, clearPrepCountdownTimer]);

  const handleStartBattle = () => {
    if (phase !== 'PREP') return;
    unlockMiniChessAudio();
    clearPrepCountdownTimer();

    let effectiveOwned = ownedUnitsRef.current;
    const initBoard = effectiveOwned.filter((u) => u.location === 'board');
    const initBench = effectiveOwned
      .filter((u) => u.location === 'bench')
      .sort((a, b) => a.benchIndex - b.benchIndex);
    if (initBoard.length === 0 && initBench.length > 0) {
      const first = initBench[0];
      let spawnRow = 4;
      let spawnCol = 3;
      const isOccupiedByTower = (r: number, c: number) =>
        placedTowersRef.current.some((t) => t.row === r && t.col === c) ||
        summonedTowersRef.current.some((tw) => tw.row === r && tw.col === c);
      if (isOccupiedByTower(spawnRow, spawnCol)) {
        outer: for (let r = PLAYER_ZONE_MIN_ROW; r < BOARD_ROWS; r++) {
          for (let c = 0; c < BOARD_COLS; c++) {
            if (!isOccupiedByTower(r, c)) {
              spawnRow = r;
              spawnCol = c;
              break outer;
            }
          }
        }
      }
      effectiveOwned = effectiveOwned.map((u) =>
        u.uid === first.uid ? { ...u, location: 'board', row: spawnRow, col: spawnCol, benchIndex: -1 } : u
      );
      ownedUnitsRef.current = effectiveOwned;
      setOwnedUnits(effectiveOwned);
      showNotice(mc.noticeAutoDeploy.replace('{hero}', HERO_BY_ID[first.heroId].name));
    }

    const trim = trimExcessBoardUnitsForBattle(effectiveOwned, deployCapRef.current);
    if (trim.removedUnits.length > 0) {
      effectiveOwned = trim.units;
      ownedUnitsRef.current = effectiveOwned;
      setOwnedUnits(effectiveOwned);
      if (trim.goldGained > 0) {
        applyGoldDelta(trim.goldGained);
        playMiniChessSfx('sell', isSoundEnabled);
      }
      showNotice(
        mc.noticeExcessAutoSold
          .replace('{max}', String(deployCapRef.current))
          .replace('{heroes}', trim.removedUnits.map((u) => `${HERO_BY_ID[u.heroId].name} ${renderStarsText(u.star)}`).join(', '))
          .replace('{gold}', String(trim.goldGained))
      );
    }

    const activeBoard = effectiveOwned.filter((u) => u.location === 'board');
    setSelectedUid(null);
    setInspectedSynergyId(null);
    setDragState(null);
    setIsRewardModalOpen(false);

    const playerBattleUnits = createBattleUnitsFromTeam(
      activeBoard.map((u) => ({ uid: u.uid, heroId: u.heroId, star: u.star, row: u.row, col: u.col })),
      'player',
      buffs,
      teamCreepBuffs,
      summonedTowers,
      commanderId,
      targetPriorityRef.current,
      bonusFactions
    );

    const activeCreep = getCreepRoundKind(round);
    const botUnits = activeCreep
      ? generateCreepWave(activeCreep, round, languageRef.current)
      : createBattleUnitsFromTeam(
          previewBotUnits.length > 0 ? previewBotUnits : generateBotArmy(round, 0),
          'bot',
          {
            hpPct: Math.max(0, (round - 2) * 0.04),
            atkPct: Math.max(0, (round - 2) * 0.03),
            flatShield: 0,
          },
          undefined,
          activeBotTowers
        );

    const combined = [...playerBattleUnits, ...botUnits];
    battleUnitsRef.current = combined;
    tickCountRef.current = 0;

    const currentParticipants = participantsRef.current;
    const playerPart = currentParticipants.find((p) => p.isPlayer);
    const activeOpp = activeOpponentRef.current;
    const creepOppName = activeCreep
      ? activeCreep === 'boss'
        ? mc.creepBossName
        : activeCreep === 'mid_monster'
          ? mc.creepMidMonsterName
          : activeCreep === 'mid_gold_hp'
            ? mc.creepMidName
            : mc.creepNormalName
      : activeOpp?.name ?? 'Bot';

    playerDuelMetaRef.current = {
      round,
      aId: playerPart?.id ?? 'player',
      aName: mc.you,
      bId: activeCreep ? `pve_${round}` : activeOpp?.id ?? 'bot',
      bName: creepOppName,
      bIsCreep: Boolean(activeCreep),
      aStartUnits: playerBattleUnits.filter((u) => !u.isSummonedMinion).length,
      bStartUnits: botUnits.filter((u) => !u.isSummonedMinion).length,
      aStartHp: playerPart?.hp ?? TACTICIAN_MAX_HP,
      bStartHp: activeCreep ? 100 : (activeOpp?.hp ?? TACTICIAN_MAX_HP),
    };
    setPlayerDuelResult(null);

    if (!activeCreep) {
      const aliveOthers = currentParticipants.filter(
        (p) => !p.isPlayer && !p.eliminated && p.hp > 0 && p.id !== activeOpp?.id
      );
      if (aliveOthers.length >= 1) {
        const botA = aliveOthers[0];
        const botB = aliveOthers.length >= 2 ? aliveOthers[1] : activeOpp;
        const bIsMirror = aliveOthers.length < 2;
        if (botB) {
          const botAIdx = Math.max(
            0,
            BOT_PARTICIPANT_TEMPLATES.findIndex((b) => b.id === botA.id)
          );
          const botBIdx = Math.max(
            0,
            BOT_PARTICIPANT_TEMPLATES.findIndex((b) => b.id === botB.id)
          );
          const simUnits = createBotVsBotBattleUnits(
            round,
            botAIdx,
            botBIdx,
            botA.botTower,
            botB.botTower
          );
          const aCount = simUnits.filter((u) => u.team === 'player' && !u.isSummonedMinion).length;
          const bCount = simUnits.filter((u) => u.team === 'bot' && !u.isSummonedMinion).length;
          const bDisplayName = bIsMirror
            ? `${botB.name.replace('Bot ', '')}*`
            : botB.name;
          const seed =
            (matchResetKeyRef.current + 1) * 10007 +
            round * 7919 +
            (botAIdx + 1) * 131 +
            (botBIdx + 1) * 37;
          botMirrorSimRef.current = {
            round,
            aId: botA.id,
            aName: botA.name,
            bId: botB.id,
            bName: bDisplayName,
            bIsMirror,
            units: simUnits,
            aStartUnits: aCount,
            bStartUnits: bCount,
            aAliveUnits: aCount,
            bAliveUnits: bCount,
            aStartHp: botA.hp,
            bStartHp: botB.hp,
            tick: 0,
            rng: createSeededRng(seed),
            finished: false,
            applied: false,
            winnerSide: null,
            dmg: 0,
            finishTick: null,
          };
          setBotDuelMatchup({
            id: 'bot_duel',
            round,
            kind: 'pvp_bot',
            aId: botA.id,
            aName: botA.name,
            bId: botB.id,
            bName: bDisplayName,
            bIsMirror,
            aStartUnits: aCount,
            bStartUnits: bCount,
            aAliveUnits: aCount,
            bAliveUnits: bCount,
            aHp: botA.hp,
            bHp: botB.hp,
            aMaxHp: botA.maxHp,
            bMaxHp: botB.maxHp,
            aHpDelta: 0,
            bHpDelta: 0,
            damageDealt: 0,
            status: 'fighting',
            winnerId: null,
            tick: 0,
          });
        } else {
          botMirrorSimRef.current = null;
          setBotDuelMatchup(null);
        }
      } else {
        botMirrorSimRef.current = null;
        setBotDuelMatchup(null);
      }
    } else {
      botMirrorSimRef.current = null;
      setBotDuelMatchup(null);
    }

    setBattleUnits(combined);
    setPopups([]);
    setCombatEffects([]);
    setRoundSummary(null);
    setPhase('BATTLE');
    playMiniChessSfx('place', isSoundEnabled);

    clearBattleTimer();
    battleIntervalRef.current = window.setInterval(() => {
      tickCountRef.current += 1;
      const outcome = stepBattleTick(battleUnitsRef.current, tickCountRef.current, languageRef.current);
      battleUnitsRef.current = outcome.units;
      setBattleUnits(outcome.units.filter((u) => u.currentHp > 0));

      // Lightweight seeded background simulation tick for Bot vs Bot matchup
      const sim = botMirrorSimRef.current;
      if (sim && !sim.finished) {
        sim.tick += 1;
        const simOut = stepBattleTick(sim.units, sim.tick, languageRef.current, sim.rng);
        sim.units = simOut.units;
        const nextAAlive = simOut.units.filter(
          (u) => u.team === 'player' && u.currentHp > 0 && !u.isSummonedMinion
        ).length;
        const nextBAlive = simOut.units.filter(
          (u) => u.team === 'bot' && u.currentHp > 0 && !u.isSummonedMinion
        ).length;

        let simWinnerSide: 'a' | 'b' | null =
          simOut.winner === 'player' ? 'a' : simOut.winner === 'bot' ? 'b' : null;
        if (!simWinnerSide && sim.tick >= MAX_BATTLE_TICKS) {
          const aSum = simOut.units
            .filter((u) => u.team === 'player' && u.currentHp > 0 && !u.isSummonedMinion)
            .reduce((s, u) => s + u.currentHp, 0);
          const bSum = simOut.units
            .filter((u) => u.team === 'bot' && u.currentHp > 0 && !u.isSummonedMinion)
            .reduce((s, u) => s + u.currentHp, 0);
          simWinnerSide = aSum >= bSum ? 'a' : 'b';
        }

        const countsChanged =
          nextAAlive !== sim.aAliveUnits || nextBAlive !== sim.bAliveUnits;
        sim.aAliveUnits = nextAAlive;
        sim.bAliveUnits = nextBAlive;

        if (simWinnerSide) {
          sim.finished = true;
          sim.finishTick = sim.tick;
          sim.winnerSide = simWinnerSide;
          sim.units = simOut.units.filter((u) => !u.isSummonedMinion);
          sim.dmg = computeBattleDamageFromUnits(
            sim.units,
            simWinnerSide === 'a' ? 'player' : 'bot'
          );

          if (!sim.applied) {
            sim.applied = true;
            const nextParticipants = participantsRef.current.map((p) => ({ ...p }));
            const aEntry = nextParticipants.find((p) => p.id === sim.aId);
            const bEntry = !sim.bIsMirror
              ? nextParticipants.find((p) => p.id === sim.bId)
              : undefined;
            if (simWinnerSide === 'a') {
              if (aEntry) aEntry.wins += 1;
              if (bEntry) {
                bEntry.losses += 1;
                bEntry.hp = Math.max(0, bEntry.hp - sim.dmg);
                if (bEntry.hp === 0) markParticipantEliminated(bEntry, sim.round);
              }
            } else {
              if (aEntry) {
                aEntry.losses += 1;
                aEntry.hp = Math.max(0, aEntry.hp - sim.dmg);
                if (aEntry.hp === 0) markParticipantEliminated(aEntry, sim.round);
              }
              if (bEntry) bEntry.wins += 1;
            }
            participantsRef.current = nextParticipants;
            setParticipants(nextParticipants);
          }

          const aNow = participantsRef.current.find((p) => p.id === sim.aId);
          const bNow = participantsRef.current.find((p) => p.id === sim.bId);
          setBotDuelMatchup({
            id: 'bot_duel',
            round: sim.round,
            kind: 'pvp_bot',
            aId: sim.aId,
            aName: sim.aName,
            bId: sim.bId,
            bName: sim.bName,
            bIsMirror: sim.bIsMirror,
            aStartUnits: sim.aStartUnits,
            bStartUnits: sim.bStartUnits,
            aAliveUnits: sim.aAliveUnits,
            bAliveUnits: sim.bAliveUnits,
            aHp: aNow?.hp ?? sim.aStartHp,
            bHp: bNow?.hp ?? sim.bStartHp,
            aMaxHp: aNow?.maxHp ?? TACTICIAN_MAX_HP,
            bMaxHp: bNow?.maxHp ?? TACTICIAN_MAX_HP,
            aHpDelta: simWinnerSide === 'a' ? 0 : -sim.dmg,
            bHpDelta: simWinnerSide === 'b' ? 0 : sim.bIsMirror ? 0 : -sim.dmg,
            damageDealt: sim.dmg,
            status: 'finished',
            winnerId: simWinnerSide === 'a' ? sim.aId : sim.bId,
            tick: sim.finishTick,
          });
        } else if (countsChanged || sim.tick % 2 === 0) {
          setBotDuelMatchup((prev) =>
            prev
              ? {
                  ...prev,
                  aAliveUnits: sim.aAliveUnits,
                  bAliveUnits: sim.bAliveUnits,
                  tick: sim.tick,
                }
              : prev
          );
        }
      }

      if (outcome.popups.length > 0) {
        setPopups((prev) => [...prev, ...outcome.popups].slice(-MAX_ACTIVE_POPUPS));
        if (popupTimerRef.current !== null) window.clearTimeout(popupTimerRef.current);
        popupTimerRef.current = window.setTimeout(() => {
          setPopups([]);
          popupTimerRef.current = null;
        }, 720);
      }
      if (outcome.effects.length > 0) {
        setCombatEffects(outcome.effects);
        if (fxTimerRef.current !== null) window.clearTimeout(fxTimerRef.current);
        fxTimerRef.current = window.setTimeout(() => {
          setCombatEffects([]);
          fxTimerRef.current = null;
        }, BATTLE_TICK_MS + 30);
      }
      for (const sfx of outcome.sfxEvents.slice(0, 2)) {
        playMiniChessSfx(sfx, soundEnabledRef.current);
      }

      if (outcome.winner) {
        setCombatEffects([]);
        const cleanUnits = outcome.units.filter((u) => !u.isSummonedMinion);
        battleUnitsRef.current = cleanUnits;
        setBattleUnits(cleanUnits.filter((u) => u.currentHp > 0));
        finalizeBattleRound(cleanUnits, outcome.winner);
        return;
      }

      if (tickCountRef.current >= MAX_BATTLE_TICKS) {
        const cleanUnits = outcome.units.filter((u) => !u.isSummonedMinion);
        battleUnitsRef.current = cleanUnits;
        setBattleUnits(cleanUnits.filter((u) => u.currentHp > 0));
        const pSum = cleanUnits
          .filter((u) => u.team === 'player' && u.currentHp > 0)
          .reduce((a, b) => a + b.currentHp, 0);
        const bSum = cleanUnits
          .filter((u) => u.team === 'bot' && u.currentHp > 0)
          .reduce((a, b) => a + b.currentHp, 0);
        finalizeBattleRound(cleanUnits, pSum >= bSum ? 'player' : 'bot');
      }
    }, BATTLE_TICK_MS);
  };
  handleStartBattleRef.current = handleStartBattle;

  const handleForfeitConfirm = () => {
    clearAllTimers();
    stopMiniChessBgm();
    setIsRewardModalOpen(false);
    setInspectedMatchupKey(null);
    botMirrorSimRef.current = null;
    playerDuelMetaRef.current = null;
    pointerDownInsideShopRef.current = false;
    pointerDownInsideSynergyRef.current = false;
    setIsShopCollapsed(true);
    setSynergyOpen(false);
    setInspectedSynergyId(null);
    const nextParticipants = participantsRef.current.map((p) => {
      if (!p.isPlayer) return p;
      const copy: ParticipantState = { ...p, hp: 0 };
      markParticipantEliminated(copy, round);
      return copy;
    });
    participantsRef.current = nextParticipants;
    setParticipants(nextParticipants);
    setPhase('GAME_OVER');
    playMiniChessSfx('defeat', isSoundEnabled);
    if (!awardedFinalRef.current) {
      awardedFinalRef.current = true;
      onMatchFinishedRef.current?.(4, 0);
    }
  };

  const handlePlayAgain = () => {
    clearAllTimers();
    unlockMiniChessAudio();
    awardedFinalRef.current = false;
    battleUnitsRef.current = [];
    botMirrorSimRef.current = null;
    playerDuelMetaRef.current = null;
    koCounterRef.current = 0;
    tickCountRef.current = 0;
    clearHeroSpriteCache();
    clearCommanderSpriteCache();
    preloadAllHeroSprites();
    preloadAllCommanderSprites();

    const resetGold = INITIAL_GOLD + commanderEffects.startingGold;
    setRound(1);
    setPhase('PREP');
    setPrepSecondsLeft(25);
    goldRef.current = resetGold;
    setGold(resetGold);
    deployCapRef.current = INITIAL_DEPLOY_CAP;
    setDeployCap(INITIAL_DEPLOY_CAP);
    extraSlotCardAppearedRef.current = false;
    setExtraSlotCardAppeared(false);
    extraSlotCardUsedRef.current = false;
    setExtraSlotCardUsed(false);
    autoSlotGrantedRoundRef.current = 0;
    setFreeRerolls(0);
    setBuffs({ hpPct: 0, atkPct: 0, flatShield: 0 });
    setTeamCreepBuffs({
      atkPct: 0,
      hpPct: 0,
      defPct: 0,
      atkSpeedPct: 0,
      commanderRegenPerRound: 0,
      commanderGoldPerRound: 0,
    });
    bonusFactionsRef.current = [];
    setBonusFactions([]);
    setSummonedTowers([]);
    setPendingRewards([]);
    setIsRewardModalOpen(false);
    sellingUidsRef.current.clear();
    setDragState(null);
    setBoard3DDrag(null);
    pointerDownInsideShopRef.current = false;
    pointerDownInsideSynergyRef.current = false;
    setIsShopCollapsed(true);
    setSynergyOpen(false);
    const freshParticipants = createInitialParticipants(playerName, mc.you);
    participantsRef.current = freshParticipants;
    setParticipants(freshParticipants);
    setOwnedUnits(createStarterOwnedUnits());
    setShopSlots(rollShopSlots(1));
    shopLockedRef.current = false;
    setShopLocked(false);
    setSelectedUid(null);
    setMergedHighlightUids([]);
    setGoGoChoices([]);
    setOfferedGoGoRounds([]);
    setInspectedSynergyId(null);
    setInspectedMatchupKey(null);
    setNoticeText(null);
    setBattleUnits([]);
    setPopups([]);
    setCombatEffects([]);
    setRoundSummary(null);
    setPlayerDuelResult(null);
    setBotDuelMatchup(null);
    setActiveOpponentBotId(BOT_PARTICIPANT_TEMPLATES[0].id);
    setMatchResetKey((k) => k + 1);
    playMiniChessSfx('place', isSoundEnabled);
  };

  const handleExit = () => {
    clearAllTimers();
    stopMiniChessBgm();
    pointerDownInsideShopRef.current = false;
    pointerDownInsideSynergyRef.current = false;
    setIsShopCollapsed(true);
    setSynergyOpen(false);
    setInspectedSynergyId(null);
    void unlockMiniChessOrientation();
    onExitToModes();
  };

  const phaseLabel =
    phase === 'PREP'
      ? `${mc.phasePrep} (${prepSecondsLeft}s)`
      : phase === 'GO_GO_CARD'
        ? mc.phaseGoGo
        : phase === 'BATTLE'
          ? mc.phaseBattle
          : phase === 'ROUND_RESULT'
            ? mc.phaseResult
            : mc.phaseOver;

  return (
    <div
      onPointerDownCapture={() => unlockMiniChessAudio()}
      className={`ssm-mc-no-select fixed inset-0 h-dvh w-screen overflow-hidden transition-colors duration-500 ${arenaTheme.stageTintClass}`}
    >
      {/* Layer 0: Full-Bleed Arena Stage (3D edge-to-edge / 2.5D centered fallback) */}
      <div
        className={`absolute inset-0 z-0 flex items-center justify-center overflow-hidden ${
          !use3DView
            ? 'pt-[42px] sm:pt-[48px] [@media(max-height:500px)]:pt-[34px] pb-[44px] sm:pb-1.5 [@media(max-height:500px)]:pb-1 px-1'
            : ''
        }`}
      >
        {use3DView ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_46%,transparent_38%,rgba(8,12,11,0.58)_100%)]"
          />
        ) : (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
            <div className={`absolute -top-24 left-1/4 w-96 h-96 rounded-full blur-3xl opacity-70 ${arenaTheme.topGlowClass}`} />
            <div className={`absolute -bottom-24 right-1/4 w-96 h-96 rounded-full blur-3xl opacity-70 ${arenaTheme.bottomGlowClass}`} />
          </div>
        )}

        {(() => {
                    const renderBenchBar = (attachedTo2DBoard: boolean) => (
                      <div
                        data-mc-drop-bench-bar="1"
                        className={`pointer-events-auto grid grid-cols-8 gap-0.5 md:gap-1 rounded-xl border p-0.5 sm:p-1 transition-colors ${
                          attachedTo2DBoard
                            ? 'w-full shadow-md'
                            : 'w-[min(97vw,450px)] [@media(max-height:500px)]:w-[min(45vw,300px)] sm:w-[min(42vw,310px)] md:w-[min(46vw,410px)] lg:w-[min(51vw,540px)] border-t-2 border-t-[#e6c48c]/85 shadow-xl'
                        } ${
                          board3DDrag?.benchIndex !== null && board3DDrag !== null
                            ? 'bg-emerald-950/90 border-emerald-400 ring-2 ring-emerald-400/75'
                            : attachedTo2DBoard
                              ? 'bg-[#1a1510]/88 border-[#c8a97e]/60'
                              : 'bg-[#1a1510]/86 border-[#c8a97e]/55'
                        }`}
                      >
                        {Array.from({ length: BENCH_CAPACITY }).map((_, bIdx) => {
                          const unit = benchUnits.find((u) => u.benchIndex === bIdx) ?? null;
                          const isSelected = Boolean(unit && unit.uid === selectedUid);
                          const isMergedPop = Boolean(unit && mergedHighlightUids.includes(unit.uid));
                          const isDragSource = Boolean(
                            dragState?.active && dragState.kind === 'hero' && unit?.uid === dragState.unitUid
                          );
                          const isBenchHover = Boolean(
                            (dragState?.active &&
                              dragState.kind === 'hero' &&
                              dragState.hoverTarget?.kind === 'bench' &&
                              dragState.hoverTarget.index === bIdx) ||
                              (board3DDrag && board3DDrag.benchIndex === bIdx)
                          );
                          const canAcceptSelectedBoardHero = Boolean(
                            phase === 'PREP' && !unit && selectedUnit && selectedUnit.location === 'board'
                          );
                          const def = unit ? HERO_BY_ID[unit.heroId] : null;
                          return (
                            <button
                              key={bIdx}
                              type="button"
                              disabled={!canInteractBenchAndShop}
                              data-mc-drop-bench="1"
                              data-bench-index={bIdx}
                              style={canInteractBenchAndShop ? { touchAction: 'none' } : undefined}
                              onPointerDown={(e) => {
                                if (canInteractBenchAndShop && unit) {
                                  handleUnitPointerDown(e, unit.uid, 'hero');
                                }
                              }}
                              onClick={() => {
                                if (!canInteractBenchAndShop || suppressClickRef.current) return;
                                if (unit) {
                                  if (dismissedUidOnPointerDownRef.current === unit.uid) {
                                    dismissedUidOnPointerDownRef.current = null;
                                    setSelectedUid(null);
                                    return;
                                  }
                                  dismissedUidOnPointerDownRef.current = null;
                                  setSelectedUid((p) => (p === unit.uid ? null : unit.uid));
                                  playMiniChessSfx('place', isSoundEnabled);
                                } else if (
                                  phase === 'PREP' &&
                                  selectedUnit &&
                                  selectedUnit.location === 'board'
                                ) {
                                  dismissedUidOnPointerDownRef.current = null;
                                  moveOrSwapUnitToBench(selectedUnit.uid, bIdx);
                                } else {
                                  dismissedUidOnPointerDownRef.current = null;
                                  setSelectedUid(null);
                                }
                              }}
                              className={`min-h-[34px] [@media(max-height:500px)]:min-h-[30px] sm:min-h-[36px] lg:min-h-[44px] rounded-md sm:rounded-lg border px-0.5 py-0.5 flex flex-col items-center justify-center transition-all cursor-pointer disabled:opacity-55 ${
                                isBenchHover
                                  ? 'bg-emerald-900/95 border-amber-300 ring-2 ring-amber-400'
                                  : isSelected
                                    ? 'bg-emerald-950/95 border-emerald-400 ring-1 ring-emerald-300'
                                    : canAcceptSelectedBoardHero
                                      ? 'bg-emerald-950/55 border-dashed border-emerald-400/80 text-emerald-200 hover:bg-emerald-900/70'
                                      : unit
                                        ? 'bg-[#2c231a]/92 border-[#c8a97e]/75 text-[#f7f0e2]'
                                        : 'bg-black/28 border-dashed border-[#c8a97e]/35 text-[#bfa989]'
                              } ${isDragSource ? 'opacity-35' : ''} ${isMergedPop ? 'ssm-mc-merge-pop' : ''}`}
                            >
                              {unit && def ? (
                                <>
                                  <span className="text-[6px] lg:text-[7.5px] font-black text-amber-300 leading-none">
                                    ★{unit.star}
                                  </span>
                                  <MiniChessHeroVector heroId={unit.heroId} team="player" star={unit.star} size={24} className="w-4 h-4 sm:w-4.5 sm:h-4.5 md:w-5 md:h-5 lg:w-6 lg:h-6" />
                                  <span className="text-[5.5px] sm:text-[6px] lg:text-[7.5px] font-extrabold text-[#f7f0e2] truncate max-w-full leading-none">
                                    {def.name}
                                  </span>
                                </>
                              ) : (
                                <span className="text-[8px] font-bold opacity-65">
                                  {canAcceptSelectedBoardHero ? '↓' : bIdx + 1}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    );

                    const board2DFallback = (
                      <div className="relative z-10 grid grid-cols-7 gap-0.5 sm:gap-1">
                    {Array.from({ length: BOARD_ROWS * BOARD_COLS }).map((_, idx) => {
                      const row = Math.floor(idx / BOARD_COLS);
                      const col = idx % BOARD_COLS;
                      const isEnemyZone = isEnemyZoneRow(row);
                      const isNeutralZone = isNeutralZoneRow(row);
                      const isPlayerZone = isPlayerZoneRow(row);

                      const activeBattleUnit =
                        phase === 'BATTLE' || phase === 'ROUND_RESULT'
                          ? battleUnits.find((u) => u.currentHp > 0 && u.row === row && u.col === col) ?? null
                          : null;
                      const prepPlayerUnit =
                        phase === 'PREP' || phase === 'GO_GO_CARD'
                          ? boardUnits.find((u) => u.row === row && u.col === col) ?? null
                          : null;
                      const prepTower =
                        !prepPlayerUnit && (phase === 'PREP' || phase === 'GO_GO_CARD')
                          ? placedTowers.find((t) => t.row === row && t.col === col) ?? null
                          : null;
                      const prepCreepUnit =
                        (phase === 'PREP' || phase === 'GO_GO_CARD') && creepKind
                          ? previewCreepUnits.find((u) => u.row === row && u.col === col) ?? null
                          : null;
                      const prepBotUnit =
                        (phase === 'PREP' || phase === 'GO_GO_CARD') && !creepKind
                          ? previewBotUnits.find((u) => u.row === row && u.col === col) ?? null
                          : null;
                      const prepBotTower =
                        !prepCreepUnit && !prepBotUnit && (phase === 'PREP' || phase === 'GO_GO_CARD') && !creepKind
                          ? placedBotTowers.find((t) => t.row === row && t.col === col) ?? null
                          : null;

                      const isSelected = Boolean(prepPlayerUnit && prepPlayerUnit.uid === selectedUid);
                      const isMergedPop = Boolean(prepPlayerUnit && mergedHighlightUids.includes(prepPlayerUnit.uid));
                      const isDragSource = Boolean(
                        dragState?.active &&
                          ((dragState.kind === 'hero' && prepPlayerUnit?.uid === dragState.unitUid) ||
                            (dragState.kind === 'tower' && prepTower?.tower.id === dragState.unitUid))
                      );
                      const isHoverTarget = Boolean(
                        dragState?.active &&
                          dragState.hoverTarget?.kind === 'board' &&
                          dragState.hoverTarget.row === row &&
                          dragState.hoverTarget.col === col
                      );
                      const cellPopups = popups.filter((p) => p.row === row && p.col === col);

                      const bDef = activeBattleUnit ? HERO_BY_ID[activeBattleUnit.heroId] : null;
                      const pDef = prepPlayerUnit ? HERO_BY_ID[prepPlayerUnit.heroId] : null;
                      const eDef = prepBotUnit ? HERO_BY_ID[prepBotUnit.heroId] : null;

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
                            if (prepPlayerUnit) handleUnitPointerDown(e, prepPlayerUnit.uid, 'hero');
                            else if (prepTower) handleUnitPointerDown(e, prepTower.tower.id, 'tower');
                          }}
                          onClick={() => {
                            if (phase !== 'PREP' || !isPlayerZone || suppressClickRef.current) return;
                            if (dismissedSynergyOnPointerDownRef.current) {
                              dismissedSynergyOnPointerDownRef.current = false;
                              return;
                            }
                            if (prepPlayerUnit) {
                              if (dismissedUidOnPointerDownRef.current === prepPlayerUnit.uid) {
                                dismissedUidOnPointerDownRef.current = null;
                                setSelectedUid(null);
                                return;
                              }
                              dismissedUidOnPointerDownRef.current = null;
                              setSelectedUid((p) => (p === prepPlayerUnit.uid ? null : prepPlayerUnit.uid));
                              playMiniChessSfx('place', isSoundEnabled);
                            } else {
                              dismissedUidOnPointerDownRef.current = null;
                              setSelectedUid(null);
                            }
                          }}
                          className={`relative aspect-square rounded-lg border flex flex-col items-center justify-end transition-all select-none overflow-visible ${
                            activeBattleUnit || prepPlayerUnit || prepTower || prepCreepUnit || prepBotUnit || prepBotTower ? 'hover:z-30' : ''
                          } ${
                            isHoverTarget
                              ? 'border-[#0f766e] ring-2 ring-amber-400 bg-emerald-200 scale-[1.04] z-20'
                              : isSelected
                                ? 'border-[#0f766e] ring-2 ring-[#0f766e] bg-emerald-200/90 z-10'
                                : isEnemyZone
                                  ? arenaTheme.enemyTileClass
                                  : isNeutralZone
                                    ? 'bg-[#d8ccb0]/80 border-[#b89758]/80'
                                    : `${arenaTheme.playerTileClass} cursor-pointer`
                          } ${isDragSource ? 'opacity-35' : ''} disabled:cursor-default`}
                          aria-label={mc.tileAria.replace('{row}', String(row + 1)).replace('{col}', String(col + 1))}
                        >
                          {!activeBattleUnit && !prepPlayerUnit && !prepTower && !prepCreepUnit && !prepBotUnit && !prepBotTower && row === 0 && col === 0 && (
                            <span className="text-[7px] lg:text-[8.5px] font-extrabold text-rose-800/75">
                              {creepKind ? 'PvE' : mc.zoneBot}
                            </span>
                          )}
                          {!activeBattleUnit && !prepPlayerUnit && !prepTower && !prepCreepUnit && !prepBotUnit && !prepBotTower && row === PLAYER_ZONE_MIN_ROW && col === 0 && (
                            <span className="text-[7px] lg:text-[8.5px] font-extrabold text-[#0b4f4a]/75">
                              {mc.zonePlayer}
                            </span>
                          )}

                          {/* Battle Unit */}
                          {activeBattleUnit && (() => {
                            const primaryRole = bDef ? getHeroRoles(bDef)[0] : undefined;
                            const subRoleLabel = primaryRole
                              ? ROLE_SHORT_LABELS_2D[primaryRole] ?? primaryRole.slice(0, 3).toUpperCase()
                              : '';
                            const starTag = activeBattleUnit.isBoss
                              ? 'BOSS'
                              : activeBattleUnit.specialKind === 'archer_tower'
                                ? 'TWR'
                                : `★${activeBattleUnit.star}`;
                            const isPlayerTeam = activeBattleUnit.team === 'player';
                            const starTone = activeBattleUnit.isBoss
                              ? 'text-red-300'
                              : activeBattleUnit.specialKind === 'archer_tower'
                                ? 'text-amber-300'
                                : activeBattleUnit.star === 3
                                  ? 'text-amber-300'
                                  : activeBattleUnit.star === 2
                                    ? 'text-sky-200'
                                    : 'text-[#f6efe2]';
                            const motion = unit2DMotion[activeBattleUnit.uid];
                            const motionClass =
                              motion?.kind === 'lunge-skill'
                                ? 'ssm-mc-unit-lunge-skill'
                                : motion?.kind === 'lunge'
                                  ? 'ssm-mc-unit-lunge'
                                  : motion?.kind === 'recoil'
                                    ? 'ssm-mc-unit-recoil'
                                    : motion?.kind === 'spawn'
                                      ? 'ssm-mc-unit-spawn'
                                      : activeBattleUnit.isHitFlash
                                        ? 'ssm-mc-hit-shake'
                                        : '';
                            const motionStyle: React.CSSProperties | undefined =
                              motion?.kind === 'lunge' || motion?.kind === 'lunge-skill'
                                ? ({
                                    '--mc-lunge-x': `${motion.dx}px`,
                                    '--mc-lunge-y': `${motion.dy}px`,
                                  } as React.CSSProperties)
                                : motion?.kind === 'recoil'
                                  ? ({
                                      '--mc-recoil-x': `${motion.dx}px`,
                                      '--mc-recoil-y': `${motion.dy}px`,
                                      '--mc-recoil-rot': `${motion.dx >= 0 ? 6 : -6}deg`,
                                    } as React.CSSProperties)
                                  : undefined;
                            return (
                              <div className="relative w-full h-full flex flex-col items-center justify-end pb-[2px]">
                                {activeBattleUnit.isSummonedMinion ? (
                                  <div className="pointer-events-none absolute bottom-[84%] left-1/2 -translate-x-1/2 z-20 w-7 sm:w-8 flex flex-col gap-[1px]">
                                    {activeBattleUnit.shield > 0 && (
                                      <div className="h-[1.5px] w-full bg-[#0b1016]/85 rounded-full overflow-hidden">
                                        <div
                                          className="h-full bg-sky-300"
                                          style={{
                                            width: `${Math.min(100, Math.round((activeBattleUnit.shield / activeBattleUnit.maxHp) * 100))}%`,
                                          }}
                                        />
                                      </div>
                                    )}
                                    <div className="h-[3px] w-full bg-[#0b1016]/90 border border-[#4c1d95]/85 rounded-[2px] overflow-hidden shadow-sm">
                                      <div
                                        className={`h-full transition-[width] duration-150 ${
                                          isPlayerTeam ? 'bg-purple-400' : 'bg-rose-400'
                                        }`}
                                        style={{
                                          width: `${Math.max(0, Math.min(100, Math.round((activeBattleUnit.currentHp / activeBattleUnit.maxHp) * 100)))}%`,
                                        }}
                                      />
                                    </div>
                                  </div>
                                ) : (
                                  <div className="pointer-events-none absolute bottom-[92%] left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-[1px] whitespace-nowrap">
                                    <div className="inline-flex items-center gap-[2px] rounded-sm bg-[#0f1722]/90 border border-[#1b222c] px-1 py-[0.5px] leading-none shadow-sm">
                                      <span className={`text-[5.5px] lg:text-[7px] font-black leading-none ${starTone}`}>
                                        {starTag}
                                      </span>
                                      {subRoleLabel && (
                                        <span className="text-[5px] lg:text-[6px] font-bold text-[#cbd5e1] uppercase leading-none">
                                          {subRoleLabel}
                                        </span>
                                      )}
                                    </div>
                                    <div
                                      className={`flex flex-col items-center rounded border px-1 py-[1px] shadow-[0_1px_3px_rgba(0,0,0,0.5)] ${
                                        isPlayerTeam
                                          ? 'border-emerald-400/70 bg-[#10221e]/90'
                                          : 'border-rose-400/70 bg-[#291416]/90'
                                      }`}
                                    >
                                      <div className="flex items-center gap-[2px] leading-none">
                                        {primaryRole && <RoleVectorIcon roleId={primaryRole} size={7} />}
                                        <span className="text-[5.5px] lg:text-[7px] font-extrabold text-[#f8f1e4] max-w-[38px] lg:max-w-[46px] truncate leading-none">
                                          {activeBattleUnit.specialKind
                                            ? activeBattleUnit.customName || starTag
                                            : bDef?.name}
                                        </span>
                                      </div>
                                      <div className="w-8 sm:w-9 lg:w-11 mt-[1.5px] flex flex-col gap-[1px]">
                                        {activeBattleUnit.shield > 0 && (
                                          <div className="h-[2px] w-full bg-[#0b1016]/85 rounded-full overflow-hidden">
                                            <div
                                              className="h-full bg-sky-300"
                                              style={{
                                                width: `${Math.min(100, Math.round((activeBattleUnit.shield / activeBattleUnit.maxHp) * 100))}%`,
                                              }}
                                            />
                                          </div>
                                        )}
                                        <div className="relative h-[3.5px] w-full bg-[#0b1016]/90 border border-[#1b222c] rounded-[2px] overflow-hidden">
                                          <div
                                            className={`h-full transition-[width] duration-150 ${
                                              isPlayerTeam ? 'bg-emerald-400' : 'bg-rose-400'
                                            }`}
                                            style={{
                                              width: `${Math.max(0, Math.min(100, Math.round((activeBattleUnit.currentHp / activeBattleUnit.maxHp) * 100)))}%`,
                                            }}
                                          />
                                          <div
                                            className="pointer-events-none absolute inset-0"
                                            style={{
                                              backgroundImage:
                                                'repeating-linear-gradient(to right, transparent 0, transparent calc(20% - 1px), rgba(15,23,34,0.8) calc(20% - 1px), rgba(15,23,34,0.8) 20%)',
                                            }}
                                          />
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                )}

                                <div
                                  key={motion?.key ?? 'idle'}
                                  className={`relative z-[16] flex items-end justify-center ${motionClass}`}
                                  style={motionStyle}
                                >
                                  {activeBattleUnit.specialKind ? (
                                    <SpecialUnitVector
                                      kind={activeBattleUnit.specialKind}
                                      team={activeBattleUnit.team}
                                      star={activeBattleUnit.star}
                                      facing={activeBattleUnit.team === 'bot' ? 'left' : 'right'}
                                      isHitFlash={activeBattleUnit.isHitFlash}
                                      size={activeBattleUnit.isSummonedMinion ? 26 : 32}
                                      className={
                                        activeBattleUnit.isSummonedMinion
                                          ? 'w-5 h-5 sm:w-6 sm:h-6 lg:w-7 lg:h-7'
                                          : 'w-6 h-6 sm:w-7 sm:h-7 lg:w-10 lg:h-10'
                                      }
                                    />
                                  ) : (
                                    <MiniChessHeroVector
                                      heroId={activeBattleUnit.heroId}
                                      team={activeBattleUnit.team}
                                      star={activeBattleUnit.star}
                                      facing={activeBattleUnit.team === 'bot' ? 'left' : 'right'}
                                      isHitFlash={activeBattleUnit.isHitFlash}
                                      size={32}
                                      className="w-6 h-6 sm:w-7 sm:h-7 lg:w-9 lg:h-9"
                                    />
                                  )}
                                </div>
                              </div>
                            );
                          })()}

                          {/* Prep Player Hero */}
                          {prepPlayerUnit && pDef && (() => {
                            const primaryRole = getHeroRoles(pDef)[0];
                            const subRoleLabel = primaryRole
                              ? ROLE_SHORT_LABELS_2D[primaryRole] ?? primaryRole.slice(0, 3).toUpperCase()
                              : '';
                            const starTone =
                              prepPlayerUnit.star === 3
                                ? 'text-amber-300'
                                : prepPlayerUnit.star === 2
                                  ? 'text-sky-200'
                                  : 'text-[#f6efe2]';
                            return (
                              <div className={`relative w-full h-full flex flex-col items-center justify-end pb-[2px] ${isMergedPop ? 'ssm-mc-merge-pop' : ''}`}>
                                <div className="pointer-events-none absolute bottom-[92%] left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-[1px] whitespace-nowrap">
                                  <div className="inline-flex items-center gap-[2px] rounded-sm bg-[#0f1722]/90 border border-[#1b222c] px-1 py-[0.5px] leading-none shadow-sm">
                                    <span className={`text-[5.5px] lg:text-[7px] font-black leading-none ${starTone}`}>
                                      ★{prepPlayerUnit.star}
                                    </span>
                                    {subRoleLabel && (
                                      <span className="text-[5px] lg:text-[6px] font-bold text-[#cbd5e1] uppercase leading-none">
                                        {subRoleLabel}
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-[2px] rounded border border-emerald-400/70 bg-[#10221e]/90 px-1 py-[1px] leading-none shadow-sm">
                                    {primaryRole && <RoleVectorIcon roleId={primaryRole} size={7} />}
                                    <span className="text-[5.5px] lg:text-[7px] font-extrabold text-[#f8f1e4] max-w-[38px] lg:max-w-[46px] truncate leading-none">
                                      {pDef.name}
                                    </span>
                                  </div>
                                </div>
                                <MiniChessHeroVector
                                  heroId={prepPlayerUnit.heroId}
                                  team="player"
                                  star={prepPlayerUnit.star}
                                  facing="right"
                                  size={34}
                                  className="w-6 h-6 sm:w-7 sm:h-7 lg:w-9 lg:h-9"
                                />
                              </div>
                            );
                          })()}

                          {/* Prep Player Tower */}
                          {prepTower && (
                            <div className="relative w-full h-full flex flex-col items-center justify-end pb-[2px] bg-amber-100/35 pointer-events-none">
                              <div className="pointer-events-none absolute bottom-[92%] left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-[1px] whitespace-nowrap">
                                <div className="inline-flex items-center gap-[2px] rounded-sm bg-[#0f1722]/90 border border-[#1b222c] px-1 py-[0.5px] leading-none shadow-sm">
                                  <span className="text-[5.5px] lg:text-[7px] font-black text-amber-300">TWR</span>
                                </div>
                                <div className="flex items-center gap-[2px] rounded border border-amber-400/70 bg-[#2c1f10]/90 px-1 py-[1px] leading-none shadow-sm">
                                  <RoleVectorIcon roleId={prepTower.tower.role} size={7} />
                                  <span className="text-[5.5px] lg:text-[7px] font-extrabold text-[#f8f1e4] truncate leading-none">
                                    {mc.towerShortLabel}
                                  </span>
                                </div>
                              </div>
                              <SpecialUnitVector kind="archer_tower" team="player" size={32} className="w-6 h-6 sm:w-7 sm:h-7 lg:w-10 lg:h-10" />
                            </div>
                          )}

                          {/* Prep Creep */}
                          {prepCreepUnit?.specialKind && (
                            <div className="relative w-full h-full flex flex-col items-center justify-end pb-[2px]">
                              <div className="pointer-events-none absolute bottom-[92%] left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-[1px] whitespace-nowrap">
                                <div className="inline-flex items-center gap-[2px] rounded-sm bg-[#0f1722]/90 border border-[#1b222c] px-1 py-[0.5px] leading-none shadow-sm">
                                  <span className="text-[5.5px] lg:text-[7px] font-black text-red-300">
                                    {prepCreepUnit.isBoss ? 'BOSS' : 'PvE'}
                                  </span>
                                </div>
                                <div className="flex items-center gap-[2px] rounded border border-rose-400/70 bg-[#291416]/90 px-1 py-[1px] leading-none shadow-sm">
                                  <span className="text-[5.5px] lg:text-[7px] font-extrabold text-[#f8f1e4] max-w-[40px] truncate leading-none">
                                    {prepCreepUnit.customName}
                                  </span>
                                </div>
                              </div>
                              <SpecialUnitVector kind={prepCreepUnit.specialKind} team="bot" size={32} className="w-6 h-6 sm:w-7 sm:h-7 lg:w-10 lg:h-10" />
                            </div>
                          )}

                          {/* Prep Bot Tower */}
                          {prepBotTower && (
                            <div className="relative w-full h-full flex flex-col items-center justify-end pb-[2px] bg-rose-100/35">
                              <div className="pointer-events-none absolute bottom-[92%] left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-[1px] whitespace-nowrap">
                                <div className="inline-flex items-center gap-[2px] rounded-sm bg-[#0f1722]/90 border border-[#1b222c] px-1 py-[0.5px] leading-none shadow-sm">
                                  <span className="text-[5.5px] lg:text-[7px] font-black text-rose-300">TWR</span>
                                </div>
                                <div className="flex items-center gap-[2px] rounded border border-rose-400/70 bg-[#291416]/90 px-1 py-[1px] leading-none shadow-sm">
                                  <span className="text-[5.5px] lg:text-[7px] font-extrabold text-[#f8f1e4] leading-none">
                                    {mc.towerShortLabel}
                                  </span>
                                </div>
                              </div>
                              <SpecialUnitVector kind="archer_tower" team="bot" size={32} className="w-6 h-6 sm:w-7 sm:h-7 lg:w-10 lg:h-10" />
                            </div>
                          )}

                          {/* Prep Bot Hero */}
                          {prepBotUnit && eDef && (() => {
                            const primaryRole = getHeroRoles(eDef)[0];
                            const subRoleLabel = primaryRole
                              ? ROLE_SHORT_LABELS_2D[primaryRole] ?? primaryRole.slice(0, 3).toUpperCase()
                              : '';
                            const starTone =
                              prepBotUnit.star === 3
                                ? 'text-amber-300'
                                : prepBotUnit.star === 2
                                  ? 'text-sky-200'
                                  : 'text-[#f6efe2]';
                            return (
                              <div className="relative w-full h-full flex flex-col items-center justify-end pb-[2px] opacity-95">
                                <div className="pointer-events-none absolute bottom-[92%] left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-[1px] whitespace-nowrap">
                                  <div className="inline-flex items-center gap-[2px] rounded-sm bg-[#0f1722]/90 border border-[#1b222c] px-1 py-[0.5px] leading-none shadow-sm">
                                    <span className={`text-[5.5px] lg:text-[7px] font-black leading-none ${starTone}`}>
                                      ★{prepBotUnit.star}
                                    </span>
                                    {subRoleLabel && (
                                      <span className="text-[5px] lg:text-[6px] font-bold text-[#cbd5e1] uppercase leading-none">
                                        {subRoleLabel}
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-[2px] rounded border border-rose-400/70 bg-[#291416]/90 px-1 py-[1px] leading-none shadow-sm">
                                    {primaryRole && <RoleVectorIcon roleId={primaryRole} size={7} />}
                                    <span className="text-[5.5px] lg:text-[7px] font-extrabold text-[#f8f1e4] max-w-[38px] lg:max-w-[46px] truncate leading-none">
                                      {eDef.name}
                                    </span>
                                  </div>
                                </div>
                                <MiniChessHeroVector
                                  heroId={prepBotUnit.heroId}
                                  team="bot"
                                  star={prepBotUnit.star}
                                  facing="left"
                                  size={34}
                                  className="w-6 h-6 sm:w-7 sm:h-7 lg:w-9 lg:h-9"
                                />
                              </div>
                            );
                          })()}

                          {/* Floating Damage / Heal / Dodge Popups */}
                          {cellPopups.map((pop) => (
                            <span
                              key={pop.id}
                              className={`ssm-mc-float-up pointer-events-none absolute -top-1 left-1/2 z-30 text-[10px] lg:text-xs font-black whitespace-nowrap ${
                                pop.tone === 'heal'
                                  ? 'text-emerald-300'
                                  : pop.tone === 'crit'
                                    ? 'text-amber-300'
                                    : pop.tone === 'arcane'
                                      ? 'text-violet-300'
                                      : pop.tone === 'shield'
                                        ? 'text-sky-300'
                                        : pop.tone === 'dodge'
                                          ? 'text-stone-200'
                                          : 'text-rose-300'
                              }`}
                            >
                              {pop.text}
                            </span>
                          ))}
                        </button>
                      );
                    })}

                    {/* Layer 1 (UNDER unit sprites z-16): Ground Skill Aura & AoE Splash Ripples */}
                    {(phase === 'BATTLE' || phase === 'ROUND_RESULT') && combatEffects.length > 0 && (
                      <svg
                        aria-hidden="true"
                        viewBox={`0 0 ${BOARD_COLS * 100} ${BOARD_ROWS * 100}`}
                        preserveAspectRatio="none"
                        className="pointer-events-none absolute inset-0 w-full h-full z-[12] overflow-visible"
                      >
                        {combatEffects.map((fx) => {
                          const sx = fx.fromCol * 100 + 50;
                          const sy = fx.fromRow * 100 + 50;
                          const tx = fx.toCol * 100 + 50;
                          const ty = fx.toRow * 100 + 50;
                          return (
                            <g key={`ground-${fx.id}`}>
                              {fx.kind === 'skill' && (
                                <>
                                  <circle
                                    cx={sx}
                                    cy={sy}
                                    r={40}
                                    fill={fx.accentHex}
                                    fillOpacity={0.18}
                                    stroke={fx.accentHex}
                                    strokeWidth={4}
                                    className="ssm-mc-fx-aura"
                                  />
                                  <circle
                                    cx={tx}
                                    cy={ty}
                                    r={34}
                                    fill="none"
                                    stroke={fx.accentHex}
                                    strokeWidth={3.5}
                                    className="ssm-mc-fx-ring"
                                  />
                                </>
                              )}
                              {fx.kind === 'aoe_splash' && (
                                <circle
                                  cx={tx}
                                  cy={ty}
                                  r={122}
                                  fill={fx.accentHex}
                                  fillOpacity={0.14}
                                  stroke={fx.accentHex}
                                  strokeWidth={4}
                                  className="ssm-mc-fx-aoe-ripple"
                                />
                              )}
                            </g>
                          );
                        })}
                      </svg>
                    )}

                    {/* Layer 2 (OVER unit sprites z-16): Directional Slash Arcs & Traveling Projectiles */}
                    {(phase === 'BATTLE' || phase === 'ROUND_RESULT') && combatEffects.length > 0 && (
                      <svg
                        aria-hidden="true"
                        viewBox={`0 0 ${BOARD_COLS * 100} ${BOARD_ROWS * 100}`}
                        preserveAspectRatio="none"
                        className="pointer-events-none absolute inset-0 w-full h-full z-[19] overflow-visible"
                      >
                        {combatEffects.map((fx) => {
                          if (fx.kind === 'aoe_splash') return null;
                          const sx = fx.fromCol * 100 + 50;
                          const sy = fx.fromRow * 100 + 50;
                          const tx = fx.toCol * 100 + 50;
                          const ty = fx.toRow * 100 + 50;
                          const dx = tx - sx;
                          const dy = ty - sy;
                          const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
                          const isMelee = Math.hypot(fx.toRow - fx.fromRow, fx.toCol - fx.fromCol) <= 1.55;
                          return (
                            <g key={`air-${fx.id}`}>
                              <line
                                x1={sx}
                                y1={sy}
                                x2={tx}
                                y2={ty}
                                stroke="#1E1813"
                                strokeWidth={fx.kind === 'basic' ? 4.5 : 6}
                                strokeLinecap="round"
                                strokeOpacity={0.32}
                                className="ssm-mc-fx-line"
                              />
                              <line
                                x1={sx}
                                y1={sy}
                                x2={tx}
                                y2={ty}
                                stroke={fx.accentHex}
                                strokeWidth={fx.kind === 'basic' ? 2.8 : 4}
                                strokeLinecap="round"
                                strokeDasharray={fx.kind === 'skill' ? '10 6' : undefined}
                                className="ssm-mc-fx-line"
                              />
                              {!isMelee && (
                                <g
                                  className="ssm-mc-fx-proj"
                                  style={
                                    {
                                      '--mc-proj-dx': `${dx}px`,
                                      '--mc-proj-dy': `${dy}px`,
                                    } as React.CSSProperties
                                  }
                                >
                                  <circle
                                    cx={sx}
                                    cy={sy}
                                    r={fx.kind === 'skill' ? 11 : 7.5}
                                    fill={fx.accentHex}
                                    stroke="#ffffff"
                                    strokeWidth={2}
                                  />
                                </g>
                              )}
                              {(isMelee || fx.kind === 'skill') && (
                                <g transform={`translate(${tx} ${ty}) rotate(${angleDeg})`}>
                                  <path
                                    d={
                                      fx.kind === 'skill'
                                        ? 'M -22 -28 Q 16 0 -22 28'
                                        : 'M -16 -22 Q 12 0 -16 22'
                                    }
                                    fill="none"
                                    stroke={fx.accentHex}
                                    strokeWidth={fx.kind === 'skill' ? 6.5 : 5}
                                    strokeLinecap="round"
                                    className="ssm-mc-fx-slash"
                                  />
                                </g>
                              )}
                            </g>
                          );
                        })}
                      </svg>
                    )}
                  </div>
                    );

                    if (use3DView) {
                      const centeredFallback = (
                        <div className={`relative w-full max-w-[min(97vw,calc((100dvh-7.8rem)*0.94),460px)] [@media(max-height:500px)]:max-w-[min(52vw,calc((100dvh-3.6rem)*0.94),340px)] sm:max-w-[min(54vw,calc((100dvh-5.2rem)*0.94),460px)] md:max-w-[min(56vw,calc((100dvh-5.2rem)*0.94),520px)] lg:max-w-[min(58vw,calc((100dvh-5.2rem)*0.94),600px)] mx-auto border-[3px] rounded-2xl p-1 sm:p-1.5 shadow-2xl ${arenaTheme.boardFrameClass}`}>
                          {board2DFallback}
                        </div>
                      );
                      return (
                        <div className="relative z-10 w-full h-full">
                          <Suspense fallback={centeredFallback}>
                            <LazyArena3DStage
                              phase={phase}
                              boardUnits={boardUnits}
                              placedTowers={placedTowers}
                              previewCreepUnits={previewCreepUnits}
                              previewBotUnits={previewBotUnits}
                              placedBotTowers={placedBotTowers}
                              battleUnits={battleUnits}
                              popups={popups}
                              combatEffects={combatEffects}
                              roundKey={`${matchResetKey}-${round}`}
                              selectedUid={selectedUid}
                              deployCap={deployCap}
                              isSelectedFromBench={Boolean(
                                selectedUnit && selectedUnit.location === 'bench'
                              )}
                              qualityMode={arena3dQuality}
                              arenaTheme={arenaTheme}
                              className="w-full h-full"
                              fallback={centeredFallback}
                              hitTestClientPointRef={board3DHitTestRef}
                              onTileClick={handle3DTileClick}
                              onTileMoveOrDeploy={moveOrSwapUnitToBoard}
                              onTileDropToBench={moveOrSwapUnitToBench}
                              onBoardDragStateChange={setBoard3DDrag}
                              onQualityDrop={handle3DQualityDrop}
                              onContextLost={handle3DContextLost}
                            />
                          </Suspense>

                          {/* Bottom-Left Commander Pedestal Overlay (3D mode, outside battle grid) */}
                          <CommanderPedestalOverlay
                            commanderId={commanderId}
                            mode="3d"
                            reaction={
                              phase === 'ROUND_RESULT' && roundSummary
                                ? roundSummary.won
                                  ? 'win'
                                  : 'loss'
                                : 'idle'
                            }
                          />

                          {/* Board-Attached 8-Slot Bench Dock (3D mode) */}
                          <div className="pointer-events-none absolute inset-x-0 bottom-[44px] sm:bottom-1.5 [@media(max-height:500px)]:bottom-1 z-20 flex justify-center px-1">
                            {renderBenchBar(false)}
                          </div>
                        </div>
                      );
                    }

                    return (
                      <>
                        <div className={`relative z-10 w-full max-w-[min(97vw,calc((100dvh-7.8rem)*0.94),460px)] [@media(max-height:500px)]:max-w-[min(52vw,calc((100dvh-3.6rem)*0.94),340px)] sm:max-w-[min(54vw,calc((100dvh-5.2rem)*0.94),460px)] md:max-w-[min(56vw,calc((100dvh-5.2rem)*0.94),520px)] lg:max-w-[min(58vw,calc((100dvh-5.2rem)*0.94),600px)] mx-auto border-[3px] rounded-2xl p-1 sm:p-1.5 shadow-2xl transition-all duration-500 ${arenaTheme.boardFrameClass}`}>
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 rounded-xl overflow-hidden z-0"
                          >
                            <div className={`absolute -top-6 -left-6 w-32 h-32 rounded-full blur-2xl ${arenaTheme.topGlowClass}`} />
                            <div className={`absolute -bottom-6 -right-6 w-36 h-36 rounded-full blur-2xl ${arenaTheme.bottomGlowClass}`} />
                          </div>
                          {board2DFallback}
                          <div className="relative z-10 mt-1 pt-1 border-t-2 border-[#c8a97e]/75">
                            {renderBenchBar(true)}
                          </div>
                        </div>
                        {/* Bottom-Left Commander Pedestal Overlay (2D fallback mode, outside battle grid) */}
                        <CommanderPedestalOverlay
                          commanderId={commanderId}
                          mode="2d"
                          reaction={
                            phase === 'ROUND_RESULT' && roundSummary
                              ? roundSummary.won
                                ? 'win'
                                : 'loss'
                              : 'idle'
                          }
                        />
                      </>
                    );
                  })()}
      </div>

      {/* Floating Round Result Overlay Banner */}
      {phase === 'ROUND_RESULT' && roundSummary && (
        <div className="pointer-events-none fixed inset-x-4 top-1/2 -translate-y-1/2 z-30 flex justify-center">
          <div className="painted-card rounded-xl px-5 py-3 text-center space-y-0.5 max-w-sm shadow-2xl">
            <p
              className={`font-display text-sm lg:text-base font-black ${
                roundSummary.won ? 'text-[#0f766e]' : 'text-red-700'
              }`}
            >
              {roundSummary.won
                ? mc.roundWon.replace('{name}', roundSummary.opponentName)
                : mc.roundLost
                    .replace('{name}', roundSummary.opponentName)
                    .replace('{hp}', String(roundSummary.hpDelta))}
            </p>
            <p className="text-[11px] font-bold text-[#5a4e42] tabular-nums">
              {roundSummary.interestEarned && roundSummary.interestEarned > 0
                ? mc.roundNextHintWithInterest
                    .replace('{gold}', String(roundSummary.goldEarned))
                    .replace('{base}', String(roundSummary.baseGoldEarned ?? 0))
                    .replace('{interest}', String(roundSummary.interestEarned))
                : mc.roundNextHint.replace('{gold}', String(roundSummary.goldEarned))}
              {roundSummary.commanderGoldEarned && roundSummary.commanderGoldEarned > 0
                ? ` · ${mc.roundGoldCommanderNote.replace('{cmd}', String(roundSummary.commanderGoldEarned))}`
                : ''}
            </p>
          </div>
        </div>
      )}

      {/* Layer 20: Full-Bleed Floating HUD Overlay (pointer-events-none root so 3D board raycasts pass through) */}
      <div className="pointer-events-none fixed inset-0 z-20 safe-pad-arena flex flex-col justify-between gap-0.5">
        {/* Top Slim Floating Bar */}
        <div className="flex flex-col items-center gap-0.5 shrink-0">
          <div
            data-mc-hud-block="1"
            className="pointer-events-auto w-full flex flex-wrap sm:flex-nowrap items-center justify-between gap-1 rounded-xl bg-[#1a1510]/82 border border-[#c8a97e]/45 px-1.5 py-0.5 text-[#f7f0e2] shadow-lg"
          >
            <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
              <button
                type="button"
                onClick={() => setShowForfeitConfirm(true)}
                className="shrink-0 inline-flex items-center gap-1 text-[10px] sm:text-[10.5px] lg:text-xs font-extrabold text-red-200 bg-red-950/85 hover:bg-red-900 border border-red-400/70 px-1.5 sm:px-2 py-0.5 lg:py-1 rounded-lg cursor-pointer whitespace-nowrap"
              >
                <X className="w-3 h-3" />
                <span>{mc.exitBtn}</span>
              </button>

              {phase === 'PREP' && (
                <button
                  type="button"
                  onClick={handleStartBattle}
                  className="shrink-0 painted-btn-primary inline-flex items-center gap-1 text-[10px] sm:text-[10.5px] lg:text-xs font-extrabold px-2 sm:px-2.5 py-0.5 lg:py-1 rounded-lg cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-3 h-3 fill-current" />
                  <span>Duel</span>
                </button>
              )}

              <div className="flex items-center gap-1 sm:gap-1.5 text-[9.5px] sm:text-[10.5px] lg:text-xs font-bold tabular-nums min-w-0 truncate pl-0.5 sm:pl-1">
                <span className="font-display font-black text-emerald-300">R{round}</span>
                <span className="opacity-40">·</span>
                <span className="truncate">{phaseLabel}</span>
                <span className="opacity-40">·</span>
                <span className={boardUnits.length > deployCap ? 'text-amber-300' : 'text-teal-200'}>
                  {mc.teamLabel} {boardUnits.length}/{deployCapDisplay}
                </span>
                <span className="hidden md:inline opacity-40">·</span>
                <span className="hidden md:inline text-[#d8c3a3]">Aether: {goGoScheduleLabel}</span>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {pendingRewards.length > 0 && (
                <button
                  type="button"
                  disabled={phase !== 'PREP'}
                  onClick={() => phase === 'PREP' && setIsRewardModalOpen(true)}
                  className={`inline-flex items-center gap-1 h-7 px-2 rounded-lg border text-[10px] font-extrabold ${
                    phase !== 'PREP'
                      ? 'bg-stone-800/70 border-stone-600 text-stone-400 cursor-not-allowed'
                      : 'bg-amber-500/90 border-amber-200 text-[#1d160f] hover:bg-amber-400 cursor-pointer'
                  }`}
                >
                  <Gift className="w-3 h-3" />
                  <span>{pendingRewards.length}</span>
                </button>
              )}

              <button
                type="button"
                disabled={phase !== 'PREP'}
                onClick={() => {
                  if (phase !== 'PREP') return;
                  setTargetPriority((prev) => {
                    const next = prev === 'nearest' ? 'lowest_hp' : 'nearest';
                    try {
                      window.sessionStorage.setItem('aether_chess_target_priority', next);
                    } catch {
                      // Ignore
                    }
                    return next;
                  });
                }}
                className={`inline-flex items-center gap-1 h-7 px-2 rounded-lg border text-[10px] font-bold whitespace-nowrap ${
                  phase !== 'PREP'
                    ? 'bg-stone-800/70 border-stone-600 text-stone-400 cursor-not-allowed'
                    : targetPriority === 'lowest_hp'
                      ? 'bg-rose-900/85 border-rose-400/80 text-rose-100 cursor-pointer'
                      : 'bg-emerald-950/85 border-emerald-400/70 text-emerald-100 cursor-pointer'
                }`}
                title={mc.targetToggleTooltip}
              >
                {phase !== 'PREP' ? <Lock className="w-3 h-3" /> : <Crosshair className="w-3 h-3" />}
                <span className="hidden sm:inline">
                  {targetPriority === 'lowest_hp' ? mc.targetLowestHp : mc.targetNearest}
                </span>
              </button>

              <button
                type="button"
                disabled={!webglSupport.supported || webglFailed}
                onClick={() => {
                  if (!webglSupport.supported || webglFailed) return;
                  setRenderMode((prev) => {
                    const next = prev === '3d' ? '2d' : '3d';
                    try {
                      window.sessionStorage.setItem('aether_chess_render_mode', next);
                    } catch {
                      // Ignore storage access errors
                    }
                    return next;
                  });
                }}
                className={`inline-flex items-center gap-1 h-7 px-2 rounded-lg border text-[10px] font-extrabold whitespace-nowrap ${
                  !webglSupport.supported || webglFailed
                    ? 'bg-stone-800/70 border-stone-600 text-stone-400 cursor-not-allowed'
                    : use3DView
                      ? 'bg-teal-900/90 border-teal-400/80 text-teal-100 hover:bg-teal-800 cursor-pointer'
                      : 'bg-[#2c241c]/85 border-[#c8a97e]/60 text-[#f7f0e2] cursor-pointer'
                }`}
                title={
                  !webglSupport.supported || webglFailed
                    ? language === 'en'
                      ? 'WebGL unavailable — using 2.5D/SVG fallback'
                      : 'WebGL tidak tersedia — memakai fallback 2.5D/SVG'
                    : language === 'en'
                      ? 'Toggle 3D / 2.5D board view'
                      : 'Ganti tampilan papan 3D / 2.5D'
                }
              >
                <Box className="w-3 h-3" />
                <span>{use3DView ? '3D' : '2D'}</span>
              </button>

              {use3DView && (
                <button
                  type="button"
                  onClick={() => {
                    setArena3dQuality((prev) => {
                      const next = prev === 'low' ? 'auto' : 'low';
                      try {
                        window.sessionStorage.setItem('aether_chess_3d_quality', next);
                      } catch {
                        // Ignore storage access errors
                      }
                      return next;
                    });
                  }}
                  className={`inline-flex items-center gap-0.5 h-7 px-1.5 rounded-lg border text-[10px] font-bold whitespace-nowrap cursor-pointer ${
                    arena3dQuality === 'low'
                      ? 'bg-amber-600/90 border-amber-300 text-white'
                      : 'bg-[#2c241c]/85 border-[#c8a97e]/60 text-emerald-300'
                  }`}
                  title={
                    language === 'en'
                      ? 'Toggle 3D Eco quality (lower DPR, no shadows)'
                      : 'Ganti kualitas 3D Eco (DPR 1.0, tanpa shadow)'
                  }
                  aria-label={
                    language === 'en'
                      ? 'Toggle 3D Eco quality'
                      : 'Ganti kualitas 3D Eco'
                  }
                >
                  <Zap className="w-3 h-3" />
                  <span className="hidden sm:inline">{arena3dQuality === 'low' ? 'Eco' : 'HQ'}</span>
                </button>
              )}

              <AudioSettingsControl
                language={language}
                isBgmEnabled={bgmEnabled}
                isSoundEnabled={isSoundEnabled}
                bgmVolume={bgmVolume}
                sfxVolume={sfxVolume}
                onToggleBgm={handleToggleBgm}
                onToggleSound={onToggleSound}
                onChangeBgmVolume={handleChangeBgmVolume}
                onChangeSfxVolume={handleChangeSfxVolume}
                variant="dark"
                buttonSize="sm"
              />
            </div>
          </div>

          {/* Floating Compact Matchup / Notice Pill */}
          <div className="pointer-events-none max-w-[92vw] inline-flex items-center gap-2 rounded-full bg-[#1a1510]/76 border border-[#c8a97e]/35 px-2.5 py-[1px] text-[9.5px] lg:text-[10.5px] font-semibold text-[#f3e8d5] shadow-md">
            {phase === 'BATTLE' || phase === 'ROUND_RESULT' ? (
              <span className="inline-flex items-center gap-1 font-extrabold text-emerald-300 truncate">
                <SwordVectorIcon className="w-3 h-3 shrink-0" />
                <span>
                  {mc.battleMatchupLabel
                    .replace('{player}', playerName || mc.you)
                    .replace('{opponent}', activeOpponentName)}
                </span>
              </span>
            ) : (
              <span
                className={`truncate ${
                  noticeText
                    ? 'text-emerald-300 font-extrabold'
                    : boardUnits.length > deployCap || creepKind
                      ? 'text-amber-300 font-bold'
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
                      : creepKind === 'mid_monster'
                        ? mc.creepMidMonsterPrepBanner.replace('{round}', String(round))
                        : creepKind === 'mid_gold_hp'
                          ? mc.creepMidPrepBanner.replace('{round}', String(round))
                          : creepKind === 'normal'
                            ? mc.creepNormalPrepBanner.replace('{round}', String(round))
                            : mc.top2Banner
                                .replace('{alive}', String(aliveParticipantsCount))
                                .replace('{name}', nextOpponentBot?.name ?? '-'))}
              </span>
            )}
            <span className="text-[#c8a97e] font-bold shrink-0">{arenaThemeName}</span>
          </div>
        </div>

        {/* Middle Floating Side Rails (empty center keeps 100% raycast access to 3D board) */}
        <div className="flex-1 min-h-0 flex items-start justify-between gap-1 overflow-hidden">
          {/* Left Floating Rail: Commander micro-chip, active buffs & Synergies */}
          <div className="w-[102px] sm:w-[122px] lg:w-[144px] pt-1 flex flex-col gap-1 max-h-full overflow-hidden">
            {/* Active Commander micro-chip */}
            <div
              className={`pointer-events-auto rounded-lg border px-1.5 py-1 flex items-center gap-1.5 shadow-md transition-colors ${
                phase === 'ROUND_RESULT' && roundSummary
                  ? roundSummary.won
                    ? 'bg-emerald-950/88 border-emerald-400/80 text-[#f7f0e2] ring-1 ring-emerald-300/60'
                    : 'bg-rose-950/88 border-rose-400/80 text-[#f7f0e2] ring-1 ring-rose-300/50'
                  : isLovelyExpired
                    ? 'bg-stone-800/82 border-stone-500/60 text-stone-300'
                    : 'bg-[#1a1510]/82 border-[#c8a97e]/50 text-[#f7f0e2]'
              }`}
              title={
                isLovelyExpired
                  ? mc.lovelyExpiredDesc
                  : language === 'en'
                    ? activeCommander.shortDescEn
                    : activeCommander.shortDesc
              }
            >
              <CommanderVectorIcon
                commanderId={commanderId}
                size={26}
                framing="bust"
                reaction={
                  phase === 'ROUND_RESULT' && roundSummary
                    ? roundSummary.won
                      ? 'win'
                      : 'loss'
                    : 'idle'
                }
              />
              <div className="min-w-0 flex-1 leading-tight">
                <p className="text-[9px] lg:text-[10px] font-extrabold truncate">
                  {activeCommander.name}
                </p>
                <p className="text-[7.5px] lg:text-[8.5px] font-bold text-amber-300 truncate">
                  {commanderId === 'lovely'
                    ? isLovelyExpired
                      ? mc.lovelyExpiredBadge
                      : mc.lovelyActiveBadge
                    : language === 'en'
                      ? activeCommander.skillNameEn
                      : activeCommander.skillName}
                </p>
              </div>
            </div>

            {/* Sinergi Toggle Button (under Commander chip) */}
            <button
              ref={synergyToggleBtnRef}
              data-mc-synergy-toggle="1"
              data-mc-hud-block="1"
              type="button"
              aria-expanded={synergyOpen}
              aria-pressed={synergyOpen}
              onClick={() => {
                setSynergyOpen((prev) => {
                  const next = !prev;
                  if (next) {
                    setIsShopCollapsed(true);
                  } else {
                    setInspectedSynergyId(null);
                  }
                  return next;
                });
              }}
              className={`pointer-events-auto w-full inline-flex items-center justify-between gap-1 px-1.5 py-1 rounded-lg border text-[9px] lg:text-[10px] font-bold cursor-pointer whitespace-nowrap shadow-md transition-colors shrink-0 ${
                synergyOpen
                  ? 'bg-emerald-700/95 border-emerald-300 text-white ring-1 ring-emerald-200/70'
                  : 'bg-[#1a1510]/85 hover:bg-[#2c241c] border-[#c8a97e]/50 text-[#f7f0e2]'
              }`}
              title={language === 'en' ? 'Toggle synergy details' : 'Buka/tutup rincian sinergi'}
            >
              <span className="inline-flex items-center gap-1 min-w-0">
                <Grid3x3 className={`w-3 h-3 shrink-0 ${synergyOpen ? 'text-emerald-100' : 'text-emerald-300'}`} />
                <span className="truncate">{mc.heroTableBtn}</span>
              </span>
              <span className="inline-flex items-center gap-0.5 shrink-0">
                {activeSynergyCount > 0 && (
                  <span
                    className={`px-1 rounded text-[8.5px] font-black tabular-nums leading-tight ${
                      synergyOpen
                        ? 'bg-emerald-950/60 text-emerald-100'
                        : 'bg-emerald-500/25 text-emerald-200'
                    }`}
                  >
                    {activeSynergyCount}
                  </span>
                )}
                {synergyOpen ? (
                  <ChevronUp className="w-3 h-3 text-emerald-100" />
                ) : (
                  <ChevronDown className="w-3 h-3 text-[#d8c7ad]" />
                )}
              </span>
            </button>

            {/* Active Creep / Aether / Tower Buff Chips */}
            {(teamCreepBuffs.atkPct > 0 ||
              teamCreepBuffs.defPct > 0 ||
              teamCreepBuffs.hpPct > 0 ||
              teamCreepBuffs.atkSpeedPct > 0 ||
              buffs.flatShield > 0 ||
              teamCreepBuffs.commanderRegenPerRound > 0 ||
              teamCreepBuffs.commanderGoldPerRound > 0 ||
              bonusFactions.length > 0 ||
              summonedTowers.length > 0) && (
              <div className="pointer-events-none flex flex-wrap gap-0.5 text-[7.5px] lg:text-[8.5px] font-extrabold text-[#f6efe2]">
                {teamCreepBuffs.atkPct > 0 && (
                  <span className="px-1 py-[1px] rounded bg-rose-950/88 border border-rose-400/70">
                    +{Math.round(teamCreepBuffs.atkPct * 100)}% ATK
                  </span>
                )}
                {teamCreepBuffs.defPct > 0 && (
                  <span className="px-1 py-[1px] rounded bg-teal-950/88 border border-teal-400/70">
                    +{Math.round(teamCreepBuffs.defPct * 100)}% DEF
                  </span>
                )}
                {teamCreepBuffs.hpPct > 0 && (
                  <span className="px-1 py-[1px] rounded bg-emerald-950/88 border border-emerald-400/70">
                    +{Math.round(teamCreepBuffs.hpPct * 100)}% HP
                  </span>
                )}
                {teamCreepBuffs.atkSpeedPct > 0 && (
                  <span className="px-1 py-[1px] rounded bg-sky-950/88 border border-sky-400/70">
                    +{Math.round(teamCreepBuffs.atkSpeedPct * 100)}% SPD
                  </span>
                )}
                {buffs.flatShield > 0 && (
                  <span className="px-1 py-[1px] rounded bg-slate-900/88 border border-slate-400/70">
                    +{buffs.flatShield} SHD
                  </span>
                )}
                {(teamCreepBuffs.commanderRegenPerRound > 0 || teamCreepBuffs.commanderGoldPerRound > 0) && (
                  <span className="px-1 py-[1px] rounded bg-sky-950/88 border border-sky-400/70 text-sky-200">
                    +{teamCreepBuffs.commanderRegenPerRound}HP/{teamCreepBuffs.commanderGoldPerRound}G
                  </span>
                )}
                {bonusFactions.map((fid, idx) => (
                  <span
                    key={`${fid}-${idx}`}
                    className="inline-flex items-center gap-0.5 px-1 py-[1px] rounded bg-violet-950/88 border border-violet-400/70 text-violet-100"
                  >
                    <FactionVectorIcon factionId={fid} size={8} />
                    <span>+1</span>
                  </span>
                ))}
                {summonedTowers.map((tw) => (
                  <span key={tw.id} className="inline-flex items-center gap-0.5 px-1 py-[1px] rounded bg-amber-950/88 border border-amber-400/70 text-amber-100">
                    {tw.faction && <FactionVectorIcon factionId={tw.faction} size={8} />}
                    <RoleVectorIcon roleId={tw.role} size={8} />
                    <span>TWR</span>
                  </span>
                ))}
              </div>
            )}

            {/* Collapsible Synergy Details Drawer (hidden by default for wider board view) */}
            {synergyOpen && (
              <div
                ref={synergyPanelRef}
                data-mc-synergy-panel="1"
                data-mc-hud-block="1"
                className="pointer-events-auto flex flex-col gap-1 max-h-full min-h-0 rounded-xl bg-[#1a1510]/88 border border-[#c8a97e]/50 p-1.5 shadow-2xl"
              >
                <div className="flex items-center justify-between gap-1 shrink-0 pb-0.5 border-b border-[#c8a97e]/25">
                  <span className="text-[9px] lg:text-[10px] font-extrabold text-emerald-200 inline-flex items-center gap-1 truncate">
                    <Grid3x3 className="w-2.5 h-2.5 shrink-0" />
                    <span className="truncate">{mc.heroTableBtn}</span>
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setSynergyOpen(false);
                        setInspectedSynergyId(null);
                        setShowHeroMatrix(true);
                      }}
                      className="px-1 py-[1px] rounded bg-[#2c241c] hover:bg-[#3a2f24] border border-[#c8a97e]/50 text-[7.5px] font-bold text-[#f3e8d5] cursor-pointer whitespace-nowrap"
                      title={mc.heroTableTitle}
                    >
                      {language === 'en' ? 'Matrix' : 'Tabel'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSynergyOpen(false);
                        setInspectedSynergyId(null);
                      }}
                      aria-label={language === 'en' ? 'Close synergy panel' : 'Tutup panel sinergi'}
                      className="text-xs font-bold text-[#d8c7ad] hover:text-white cursor-pointer leading-none px-0.5"
                    >
                      ×
                    </button>
                  </div>
                </div>

                {/* Scrollable Synergies List */}
                <div className="flex flex-col gap-0.5 overflow-y-auto overscroll-contain pr-0.5 max-h-[42dvh]">
                  {synergies.length === 0 ? (
                    <div className="rounded-lg bg-[#1a1510]/68 border border-[#c8a97e]/25 px-1.5 py-1 text-[8px] lg:text-[9px] leading-snug text-[#d8c7ad]">
                      {mc.synergyHint}
                    </div>
                  ) : (
                    synergies.map((syn) => (
                      <button
                        key={syn.id}
                        type="button"
                        data-mc-synergy-item="1"
                        onClick={() => setInspectedSynergyId((p) => (p === syn.id ? null : syn.id))}
                        className={`inline-flex items-center justify-between gap-1 px-1.5 py-[3px] rounded-lg border text-[8.5px] lg:text-[10px] font-bold cursor-pointer w-full shrink-0 shadow-sm transition-colors ${
                          inspectedSynergyId === syn.id
                            ? 'ring-1 ring-amber-200/80 border-amber-300 bg-teal-900/90 text-white'
                            : syn.tier >= syn.maxCount
                              ? 'bg-amber-900/88 border-amber-400 text-amber-100'
                              : syn.tier > 0
                                ? 'bg-emerald-950/88 border-emerald-400/80 text-emerald-100'
                                : 'bg-[#1a1510]/78 border-[#c8a97e]/35 text-[#e6d7be]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1 min-w-0">
                          {syn.kind === 'faction' ? (
                            <FactionVectorIcon factionId={syn.id.replace('f_', '') as FactionId} size={10} />
                          ) : (
                            <RoleVectorIcon roleId={syn.id.replace('r_', '') as RoleId} size={10} />
                          )}
                          <span className="truncate">{syn.name}</span>
                        </span>
                        <span className="tabular-nums shrink-0 text-[8px] lg:text-[9px]">
                          {syn.count}/{syn.maxCount}
                          {syn.tier >= syn.maxCount ? '★' : ''}
                        </span>
                      </button>
                    ))
                  )}
                </div>

                {inspectedSynergy && (
                  <div
                    ref={synergyPopupRef}
                    className="rounded-lg bg-[#fffbf4]/96 border border-[#b9a282] p-1.5 space-y-1 shadow-xl shrink-0"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[8.5px] font-extrabold text-[#211b16] truncate">
                        {inspectedSynergy.name} ({inspectedSynergy.count}/{inspectedSynergy.maxCount})
                      </span>
                      <button
                        type="button"
                        onClick={() => setInspectedSynergyId(null)}
                        aria-label={language === 'en' ? 'Close synergy info' : 'Tutup info sinergi'}
                        className="text-xs font-bold text-[#5a4e42] cursor-pointer leading-none px-0.5"
                      >
                        ×
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-0.5">
                      {inspectedSynergyHeroes.map((h) => {
                        const onBoard = boardUnits.some((u) => u.heroId === h.id);
                        const onBench = !onBoard && benchUnits.some((u) => u.heroId === h.id);
                        return (
                          <div
                            key={h.id}
                            className={`inline-flex items-center gap-0.5 px-1 py-[1px] rounded border text-[7.5px] font-bold ${
                              onBoard
                                ? 'bg-emerald-100 border-emerald-500 text-emerald-950'
                                : onBench
                                  ? 'bg-amber-100 border-amber-400 text-amber-950'
                                  : 'bg-white border-stone-300 text-stone-600'
                            }`}
                          >
                            <MiniChessHeroVector heroId={h.id} team={onBoard ? 'player' : 'neutral'} size={11} />
                            <span className="truncate max-w-[42px]">{h.name}</span>
                          </div>
                        );
                      })}
                    </div>
                    <p className="text-[8px] font-semibold text-[#0b4f4a] leading-snug">
                      [{inspectedSynergy.thresholds.join('/')}]{' '}
                      {inspectedSynergy.tier === 0
                        ? mc.synergyNeedMore
                            .replace('{n}', String(Math.max(1, (inspectedSynergy.nextThreshold ?? 2) - inspectedSynergy.count)))
                            .replace('{desc}', inspectedSynergy.activeText)
                        : inspectedSynergy.activeText}
                    </p>
                    {(() => {
                      const facDef =
                        inspectedSynergy.kind === 'faction'
                          ? FACTIONS[inspectedSynergy.id.replace('f_', '') as FactionId]
                          : null;
                      const nextDesc =
                        facDef?.desc3
                          ? language === 'en'
                            ? facDef.desc3En ?? facDef.desc3
                            : facDef.desc3
                          : null;
                      if (
                        nextDesc &&
                        inspectedSynergy.id === 'f_summoner' &&
                        inspectedSynergy.tier < 3
                      ) {
                        return (
                          <p className="text-[7.5px] font-semibold text-violet-800 leading-snug">
                            3/{inspectedSynergy.maxCount}: {nextDesc}
                          </p>
                        );
                      }
                      return null;
                    })()}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Floating Rail: Active Matchups ("A vs B") + HP/KO Status + Clickable Summary Popover */}
          <div className="pointer-events-none h-full min-h-0 flex flex-col items-end gap-1 shrink-0">
            {(() => {
              const playerEntry = participants.find((p) => p.isPlayer) ?? participants[0];
              const rankById = new Map<string, number>();
              rankedParticipants.forEach((rp, idx) => rankById.set(rp.id, idx + 1));

              const shortParticipantName = (p: ParticipantState) =>
                p.isPlayer ? mc.you : p.name.replace('Bot ', '');

              const creepTitle = creepKind
                ? creepKind === 'boss'
                  ? mc.creepBossName
                  : creepKind === 'mid_monster'
                    ? mc.creepMidMonsterName
                    : creepKind === 'mid_gold_hp'
                      ? mc.creepMidName
                      : mc.creepNormalName
                : null;

              // Build Player Duel card data (PREP live preview, BATTLE live counts, ROUND_RESULT final)
              const livePlayerUnits =
                phase === 'BATTLE'
                  ? battleUnits.filter((u) => u.team === 'player' && u.currentHp > 0 && !u.isSummonedMinion)
                  : [];
              const liveEnemyUnits =
                phase === 'BATTLE'
                  ? battleUnits.filter((u) => u.team === 'bot' && u.currentHp > 0 && !u.isSummonedMinion)
                  : [];

              let playerDuel: LiveMatchupInfo;
              if (playerDuelResult && phase === 'ROUND_RESULT') {
                playerDuel = playerDuelResult;
              } else if (phase === 'BATTLE') {
                const meta = playerDuelMetaRef.current;
                const bPart = nextOpponentBot;
                const creepTotalMax = battleUnits
                  .filter((u) => u.team === 'bot' && !u.isSummonedMinion)
                  .reduce((s, u) => s + u.maxHp, 0);
                const creepCurHp = liveEnemyUnits.reduce((s, u) => s + u.currentHp, 0);
                playerDuel = {
                  id: 'player_duel',
                  round,
                  kind: creepKind ? 'pve_player' : 'pvp_player',
                  aId: playerEntry.id,
                  aName: mc.you,
                  bId: meta?.bId ?? (creepKind ? `pve_${round}` : bPart?.id ?? 'bot'),
                  bName: meta?.bName ?? (creepTitle ?? bPart?.name ?? 'Bot'),
                  bIsCreep: Boolean(creepKind),
                  aStartUnits: meta?.aStartUnits ?? Math.max(1, boardUnits.length + placedTowers.length),
                  bStartUnits:
                    meta?.bStartUnits ??
                    (creepKind
                      ? Math.max(1, previewCreepUnits.length)
                      : Math.max(1, previewBotUnits.length + placedBotTowers.length)),
                  aAliveUnits: livePlayerUnits.length,
                  bAliveUnits: liveEnemyUnits.length,
                  aHp: playerEntry.hp,
                  bHp: creepKind
                    ? creepTotalMax > 0
                      ? Math.round((creepCurHp / creepTotalMax) * 100)
                      : 100
                    : (bPart?.hp ?? TACTICIAN_MAX_HP),
                  aMaxHp: playerEntry.maxHp,
                  bMaxHp: creepKind ? 100 : (bPart?.maxHp ?? TACTICIAN_MAX_HP),
                  aHpDelta: 0,
                  bHpDelta: 0,
                  damageDealt: 0,
                  status: 'fighting',
                  winnerId: null,
                  tick: tickCountRef.current,
                };
              } else {
                const oppBot = nextOpponentBot;
                playerDuel = {
                  id: 'player_duel',
                  round,
                  kind: creepKind ? 'pve_player' : 'pvp_player',
                  aId: playerEntry.id,
                  aName: mc.you,
                  bId: creepKind ? `pve_${round}` : oppBot?.id ?? 'bot',
                  bName: creepTitle ?? oppBot?.name ?? 'Bot',
                  bIsCreep: Boolean(creepKind),
                  aStartUnits: boardUnits.length + placedTowers.length,
                  bStartUnits: creepKind
                    ? previewCreepUnits.length
                    : previewBotUnits.length + placedBotTowers.length,
                  aAliveUnits: boardUnits.length + placedTowers.length,
                  bAliveUnits: creepKind
                    ? previewCreepUnits.length
                    : previewBotUnits.length + placedBotTowers.length,
                  aHp: playerEntry.hp,
                  bHp: creepKind ? 100 : (oppBot?.hp ?? TACTICIAN_MAX_HP),
                  aMaxHp: playerEntry.maxHp,
                  bMaxHp: creepKind ? 100 : (oppBot?.maxHp ?? TACTICIAN_MAX_HP),
                  aHpDelta: 0,
                  bHpDelta: 0,
                  damageDealt: 0,
                  status: 'prep',
                  winnerId: null,
                  tick: 0,
                };
              }

              // Build Bot vs Bot Duel card data (during PREP preview, BATTLE live, ROUND_RESULT final)
              const aliveOthersForRail = participants.filter(
                (p) => !p.isPlayer && !p.eliminated && p.hp > 0 && p.id !== playerDuel.bId
              );
              let botDuel: LiveMatchupInfo | null = null;
              if (!creepKind) {
                if ((phase === 'BATTLE' || phase === 'ROUND_RESULT') && botDuelMatchup) {
                  const latestA = participants.find((p) => p.id === botDuelMatchup.aId);
                  const latestB = participants.find((p) => p.id === botDuelMatchup.bId);
                  botDuel = {
                    ...botDuelMatchup,
                    aHp: latestA?.hp ?? botDuelMatchup.aHp,
                    bHp: latestB?.hp ?? botDuelMatchup.bHp,
                  };
                } else if (aliveOthersForRail.length >= 1) {
                  const botA = aliveOthersForRail[0];
                  const botB =
                    aliveOthersForRail.length >= 2 ? aliveOthersForRail[1] : nextOpponentBot;
                  if (botB) {
                    const bIsMirror = aliveOthersForRail.length < 2;
                    const botAIdx = Math.max(
                      0,
                      BOT_PARTICIPANT_TEMPLATES.findIndex((b) => b.id === botA.id)
                    );
                    const botBIdx = Math.max(
                      0,
                      BOT_PARTICIPANT_TEMPLATES.findIndex((b) => b.id === botB.id)
                    );
                    const aStart =
                      generateBotArmy(round, botAIdx).length + (round >= 10 && botA.botTower ? 1 : 0);
                    const bStart =
                      generateBotArmy(round, botBIdx).length + (round >= 10 && botB.botTower ? 1 : 0);
                    botDuel = {
                      id: 'bot_duel',
                      round,
                      kind: 'pvp_bot',
                      aId: botA.id,
                      aName: botA.name,
                      bId: botB.id,
                      bName: bIsMirror ? `${botB.name.replace('Bot ', '')}*` : botB.name,
                      bIsMirror,
                      aStartUnits: aStart,
                      bStartUnits: bStart,
                      aAliveUnits: aStart,
                      bAliveUnits: bStart,
                      aHp: botA.hp,
                      bHp: botB.hp,
                      aMaxHp: botA.maxHp,
                      bMaxHp: botB.maxHp,
                      aHpDelta: 0,
                      bHpDelta: 0,
                      damageDealt: 0,
                      status: 'prep',
                      winnerId: null,
                      tick: 0,
                    };
                  }
                }
              }

              const eliminatedParticipants = rankedParticipants.filter((p) => p.eliminated);
              const activeInspectedMatchup =
                inspectedMatchupKey === 'player_duel'
                  ? playerDuel
                  : inspectedMatchupKey === 'bot_duel'
                    ? botDuel
                    : null;
              const activeInspectedElim =
                inspectedMatchupKey?.startsWith('elim_')
                  ? eliminatedParticipants.find(
                      (p) => `elim_${p.id}` === inspectedMatchupKey
                    ) ?? null
                  : null;
              const activeInspectedSoloPve =
                inspectedMatchupKey?.startsWith('pve_bot_')
                  ? participants.find(
                      (p) => `pve_bot_${p.id}` === inspectedMatchupKey
                    ) ?? null
                  : null;

              const renderStatusTag = (
                participant: ParticipantState | null,
                matchup: LiveMatchupInfo,
                sideId: string,
                isMirrorSide = false,
                isCreepSide = false
              ) => {
                if (participant?.eliminated) {
                  const rnk = rankById.get(participant.id);
                  return (
                    <span className="px-1 py-[1px] rounded bg-stone-800/95 border border-stone-500/70 text-[6.5px] font-black text-stone-300 leading-none shrink-0">
                      KO{rnk ? ` #${rnk}` : ''}
                    </span>
                  );
                }
                if (matchup.status === 'finished' && matchup.winnerId) {
                  const isWin = matchup.winnerId === sideId && !isMirrorSide;
                  if (isCreepSide) {
                    const creepLost = matchup.winnerId === playerEntry.id;
                    return (
                      <span
                        className={`px-1 py-[1px] rounded text-[6.5px] font-black leading-none shrink-0 ${
                          creepLost
                            ? 'bg-stone-800/90 text-stone-300 border border-stone-500/60'
                            : 'bg-rose-900/90 text-rose-200 border border-rose-400/70'
                        }`}
                      >
                        {creepLost ? 'KO' : language === 'en' ? 'WIN' : 'MNG'}
                      </span>
                    );
                  }
                  if (isMirrorSide) {
                    return (
                      <span className="px-1 py-[1px] rounded bg-violet-950/90 border border-violet-400/60 text-[6.5px] font-black text-violet-200 leading-none shrink-0">
                        {matchup.winnerId === sideId ? (language === 'en' ? 'WIN' : 'MNG') : 'KO'}
                      </span>
                    );
                  }
                  return (
                    <span
                      className={`px-1 py-[1px] rounded text-[6.5px] font-black leading-none shrink-0 ${
                        isWin
                          ? 'bg-emerald-900/90 text-emerald-200 border border-emerald-400/75'
                          : 'bg-rose-900/90 text-rose-200 border border-rose-400/70'
                      }`}
                    >
                      {isWin ? (language === 'en' ? 'WIN' : 'MNG') : 'KO'}
                    </span>
                  );
                }
                if (matchup.status === 'fighting') {
                  const unitsLeft = sideId === matchup.aId && !isMirrorSide ? matchup.aAliveUnits : matchup.bAliveUnits;
                  return (
                    <span className="px-1 py-[1px] rounded bg-amber-950/90 border border-amber-400/60 text-[6.5px] font-black text-amber-200 leading-none tabular-nums shrink-0">
                      {unitsLeft}u
                    </span>
                  );
                }
                const rnk = participant ? rankById.get(participant.id) : null;
                return rnk ? (
                  <span className="text-[7px] font-black text-amber-200/80 leading-none tabular-nums shrink-0">
                    #{rnk}
                  </span>
                ) : null;
              };

              const renderMatchupRow = (
                matchup: LiveMatchupInfo,
                side: 'a' | 'b',
                matchKey: string
              ) => {
                const isSideA = side === 'a';
                const id = isSideA ? matchup.aId : matchup.bId;
                const isMirror = !isSideA && Boolean(matchup.bIsMirror);
                const isCreep = !isSideA && Boolean(matchup.bIsCreep);
                const p = !isCreep ? participants.find((item) => item.id === id) ?? null : null;
                const hp = isSideA ? matchup.aHp : matchup.bHp;
                const maxHp = Math.max(1, isSideA ? matchup.aMaxHp : matchup.bMaxHp);
                const hpPct = Math.max(0, Math.min(100, Math.round((hp / maxHp) * 100)));
                const displayName = isCreep
                  ? matchup.bName
                  : isMirror
                    ? matchup.bName
                    : p
                      ? shortParticipantName(p)
                      : matchup.bName.replace('Bot ', '');
                const isElim = Boolean(p?.eliminated);
                const isSelectedRow = inspectedMatchupKey === matchKey;
                const barTone = isElim
                  ? 'bg-stone-500'
                  : p?.isPlayer
                    ? 'bg-emerald-400'
                    : isCreep
                      ? 'bg-amber-400'
                      : isMirror
                        ? 'bg-violet-400'
                        : 'bg-rose-400';

                return (
                  <button
                    key={`${matchKey}-${side}-${id}`}
                    type="button"
                    onClick={() =>
                      setInspectedMatchupKey((prev) => (prev === matchKey ? null : matchKey))
                    }
                    className={`w-full text-left rounded-md px-1 py-[3px] flex items-center gap-1 min-w-0 transition-colors cursor-pointer ${
                      isSelectedRow
                        ? 'bg-amber-400/20 ring-1 ring-amber-300/80'
                        : 'hover:bg-white/10'
                    } ${isElim ? 'opacity-65' : ''}`}
                  >
                    {p ? (
                      <ParticipantVectorAvatar
                        heroId={p.avatarHero}
                        accentHex={p.accentHex}
                        isPlayer={p.isPlayer}
                        eliminated={p.eliminated}
                        size={16}
                      />
                    ) : (
                      <span className="w-4 h-4 rounded-full bg-rose-950/90 border border-amber-400/70 flex items-center justify-center text-[8px] font-black text-amber-300 shrink-0">
                        ⚔
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-0.5 leading-none">
                        <span className="text-[7.5px] lg:text-[9px] font-extrabold truncate">
                          {displayName}
                        </span>
                        {renderStatusTag(p, matchup, id, isMirror, isCreep)}
                      </div>
                      <div className="flex items-center gap-1 mt-[2px]">
                        <div className="h-[3px] flex-1 bg-black/50 rounded-full overflow-hidden">
                          <div
                            className={`h-full transition-[width] duration-200 ${barTone}`}
                            style={{ width: `${hpPct}%` }}
                          />
                        </div>
                        <span className="text-[7px] lg:text-[8px] font-black tabular-nums leading-none shrink-0">
                          {isElim ? '0' : isCreep ? `${hpPct}%` : hp}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              };

              return (
                <div
                  ref={matchupRailRef}
                  data-mc-hud-block="1"
                  data-mc-matchup-rail="1"
                  className="pointer-events-auto relative shrink-0 w-[96px] sm:w-[116px] lg:w-[136px] flex flex-col gap-1"
                >
                  {/* Duel 1: Player's Active Matchup */}
                  <div
                    className={`rounded-lg border p-1 shadow-md ${
                      phase === 'BATTLE'
                        ? 'bg-[#10241f]/90 border-amber-400/85'
                        : 'bg-[#10221d]/85 border-emerald-400/70'
                    } text-[#f7f0e2]`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setInspectedMatchupKey((prev) =>
                          prev === 'player_duel' ? null : 'player_duel'
                        )
                      }
                      className="w-full flex items-center justify-between gap-1 px-0.5 pb-[2px] mb-[2px] border-b border-emerald-300/25 cursor-pointer"
                    >
                      <span className="text-[7px] lg:text-[8px] font-black text-amber-300 truncate leading-none">
                        ⚔ {shortParticipantName(playerEntry)} vs{' '}
                        {playerDuel.bIsCreep
                          ? playerDuel.bName
                          : playerDuel.bName.replace('Bot ', '')}
                      </span>
                      <span
                        className={`text-[6px] font-black uppercase px-1 py-[0.5px] rounded leading-none shrink-0 ${
                          playerDuel.status === 'fighting'
                            ? 'bg-amber-500/25 text-amber-200 animate-pulse'
                            : playerDuel.status === 'finished'
                              ? playerDuel.winnerId === playerEntry.id
                                ? 'bg-emerald-500/25 text-emerald-200'
                                : 'bg-rose-500/25 text-rose-200'
                              : 'bg-emerald-500/20 text-emerald-200'
                        }`}
                      >
                        {playerDuel.status === 'fighting'
                          ? 'LIVE'
                          : playerDuel.status === 'finished'
                            ? playerDuel.winnerId === playerEntry.id
                              ? language === 'en'
                                ? 'WIN'
                                : 'MNG'
                              : 'KO'
                            : 'YOU'}
                      </span>
                    </button>
                    <div className="flex flex-col gap-[2px]">
                      {renderMatchupRow(playerDuel, 'a', 'player_duel')}
                      {renderMatchupRow(playerDuel, 'b', 'player_duel')}
                    </div>
                  </div>

                  {/* Duel 2: Bot vs Bot Active Matchup (PvP rounds with >= 3 alive) */}
                  {botDuel && (
                    <div className="rounded-lg border border-[#c8a97e]/50 bg-[#1a1510]/86 p-1 text-[#f3e8d5] shadow-md">
                      <button
                        type="button"
                        onClick={() =>
                          setInspectedMatchupKey((prev) =>
                            prev === 'bot_duel' ? null : 'bot_duel'
                          )
                        }
                        className="w-full flex items-center justify-between gap-1 px-0.5 pb-[2px] mb-[2px] border-b border-[#c8a97e]/25 cursor-pointer"
                      >
                        <span className="text-[7px] lg:text-[8px] font-black text-[#e6cfab] truncate leading-none">
                          ⚔ {botDuel.aName.replace('Bot ', '')} vs{' '}
                          {botDuel.bName.replace('Bot ', '')}
                        </span>
                        <span
                          className={`text-[6px] font-black uppercase px-1 py-[0.5px] rounded leading-none shrink-0 ${
                            botDuel.status === 'fighting'
                              ? 'bg-amber-500/25 text-amber-200 animate-pulse'
                              : botDuel.status === 'finished'
                                ? 'bg-sky-500/25 text-sky-200'
                                : 'bg-stone-500/25 text-stone-300'
                          }`}
                        >
                          {botDuel.status === 'fighting'
                            ? 'LIVE'
                            : botDuel.status === 'finished'
                              ? language === 'en'
                                ? 'DONE'
                                : 'SELESAI'
                              : 'AI'}
                        </span>
                      </button>
                      <div className="flex flex-col gap-[2px]">
                        {renderMatchupRow(botDuel, 'a', 'bot_duel')}
                        {renderMatchupRow(botDuel, 'b', 'bot_duel')}
                      </div>
                    </div>
                  )}

                  {/* Other Alive Bots during PvE Creep Rounds */}
                  {creepKind &&
                    participants
                      .filter((p) => !p.isPlayer && !p.eliminated && p.hp > 0)
                      .map((p) => {
                        const hpPct = Math.max(0, Math.min(100, Math.round((p.hp / p.maxHp) * 100)));
                        const rowKey = `pve_bot_${p.id}`;
                        const rnk = rankById.get(p.id);
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() =>
                              setInspectedMatchupKey((prev) => (prev === rowKey ? null : rowKey))
                            }
                            className={`w-full text-left rounded-lg border px-1.5 py-1 flex items-center gap-1 min-w-0 shadow-md cursor-pointer ${
                              inspectedMatchupKey === rowKey
                                ? 'bg-[#2a2117]/92 border-amber-400/80 text-amber-100'
                                : 'bg-[#1a1510]/80 border-[#c8a97e]/40 text-[#f3e8d5] hover:bg-[#261e16]/85'
                            }`}
                          >
                            <ParticipantVectorAvatar
                              heroId={p.avatarHero}
                              accentHex={p.accentHex}
                              isPlayer={false}
                              eliminated={false}
                              size={16}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-0.5 leading-none">
                                <span className="text-[7.5px] lg:text-[9px] font-extrabold truncate">
                                  {shortParticipantName(p)}
                                </span>
                                <span className="text-[6.5px] font-black text-amber-300/90 leading-none shrink-0">
                                  PvE{rnk ? ` #${rnk}` : ''}
                                </span>
                              </div>
                              <div className="flex items-center gap-1 mt-[2px]">
                                <div className="h-[3px] flex-1 bg-black/50 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-rose-400 transition-[width] duration-200"
                                    style={{ width: `${hpPct}%` }}
                                  />
                                </div>
                                <span className="text-[7px] font-black tabular-nums leading-none shrink-0">
                                  {p.hp}
                                </span>
                              </div>
                            </div>
                          </button>
                        );
                      })}

                  {/* Eliminated Participants (ordered by rank / KO order) */}
                  {eliminatedParticipants.length > 0 && (
                    <div className="flex flex-col gap-0.5">
                      {eliminatedParticipants.map((p) => {
                        const rnk = rankById.get(p.id) ?? 4;
                        const rowKey = `elim_${p.id}`;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() =>
                              setInspectedMatchupKey((prev) => (prev === rowKey ? null : rowKey))
                            }
                            className={`w-full text-left rounded-lg border px-1.5 py-0.5 flex items-center gap-1 min-w-0 shadow-sm opacity-70 cursor-pointer ${
                              inspectedMatchupKey === rowKey
                                ? 'bg-stone-800/90 border-amber-400/70 text-stone-100'
                                : 'bg-stone-900/75 border-stone-600/55 text-stone-300 hover:bg-stone-800/80'
                            }`}
                          >
                            <ParticipantVectorAvatar
                              heroId={p.avatarHero}
                              accentHex={p.accentHex}
                              isPlayer={p.isPlayer}
                              eliminated={true}
                              size={15}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-0.5 leading-none">
                                <span className="text-[7.5px] font-bold truncate">
                                  {shortParticipantName(p)}
                                </span>
                                <span className="text-[6.5px] font-black text-rose-300 leading-none shrink-0">
                                  #{rnk} KO R{p.eliminatedRound ?? round}
                                </span>
                              </div>
                              <div className="h-[2.5px] w-full bg-black/50 rounded-full overflow-hidden mt-[2px]">
                                <div className="h-full bg-stone-600 w-0" />
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Click-to-open Compact Matchup Summary Popover */}
                  {(activeInspectedMatchup || activeInspectedElim || activeInspectedSoloPve) && (
                    <div
                      data-mc-hud-block="1"
                      className="pointer-events-auto absolute right-full mr-1.5 top-0 z-40 w-[186px] sm:w-[214px] max-w-[calc(100vw-112px)] rounded-xl bg-[#19140f]/95 border border-[#c8a97e]/80 p-2 text-[#f7f0e2] shadow-2xl space-y-1.5"
                    >
                      {activeInspectedMatchup && (() => {
                        const m = activeInspectedMatchup;
                        const aP = participants.find((item) => item.id === m.aId) ?? null;
                        const bP = !m.bIsCreep
                          ? participants.find((item) => item.id === m.bId) ?? null
                          : null;
                        const statusText =
                          m.status === 'fighting'
                            ? language === 'en'
                              ? `Battling · Tick ${m.tick}`
                              : `Bertarung · Tick ${m.tick}`
                            : m.status === 'finished'
                              ? language === 'en'
                                ? `Finished · ${(m.winnerId === m.aId ? m.aName : m.bName).replace('Bot ', '')} Won`
                                : `Selesai · ${(m.winnerId === m.aId ? m.aName : m.bName).replace('Bot ', '')} Menang`
                              : language === 'en'
                                ? `Round ${m.round} Prep`
                                : `Persiapan Ronde ${m.round}`;

                        const renderSideBox = (side: 'a' | 'b') => {
                          const isA = side === 'a';
                          const sId = isA ? m.aId : m.bId;
                          const sName = (isA ? m.aName : m.bName).replace('Bot ', '');
                          const startU = isA ? m.aStartUnits : m.bStartUnits;
                          const aliveU = isA ? m.aAliveUnits : m.bAliveUnits;
                          const hp = isA ? m.aHp : m.bHp;
                          const maxHp = Math.max(1, isA ? m.aMaxHp : m.bMaxHp);
                          const hpDelta = isA ? m.aHpDelta : m.bHpDelta;
                          const pObj = isA ? aP : bP;
                          const isMir = !isA && Boolean(m.bIsMirror);
                          const isCreepSide = !isA && Boolean(m.bIsCreep);
                          const isWin = m.status === 'finished' && m.winnerId === sId && !isMir;
                          const isLoss = m.status === 'finished' && m.winnerId !== null && m.winnerId !== sId;

                          const sideState = pObj?.eliminated
                            ? `${language === 'en' ? 'Elim' : 'Eliminasi'} #${rankById.get(pObj.id) ?? 4}`
                            : m.status === 'fighting'
                              ? language === 'en'
                                ? 'Fighting'
                                : 'Duel'
                              : isWin
                                ? language === 'en'
                                  ? 'Winner'
                                  : 'Menang'
                                : isLoss
                                  ? language === 'en'
                                    ? 'Defeated'
                                    : 'Kalah'
                                  : isMir
                                    ? language === 'en'
                                      ? 'Mirror'
                                      : 'Bayangan'
                                    : language === 'en'
                                      ? 'Ready'
                                      : 'Siap';

                          const deltaLabel =
                            hpDelta < 0
                              ? `${hpDelta} HP`
                              : isWin && m.damageDealt > 0
                                ? `+${m.damageDealt} DMG`
                                : '0 HP';

                          return (
                            <div
                              className={`rounded-lg border p-1.5 space-y-0.5 ${
                                isWin
                                  ? 'bg-emerald-950/55 border-emerald-400/60'
                                  : isLoss
                                    ? 'bg-rose-950/55 border-rose-400/55'
                                    : 'bg-[#261f18]/85 border-[#c8a97e]/35'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-[9px] font-extrabold truncate">
                                  {sName}
                                </span>
                                <span
                                  className={`text-[7.5px] font-black shrink-0 ${
                                    isWin
                                      ? 'text-emerald-300'
                                      : isLoss
                                        ? 'text-rose-300'
                                        : 'text-amber-300'
                                  }`}
                                >
                                  {sideState}
                                </span>
                              </div>
                              <div className="flex items-center justify-between text-[8px] text-[#ded0b9] tabular-nums">
                                <span>{language === 'en' ? 'Units' : 'Sisa Unit'}</span>
                                <strong className="text-[#f7f0e2]">
                                  {aliveU}/{startU}
                                </strong>
                              </div>
                              <div className="flex items-center justify-between text-[8px] text-[#ded0b9] tabular-nums">
                                <span>{isWin ? 'Damage' : 'Delta HP'}</span>
                                <strong
                                  className={
                                    hpDelta < 0
                                      ? 'text-rose-300'
                                      : isWin && m.damageDealt > 0
                                        ? 'text-emerald-300'
                                        : 'text-[#f7f0e2]'
                                  }
                                >
                                  {deltaLabel}
                                </strong>
                              </div>
                              <div className="flex items-center justify-between text-[8px] text-[#ded0b9] tabular-nums">
                                <span>HP</span>
                                <strong className="text-[#f7f0e2]">
                                  {isCreepSide
                                    ? `${Math.max(0, Math.round((hp / maxHp) * 100))}%`
                                    : `${hp}/${maxHp}`}
                                </strong>
                              </div>
                            </div>
                          );
                        };

                        return (
                          <>
                            <div className="flex items-center justify-between gap-1 border-b border-[#c8a97e]/30 pb-1">
                              <div className="min-w-0">
                                <p className="text-[9.5px] font-black text-amber-300 truncate leading-tight">
                                  ⚔ {m.aName.replace('Bot ', '')} vs {m.bName.replace('Bot ', '')}
                                </p>
                                <p className="text-[7.5px] font-bold text-[#d8c7ad] leading-tight">
                                  R{m.round} · {statusText}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => setInspectedMatchupKey(null)}
                                className="text-xs font-bold text-[#d8c7ad] hover:text-white cursor-pointer leading-none px-0.5 shrink-0"
                                aria-label={language === 'en' ? 'Close matchup' : 'Tutup matchup'}
                              >
                                ×
                              </button>
                            </div>
                            <div className="grid grid-cols-2 gap-1">
                              {renderSideBox('a')}
                              {renderSideBox('b')}
                            </div>
                          </>
                        );
                      })()}

                      {(activeInspectedElim || activeInspectedSoloPve) && (() => {
                        const targetP = (activeInspectedElim ?? activeInspectedSoloPve)!;
                        const rnk = rankById.get(targetP.id) ?? 4;
                        return (
                          <>
                            <div className="flex items-center justify-between gap-1 border-b border-[#c8a97e]/30 pb-1">
                              <p className="text-[9.5px] font-black text-amber-300 truncate">
                                {targetP.isPlayer ? mc.you : targetP.name} · #{rnk}
                              </p>
                              <button
                                type="button"
                                onClick={() => setInspectedMatchupKey(null)}
                                className="text-xs font-bold text-[#d8c7ad] hover:text-white cursor-pointer leading-none px-0.5 shrink-0"
                              >
                                ×
                              </button>
                            </div>
                            <div className="space-y-0.5 text-[8px] text-[#ded0b9] tabular-nums">
                              <div className="flex justify-between">
                                <span>Status</span>
                                <strong className={targetP.eliminated ? 'text-rose-300' : 'text-amber-300'}>
                                  {targetP.eliminated
                                    ? `KO R${targetP.eliminatedRound ?? round} (#${rnk})`
                                    : `PvE R${round}`}
                                </strong>
                              </div>
                              <div className="flex justify-between">
                                <span>HP</span>
                                <strong className="text-[#f7f0e2]">
                                  {targetP.hp}/{targetP.maxHp}
                                </strong>
                              </div>
                              <div className="flex justify-between">
                                <span>{language === 'en' ? 'Record' : 'Rekor'}</span>
                                <strong className="text-[#f7f0e2]">
                                  {targetP.wins}W - {targetP.losses}L
                                </strong>
                              </div>
                            </div>
                          </>
                        );
                      })()}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Right-Edge Hero Inspector (appears only on right edge when hero is tapped) */}
            {isHeroInspectorVisible && selectedUnit && (() => {
                const def = HERO_BY_ID[selectedUnit.heroId];
                const stats = previewUnitCombatStats(
                  selectedUnit,
                  boardActiveCounts.factions,
                  boardActiveCounts.roles,
                  buffs,
                  teamCreepBuffs,
                  commanderId
                );
                const sellVal = getHeroSellPrice(selectedUnit);
                const factions = getHeroFactions(def);
                const roles = getHeroRoles(def);
                return (
                  <div
                    ref={heroInspectorRef}
                    data-mc-hud-block="1"
                    className="pointer-events-auto min-h-0 max-h-[42dvh] overflow-y-auto w-[132px] sm:w-[146px] lg:w-[164px] rounded-xl bg-[#1b1611]/92 border border-[#c8a97e]/70 p-1.5 text-[#f7f0e2] shadow-2xl space-y-1"
                  >
                    <div className="flex items-start justify-between gap-1">
                      <div className="flex items-center gap-1 min-w-0">
                        <MiniChessHeroVector heroId={selectedUnit.heroId} team="player" size={20} className="w-5 h-5 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[9px] lg:text-[10px] font-extrabold truncate leading-tight">
                            {def.name} {renderStarsText(selectedUnit.star)}
                          </p>
                          <p className="text-[7.5px] lg:text-[8.5px] font-bold text-amber-300 leading-tight">
                            {def.cost}G
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedUid(null)}
                        className="text-xs font-bold text-[#d8c7ad] hover:text-white cursor-pointer leading-none px-0.5 shrink-0"
                        aria-label={language === 'en' ? 'Close hero info' : 'Tutup info hero'}
                      >
                        ×
                      </button>
                    </div>

                    {/* Faction & Role Icons Only */}
                    <div className="flex flex-wrap items-center gap-1">
                      {factions.map((fid) => (
                        <span
                          key={fid}
                          title={FACTIONS[fid].name}
                          className="inline-flex items-center justify-center p-1 rounded border border-[#c8a97e]/45 bg-[#2a2118]/90"
                        >
                          <FactionVectorIcon factionId={fid} size={10} />
                        </span>
                      ))}
                      {roles.map((rid) => (
                        <span
                          key={rid}
                          title={ROLES[rid].name}
                          className="inline-flex items-center justify-center p-1 rounded border border-teal-400/45 bg-teal-950/75"
                        >
                          <RoleVectorIcon roleId={rid} size={10} />
                        </span>
                      ))}
                    </div>

                    <p className="text-[7.5px] lg:text-[8.5px] font-bold text-emerald-300 tabular-nums leading-tight">
                      HP {stats.maxHp} · ATK {stats.atk} · DEF {stats.shield}
                    </p>

                    {/* Basic Attack & Skill Attack Info */}
                    <div className="space-y-0.5 pt-0.5 border-t border-[#c8a97e]/30">
                      <div className="text-[7px] lg:text-[7.5px] text-[#e1d2ba] leading-tight">
                        <strong className="text-emerald-300">{language === 'en' ? 'Basic' : 'Dasar'}:</strong>{' '}
                        {language === 'en' ? def.combatKit.basicNameEn : def.combatKit.basicName} —{' '}
                        {language === 'en' ? def.combatKit.basicDescEn : def.combatKit.basicDesc}
                      </div>
                      <div className="text-[7px] lg:text-[7.5px] text-[#e1d2ba] leading-tight">
                        <strong className="text-amber-300">
                          {language === 'en' ? 'Skill' : 'Skill'} ({def.combatKit.manaMax}M):
                        </strong>{' '}
                        {language === 'en' ? def.combatKit.nameEn : def.combatKit.name} —{' '}
                        {language === 'en' ? def.combatKit.skillDescEn : def.combatKit.skillDesc}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 pt-0.5">
                      {phase === 'PREP' && (
                        <button
                          type="button"
                          onClick={handleToggleDeploySelected}
                          className="flex-1 px-1 py-0.5 rounded-md bg-teal-900/90 hover:bg-teal-800 border border-teal-400/75 text-teal-100 text-[8px] lg:text-[8.5px] font-bold cursor-pointer truncate"
                        >
                          {selectedUnit.location === 'board' ? mc.toBench : mc.toBoard}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleSellSelected}
                        title={mc.sellBtn.replace('{val}', String(sellVal))}
                        className="flex-1 px-1 py-0.5 rounded-md bg-amber-500/90 hover:bg-amber-400 border border-amber-200 text-[#1d160f] text-[8px] lg:text-[8.5px] font-extrabold cursor-pointer truncate"
                      >
                        {mc.sellBtn.replace('{val}', String(sellVal))}
                      </button>
                    </div>
                  </div>
                );
              })()}
          </div>
        </div>
      </div>

      {/* Standalone Bottom-Right Collapsible Shop & Sell Container (separate from board+bench) */}
      <div className="pointer-events-none fixed bottom-1.5 right-1.5 sm:bottom-2 sm:right-2 [@media(max-height:500px)]:bottom-1 [@media(max-height:500px)]:right-1 z-[26] flex flex-row sm:flex-col [@media(max-height:500px)]:flex-col items-center sm:items-end [@media(max-height:500px)]:items-end gap-1.5 sm:gap-1">
        {isDraggingBenchHero && (() => {
          const draggedUnit = dragState?.active
            ? ownedUnits.find((u) => u.uid === dragState.unitUid) ?? null
            : null;
          const sellPrice = draggedUnit ? getHeroSellPrice(draggedUnit) : null;
          return (
            <div
              data-mc-drop-sell="1"
              className={`pointer-events-auto px-3 py-1.5 rounded-xl border font-black text-[11px] uppercase tracking-wider shadow-2xl transition-all flex items-center gap-1.5 ${
                dragState?.hoverTarget?.kind === 'sell'
                  ? 'bg-rose-600 border-white text-white scale-105 ring-2 ring-rose-300'
                  : 'bg-rose-950/92 border-rose-400 text-rose-100 animate-pulse'
              }`}
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-300" />
              <span>
                {sellPrice !== null
                  ? mc.sellBtn.replace('{val}', String(sellPrice))
                  : language === 'en'
                    ? 'Sell'
                    : 'Jual'}
              </span>
            </div>
          );
        })()}

        <div
          ref={shopPanelRef}
          data-mc-shop-panel="1"
          data-mc-hud-block="1"
          className="pointer-events-auto relative shrink-0 flex flex-col gap-1 rounded-xl bg-[#1a1510]/90 border border-[#c8a97e]/55 p-1 text-[#f7f0e2] shadow-2xl"
        >
          {isShopCollapsed ? (
            <div className="flex items-center gap-1">
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  setIsGoldTooltipOpen((p) => !p);
                }}
                className="inline-flex items-center gap-1 px-1.5 h-6 rounded-lg bg-amber-500/90 border border-amber-200 text-[#1d160f] text-[10px] font-black tabular-nums cursor-pointer hover:bg-amber-400 transition-colors"
                title={mc.goldInterestTooltip.replace('{interest}', String(calculateGoldInterest(gold)))}
              >
                <CoinVectorIcon className="w-3 h-3" />
                <span>{gold}</span>
              </div>
              <button
                ref={shopToggleBtnRef}
                data-mc-shop-toggle="1"
                type="button"
                onClick={() => {
                  setSynergyOpen(false);
                  setInspectedSynergyId(null);
                  setIsShopCollapsed(false);
                }}
                className="h-6 px-1.5 rounded-lg bg-teal-900/90 hover:bg-teal-800 border border-teal-400/75 text-teal-100 text-[9.5px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
                aria-label={language === 'en' ? 'Expand shop' : 'Buka toko'}
              >
                <Store className="w-3 h-3" />
                <span className="hidden sm:inline">{language === 'en' ? 'Shop' : 'Toko'}</span>
                <ChevronUp className="w-3 h-3" />
              </button>
            </div>
          ) : (
            <div className="w-[184px] [@media(max-height:500px)]:w-[158px] sm:w-[172px] md:w-[192px] lg:w-[232px] flex flex-col gap-1">
              {/* Compact Gold & Shop Actions Header */}
              <div className="flex items-center gap-0.5">
                <div
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsGoldTooltipOpen((p) => !p);
                  }}
                  className="inline-flex items-center gap-0.5 px-1.5 h-6 rounded-md bg-amber-500/92 border border-amber-200 text-[#1d160f] text-[10px] font-black tabular-nums shrink-0 cursor-pointer hover:bg-amber-400 transition-colors"
                  title={mc.goldInterestTooltip.replace('{interest}', String(calculateGoldInterest(gold)))}
                >
                  <CoinVectorIcon className="w-3 h-3" />
                  <span>{gold}</span>
                </div>

                <button
                  type="button"
                  disabled={isLocked || shopLocked || (freeRerolls <= 0 && gold < REROLL_COST)}
                  onClick={handleRerollShop}
                  className="flex-1 h-6 px-1 rounded-md bg-[#2c241c] hover:bg-[#3b3025] border border-[#c8a97e]/55 text-[8.5px] lg:text-[9px] font-bold inline-flex items-center justify-center gap-0.5 cursor-pointer disabled:opacity-45 truncate"
                >
                  <RefreshCw className="w-2.5 h-2.5 text-emerald-300 shrink-0" />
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
                  className="flex-1 h-6 px-1 rounded-md bg-[#2c241c] hover:bg-[#3b3025] border border-[#c8a97e]/55 text-[8.5px] lg:text-[9px] font-bold cursor-pointer disabled:opacity-45 truncate"
                >
                  {isBoardFull
                    ? deployCap > MAX_DEPLOY_CAP
                      ? mc.teamMaxPlus
                      : mc.teamMax
                    : mc.addSlot.replace('{cost}', String(upgradeCost))}
                </button>

                <button
                  type="button"
                  onClick={handleToggleShopLock}
                  className={`h-6 w-6 rounded-md border inline-flex items-center justify-center cursor-pointer shrink-0 ${
                    shopLocked
                      ? 'bg-amber-500 border-amber-200 text-[#1d160f]'
                      : 'bg-[#2c241c] border-[#c8a97e]/55 text-[#f7f0e2]'
                  }`}
                  title={shopLocked ? mc.lockShopActive : mc.lockShopBtn}
                  aria-label={shopLocked ? mc.lockShopActive : mc.lockShopBtn}
                >
                  <Lock className="w-2.5 h-2.5" />
                </button>

                <button
                  ref={shopToggleBtnRef}
                  data-mc-shop-toggle="1"
                  type="button"
                  onClick={() => setIsShopCollapsed(true)}
                  className="h-6 w-6 rounded-md bg-[#2c241c] hover:bg-[#3b3025] border border-[#c8a97e]/55 text-[#e6d7be] inline-flex items-center justify-center cursor-pointer shrink-0"
                  title={language === 'en' ? 'Minimize shop' : 'Perkecil toko'}
                  aria-label={language === 'en' ? 'Minimize shop' : 'Perkecil toko'}
                >
                  <ChevronDown className="w-3 h-3" />
                </button>
              </div>

              <div className="text-[7px] lg:text-[8px] font-bold text-[#d8c7ad] tabular-nums px-0.5 truncate leading-tight">
                {mc.shopOddsLabel
                  .replace('{tier}', currentShopOdds.label)
                  .replace('{c1}', String(currentShopOdds.cost1))
                  .replace('{c2}', String(currentShopOdds.cost2))
                  .replace('{c3}', String(currentShopOdds.cost3))}
              </div>

              {/* Compact 2x2 Floating Shop Cards */}
              <div className="grid grid-cols-2 gap-1">
                {shopSlots.map((slot) => {
                  const hero = HERO_BY_ID[slot.heroId];
                  const copies = copyCountByHero[hero.id] ?? 0;
                  return (
                    <button
                      key={slot.slotId}
                      type="button"
                      disabled={!canInteractBenchAndShop || slot.sold}
                      onClick={() => handleBuyFromShop(slot)}
                      className={`rounded-md border px-1 py-0.5 text-left flex items-center gap-1 transition-all min-h-[34px] lg:min-h-[40px] ${
                        slot.sold
                          ? 'bg-stone-900/45 border-stone-600/35 opacity-40 cursor-not-allowed'
                          : gold < hero.cost
                            ? 'bg-[#2a221a]/82 border-[#c8a97e]/35 opacity-75 cursor-pointer'
                            : 'bg-[#f8f1e4]/96 border-[#c8a97e] hover:bg-white cursor-pointer text-[#211b16]'
                      }`}
                    >
                      <MiniChessHeroVector heroId={hero.id} team="neutral" size={24} className="w-5 h-5 lg:w-6 lg:h-6 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-0.5 leading-none">
                          <span
                            className={`text-[8px] lg:text-[9px] font-black truncate ${
                              gold < hero.cost || slot.sold ? 'text-[#f3e8d5]' : 'text-[#211b16]'
                            }`}
                          >
                            {hero.name}
                          </span>
                          <span
                            className={`inline-flex items-center gap-0.5 text-[7.5px] lg:text-[8.5px] font-black shrink-0 ${
                              gold < hero.cost || slot.sold ? 'text-amber-300' : 'text-amber-800'
                            }`}
                          >
                            {slot.sold ? (
                              mc.soldLabel
                            ) : (
                              <>
                                {hero.cost}
                                <CoinVectorIcon className="w-2 h-2" />
                              </>
                            )}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-0.5 text-[6.5px] lg:text-[7.5px] font-bold mt-[2px] leading-none">
                          <span
                            className={`inline-flex items-center gap-0.5 min-w-0 truncate ${
                              gold < hero.cost || slot.sold ? 'text-[#d8c7ad]' : 'text-[#5a4e42]'
                            }`}
                          >
                            {getHeroFactions(hero).map((fid) => (
                              <FactionVectorIcon key={fid} factionId={fid} size={7} />
                            ))}
                            <RoleVectorIcon roleId={hero.role} size={7} />
                            <span className="truncate">{ROLES[hero.role].name}</span>
                          </span>
                          {copies > 0 && !slot.sold && (
                            <span className={`font-black tabular-nums shrink-0 ${gold < hero.cost ? 'text-emerald-300' : 'text-[#0f766e]'}`}>
                              {copies % 3}/3
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Drag Ghost (covers both DOM drags and 3D board drags) */}
      {(dragState?.active || board3DDrag) && (() => {
        const activeUid = dragState?.active ? dragState.unitUid : board3DDrag?.unitUid;
        const posX = dragState?.active ? dragState.currentX : board3DDrag?.clientX ?? 0;
        const posY = dragState?.active ? dragState.currentY : board3DDrag?.clientY ?? 0;
        if (!activeUid) return null;

        const isTower =
          (dragState?.active && dragState.kind === 'tower') ||
          summonedTowers.some((t) => t.id === activeUid);

        if (isTower) {
          const tw = summonedTowers.find((t) => t.id === activeUid);
          return (
            <div
              aria-hidden="true"
              className="fixed z-[95] pointer-events-none -translate-x-1/2 -translate-y-1/2 painted-card rounded-xl px-2 py-1 flex flex-col items-center border border-amber-500/80 shadow-2xl ring-2 ring-amber-400"
              style={{ left: posX, top: posY }}
            >
              <SpecialUnitVector
                kind="archer_tower"
                team="player"
                factionId={tw?.faction}
                size={36}
              />
              <span className="text-[9.5px] font-black text-amber-950">{mc.towerShortLabel}</span>
            </div>
          );
        }

        const unit = ownedUnits.find((u) => u.uid === activeUid);
        if (!unit) return null;
        const hoveringBench = Boolean(
          (dragState?.active && dragState.hoverTarget?.kind === 'bench') ||
            (board3DDrag && board3DDrag.benchIndex !== null)
        );
        const hoveringSell = Boolean(
          dragState?.active && dragState.hoverTarget?.kind === 'sell'
        );
        return (
          <div
            aria-hidden="true"
            className={`fixed z-[95] pointer-events-none -translate-x-1/2 -translate-y-1/2 painted-card rounded-xl px-2 py-1 flex flex-col items-center ${
              hoveringSell
                ? 'ring-2 ring-rose-400'
                : hoveringBench
                  ? 'ring-2 ring-emerald-400'
                  : ''
            }`}
            style={{ left: posX, top: posY }}
          >
            <MiniChessHeroVector heroId={unit.heroId} team="player" star={unit.star} size={42} />
            <span className="text-[9.5px] font-black">
              {HERO_BY_ID[unit.heroId].name} ★{unit.star}
            </span>
            {hoveringSell ? (
              <span className="text-[8.5px] font-extrabold text-rose-700">
                → {language === 'en' ? 'Sell' : 'Jual'} +{getHeroSellPrice(unit)}G
              </span>
            ) : hoveringBench ? (
              <span className="text-[8.5px] font-extrabold text-[#0f766e]">
                → {mc.toBench}
              </span>
            ) : null}
          </div>
        );
      })()}

      {/* Creep Reward Modal */}
      {isRewardModalOpen && activePendingReward && phase === 'PREP' && (
        <div
          className="fixed inset-0 z-[75] flex items-center justify-center p-3 bg-black/60"
          role="dialog"
          aria-modal="true"
          onClick={() => setIsRewardModalOpen(false)}
        >
          <div
            className="painted-card w-full max-w-md [@media(max-height:500px)]:max-w-2xl max-h-[94dvh] overflow-hidden rounded-2xl p-3 sm:p-4 [@media(max-height:500px)]:p-3 space-y-2 sm:space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#cbb797]">
              <span className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-800">
                <Gift className="w-4 h-4" />
                {mc.rewardSourceRound.replace('{r}', String(activePendingReward.sourceRound))}
              </span>
              <button
                type="button"
                onClick={() => setIsRewardModalOpen(false)}
                className="painted-btn-secondary px-2 py-0.5 rounded-lg text-xs font-bold cursor-pointer"
              >
                {mc.deferRewardBtn}
              </button>
            </div>

            {activePendingReward.mode === 'normal_buff' && (
              <>
                <div className="text-center">
                  <h3 className="font-display text-base font-black text-[#0f766e] inline-flex items-center gap-1.5">
                    <Shield className="w-4 h-4" />
                    {mc.creepNormalRewardTitle}
                  </h3>
                  <p className="text-xs text-[#5a4e42]">{mc.creepNormalRewardSub}</p>
                </div>
                <div className="grid grid-cols-1 [@media(max-height:500px)]:grid-cols-3 gap-1.5 sm:gap-2">
                  {CREEP_BUFF_CHOICES.map((buff) => (
                    <button
                      key={buff.id}
                      type="button"
                      onClick={() => handlePickNormalCreepBuff(buff)}
                      className="w-full painted-panel rounded-xl p-2.5 sm:p-3 text-left hover:border-[#0f766e] cursor-pointer"
                    >
                      <p className="font-display text-xs sm:text-sm font-black leading-tight" style={{ color: buff.accentHex }}>
                        {language === 'en' ? buff.titleEn : buff.title}
                      </p>
                      <p className="text-[11px] sm:text-xs text-[#5a4e42] mt-0.5 leading-snug line-clamp-3">
                        {language === 'en' ? buff.descEn : buff.desc}
                      </p>
                    </button>
                  ))}
                </div>
              </>
            )}

            {activePendingReward.mode === 'mid_gold_hp' && (
              <>
                <div className="text-center">
                  <h3 className="font-display text-base font-black text-amber-800 inline-flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" />
                    {mc.creepMidRewardTitle}
                  </h3>
                  <p className="text-xs text-[#5a4e42]">{mc.creepMidRewardSub}</p>
                </div>
                <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                  {(activePendingReward.heroChoices ?? []).map((hero) => {
                    const factions = getHeroFactions(hero);
                    const roles = getHeroRoles(hero);
                    return (
                      <button
                        key={hero.id}
                        type="button"
                        onClick={() => handlePickMidCreepHero(hero)}
                        className="painted-panel rounded-xl p-1.5 sm:p-2 flex flex-col items-center gap-0.5 sm:gap-1 min-w-0 hover:border-[#0f766e] cursor-pointer"
                      >
                        <span className="text-[10px] font-black text-sky-700 leading-none">
                          ★★ · {hero.cost}G
                        </span>
                        <MiniChessHeroVector heroId={hero.id} team="player" size={40} className="w-9 h-9 sm:w-10 sm:h-10" />
                        <p className="text-[11px] sm:text-xs font-extrabold text-[#211b16] truncate max-w-full leading-tight">
                          {hero.name}
                        </p>
                        <div className="w-full flex flex-col items-center gap-0.5 mt-0.5">
                          <span className="inline-flex items-center justify-center gap-0.5 max-w-full px-1 py-0.5 rounded bg-[#f4ead8] border border-[#d6c3a5] text-[8.5px] sm:text-[9.5px] font-bold text-[#4a3e33] leading-none">
                            {factions.map((fid) => (
                              <FactionVectorIcon key={fid} factionId={fid} size={9} />
                            ))}
                            <span className="truncate">
                              {factions.map((f) => FACTIONS[f].name).join('+')}
                            </span>
                          </span>
                          <span
                            className="inline-flex items-center justify-center gap-0.5 max-w-full px-1 py-0.5 rounded bg-white/80 border border-[#d6c3a5] text-[8.5px] sm:text-[9.5px] font-bold leading-none"
                            style={{ color: ROLES[hero.role].colorHex }}
                          >
                            {roles.map((rid) => (
                              <RoleVectorIcon key={rid} roleId={rid} size={9} />
                            ))}
                            <span className="truncate">
                              {roles.map((r) => ROLES[r].name).join('+')}
                            </span>
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {activePendingReward.mode === 'mid_monster_reward' && (
              <>
                <div className="text-center">
                  <h3 className="font-display text-base font-black text-amber-800 inline-flex items-center gap-1.5">
                    <Gift className="w-4 h-4" />
                    {mc.creepMidMonsterRewardTitle}
                  </h3>
                  <p className="text-xs text-[#5a4e42]">{mc.creepMidMonsterRewardSub}</p>
                </div>
                <div className="grid grid-cols-1 [@media(max-height:500px)]:grid-cols-3 gap-1.5 sm:gap-2">
                  {MID_MONSTER_REWARD_CHOICES.map((reward) => (
                    <button
                      key={reward.id}
                      type="button"
                      onClick={() => handlePickMidMonsterReward(reward)}
                      className="w-full painted-panel rounded-xl p-2.5 sm:p-3 text-left hover:border-[#0f766e] cursor-pointer"
                    >
                      <p className="font-display text-xs sm:text-sm font-black leading-tight" style={{ color: reward.accentHex }}>
                        {language === 'en' ? reward.titleEn : reward.title}
                      </p>
                      <p className="text-[11px] sm:text-xs text-[#5a4e42] mt-0.5 leading-snug line-clamp-3">
                        {language === 'en' ? reward.descEn : reward.desc}
                      </p>
                    </button>
                  ))}
                </div>
              </>
            )}

            {activePendingReward.mode === 'boss_special_offer' && (
              <>
                <div className="text-center">
                  <h3 className="font-display text-base font-black text-[#0f766e]">
                    {mc.creepSpecialOfferTitle}
                  </h3>
                  <p className="text-xs text-[#5a4e42]">{mc.creepSpecialOfferSub}</p>
                </div>
                <div className="grid grid-cols-1 [@media(max-height:500px)]:grid-cols-3 gap-1.5 sm:gap-2">
                  {BOSS_SPECIAL_OFFERS.map((offer) => (
                    <button
                      key={offer.id}
                      type="button"
                      onClick={() => handlePickBossSpecialOffer(offer)}
                      className="w-full painted-panel rounded-xl p-2.5 sm:p-3 text-left hover:border-[#0f766e] cursor-pointer"
                    >
                      <p className="font-display text-xs sm:text-sm font-black leading-tight" style={{ color: offer.accentHex }}>
                        {language === 'en' ? offer.titleEn : offer.title}
                      </p>
                      <p className="text-[11px] sm:text-xs text-[#5a4e42] mt-0.5 leading-snug line-clamp-3">
                        {language === 'en' ? offer.descEn : offer.desc}
                      </p>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Aether Card Modal (Round 10) */}
      {goGoChoices.length > 0 && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-2.5 sm:p-3 bg-black/60" role="dialog" aria-modal="true">
          <div className="painted-card w-full max-w-md [@media(max-height:500px)]:max-w-2xl max-h-[94dvh] overflow-hidden rounded-2xl p-3 sm:p-4 [@media(max-height:500px)]:p-3 space-y-2 sm:space-y-3">
            <div className="text-center">
              <h3 className="font-display text-sm sm:text-base font-black text-[#0f766e] inline-flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" />
                {mc.goGoTitle.replace('{round}', String(round))}
              </h3>
              <p className="text-[11px] sm:text-xs text-[#5a4e42] line-clamp-1">{mc.goGoSubtitle}</p>
            </div>
            <div className="grid grid-cols-1 [@media(max-height:500px)]:grid-cols-3 gap-1.5 sm:gap-2">
              {goGoChoices.map((card) => (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => handlePickGoGoCard(card)}
                  className="w-full painted-panel rounded-xl p-2 sm:p-2.5 text-left hover:border-[#0f766e] cursor-pointer flex items-center [@media(max-height:500px)]:flex-col [@media(max-height:500px)]:items-start gap-2"
                >
                  <div className="shrink-0 w-9 h-9 [@media(max-height:500px)]:w-8 [@media(max-height:500px)]:h-8 rounded-lg bg-amber-100/80 border border-amber-500/60 flex items-center justify-center">
                    {card.id === 'random_faction' && card.bonusFaction ? (
                      <FactionVectorIcon factionId={card.bonusFaction} size={22} />
                    ) : card.id === 'archer_tower_role' ? (
                      <SpecialUnitVector kind="archer_tower" team="player" size={28} />
                    ) : (
                      <span className="font-display text-sm font-black text-[#0f766e]">+1</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1">
                      <p className="font-display text-xs sm:text-sm font-black leading-tight truncate" style={{ color: card.accentHex }}>
                        {language === 'en' ? card.titleEn : card.title}
                      </p>
                      {card.id === 'archer_tower_role' && card.towerRole && (
                        <RoleVectorIcon roleId={card.towerRole} size={11} />
                      )}
                    </div>
                    <p className="text-[10.5px] sm:text-xs text-[#5a4e42] mt-0.5 leading-snug line-clamp-3">
                      {language === 'en' ? card.descEn : card.desc}
                    </p>
                    {card.id === 'archer_tower_role' && (
                      <p className="text-[9.5px] font-bold text-amber-900 mt-0.5 tabular-nums">
                        HP {ARCHER_TOWER_STATS.maxHp} · SHD {ARCHER_TOWER_STATS.shield} · ATK {ARCHER_TOWER_STATS.atk}
                      </p>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Forfeit Confirmation Modal */}
      {showForfeitConfirm && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-3 bg-black/65" role="dialog" aria-modal="true">
          <div className="painted-card w-full max-w-sm max-h-[92dvh] overflow-hidden rounded-2xl p-3.5 sm:p-4 text-center space-y-2.5 sm:space-y-3">
            <div className="w-11 h-11 rounded-xl bg-red-100 border border-red-400 text-red-700 flex items-center justify-center mx-auto">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h3 className="font-display text-base font-black text-[#211b16]">{mc.forfeitTitle}</h3>
            <p className="text-xs text-[#5a4e42]">{mc.forfeitDesc}</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowForfeitConfirm(false);
                  handleForfeitConfirm();
                }}
                className="flex-1 h-10 rounded-xl bg-red-700 hover:bg-red-800 border-2 border-[#211b16] text-white text-xs font-extrabold cursor-pointer"
              >
                {mc.forfeitConfirmBtn}
              </button>
              <button
                type="button"
                onClick={() => setShowForfeitConfirm(false)}
                className="painted-btn-secondary flex-1 h-10 rounded-xl text-xs font-bold cursor-pointer"
              >
                {mc.cancelBtn}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hero Synergy Matrix Modal */}
      {showHeroMatrix && (
        <div
          className="fixed inset-0 z-[85] flex items-center justify-center p-3 bg-black/50"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowHeroMatrix(false)}
        >
          <div
            className="painted-card w-fit max-w-[min(92vw,680px)] max-h-[78dvh] [@media(max-height:500px)]:max-h-[86dvh] rounded-xl flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 border-b border-[#cbb797] shrink-0">
              <h3 className="font-display text-[11px] sm:text-xs font-black text-[#211b16] inline-flex items-center gap-1.5 truncate">
                <Grid3x3 className="w-3.5 h-3.5 text-[#0f766e] shrink-0" />
                <span className="truncate">{mc.heroTableTitle}</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowHeroMatrix(false)}
                className="w-6 h-6 rounded-md painted-btn-secondary flex items-center justify-center cursor-pointer shrink-0"
                aria-label={mc.heroTableClose}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="min-h-0 overflow-auto overscroll-contain p-1.5">
              <table className="w-full table-auto border-collapse text-[8px] sm:text-[9.5px] leading-tight">
                <thead>
                  <tr>
                    <th className="border border-[#cbb797] bg-[#efe4cf] px-1.5 py-1 text-left font-bold text-[#4e4236] whitespace-nowrap">
                      <span className="hidden sm:inline">{mc.heroTableCorner}</span>
                      <span className="sm:hidden">F\R</span>
                    </th>
                    {(Object.keys(ROLES) as RoleId[]).map((rid) => (
                      <th key={rid} className="border border-[#cbb797] bg-[#efe4cf] px-1 py-1 text-center align-middle">
                        <div className="inline-flex flex-col sm:flex-row items-center justify-center gap-0.5 font-extrabold" style={{ color: ROLES[rid].colorHex }}>
                          <RoleVectorIcon roleId={rid} size={10} />
                          <span className="hidden sm:inline whitespace-nowrap">{ROLES[rid].name}</span>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(Object.keys(FACTIONS) as FactionId[]).map((fid) => (
                    <tr key={fid}>
                      <td className="border border-[#cbb797] bg-[#f8f1e4] px-1.5 py-1 font-extrabold text-[#211b16] whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <FactionVectorIcon factionId={fid} size={10} />
                          <span className="text-[7.5px] sm:text-[9px]">{FACTIONS[fid].name}</span>
                        </div>
                      </td>
                      {(Object.keys(ROLES) as RoleId[]).map((rid) => {
                        const matches = HERO_ROSTER.filter((h) => heroHasFaction(h, fid) && heroHasRole(h, rid));
                        return (
                          <td key={`${fid}-${rid}`} className="border border-[#cbb797] bg-[#fffdf8] px-1 py-1 align-middle text-center">
                            {matches.length === 0 ? (
                              <span className="text-stone-300">·</span>
                            ) : (
                              <div className="flex flex-wrap gap-0.5 justify-center">
                                {matches.map((h) => {
                                  const owned = (copyCountByHero[h.id] ?? 0) > 0;
                                  return (
                                    <button
                                      key={h.id}
                                      type="button"
                                      onClick={() => setHeroTableSelectedId(h.id)}
                                      className={`rounded border p-0.5 sm:px-1 sm:py-0.5 inline-flex items-center gap-0.5 cursor-pointer ${
                                        heroTableSelectedId === h.id
                                          ? 'bg-violet-100 border-violet-500 ring-1 ring-violet-300'
                                          : owned
                                            ? 'bg-emerald-100 border-emerald-600'
                                            : 'bg-[#f8f1e4] border-[#cbb797]'
                                      }`}
                                      aria-label={h.name}
                                      title={`${h.name} (${h.cost}G)`}
                                    >
                                      <MiniChessHeroVector heroId={h.id} team={owned ? 'player' : 'neutral'} size={14} />
                                      <span className="hidden md:inline font-bold text-[#211b16] text-[8.5px] whitespace-nowrap">{h.name}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {(() => {
              const h = HERO_BY_ID[heroTableSelectedId] ?? HERO_ROSTER[0];
              return (
                <div className="border-t border-[#cbb797] bg-[#efe4cf] px-2.5 py-1.5 flex items-center gap-1.5 text-[9.5px] sm:text-[10.5px] leading-snug shrink-0">
                  <MiniChessHeroVector heroId={h.id} team="neutral" size={18} />
                  <div className="min-w-0 line-clamp-2">
                    <span className="font-black text-[#211b16]">{h.name} ({h.cost}G)</span>
                    <span className="mx-1 opacity-45">·</span>
                    <span className="text-[#4e4236]">
                      <strong>{mc.basicAtkLabel}:</strong>{' '}
                      {language === 'en' ? h.combatKit.basicNameEn : h.combatKit.basicName}
                    </span>
                    <span className="mx-1 opacity-45">·</span>
                    <span className="text-violet-900">
                      <strong>{mc.skillLabel}:</strong>{' '}
                      {language === 'en' ? `${h.combatKit.nameEn} — ${h.combatKit.skillDescEn}` : `${h.combatKit.name} — ${h.combatKit.skillDesc}`}
                    </span>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* Game Over / Top 2 Victory Modal */}
      {phase === 'GAME_OVER' && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-2.5 sm:p-3 bg-black/65" role="dialog" aria-modal="true">
          <div className="painted-card w-full max-w-sm [@media(max-height:500px)]:max-w-lg max-h-[94dvh] overflow-hidden rounded-2xl p-3 sm:p-4 [@media(max-height:500px)]:p-3 space-y-2 sm:space-y-3">
            <div className="text-center space-y-0.5 sm:space-y-1 [@media(max-height:500px)]:flex [@media(max-height:500px)]:items-center [@media(max-height:500px)]:justify-center [@media(max-height:500px)]:gap-2.5 [@media(max-height:500px)]:text-left [@media(max-height:500px)]:space-y-0">
              <div className="flex justify-center shrink-0">
                {playerPlacement <= 2 ? (
                  <div className="w-10 h-10 sm:w-12 sm:h-12 [@media(max-height:500px)]:w-9 [@media(max-height:500px)]:h-9 rounded-xl sm:rounded-2xl bg-amber-100 border-2 border-amber-600 flex items-center justify-center">
                    <TrophyVectorIcon className="w-6 h-6 sm:w-7 sm:h-7" />
                  </div>
                ) : (
                  <div className="w-10 h-10 sm:w-12 sm:h-12 [@media(max-height:500px)]:w-9 [@media(max-height:500px)]:h-9 rounded-xl sm:rounded-2xl bg-red-100 border-2 border-red-600 flex items-center justify-center">
                    <EliminatedVectorIcon className="w-6 h-6 sm:w-7 sm:h-7" />
                  </div>
                )}
              </div>
              <div className="min-w-0">
                <h3 className="font-display text-base sm:text-lg font-black text-[#211b16] leading-tight">
                  {playerPlacement <= 2
                    ? mc.winTitle.replace('{rank}', String(playerPlacement))
                    : mc.loseTitle.replace('{rank}', String(playerPlacement))}
                </h3>
                <p className="text-[11px] sm:text-xs font-bold text-[#0f766e]">
                  {playerPlacement <= 2
                    ? mc.coinRewardLabel.replace('{coins}', String(playerPlacement === 1 ? 45 : 30))
                    : mc.noRewardTop2Note}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 [@media(max-height:500px)]:grid-cols-2 gap-1.5">
              {rankedParticipants.map((p, idx) => (
                <div
                  key={p.id}
                  className={`rounded-xl border p-1.5 sm:p-2 flex items-center justify-between gap-2 min-w-0 ${
                    p.isPlayer ? 'bg-emerald-50 border-[#0f766e]' : 'bg-[#f8f1e4] border-[#cbb797]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                    <span className="text-[11px] sm:text-xs font-black text-[#5a4e42] tabular-nums w-5 shrink-0">#{idx + 1}</span>
                    <ParticipantVectorAvatar
                      heroId={p.avatarHero}
                      accentHex={p.accentHex}
                      isPlayer={p.isPlayer}
                      eliminated={p.eliminated}
                      size={24}
                    />
                    <span className="text-[11px] sm:text-xs font-extrabold text-[#211b16] truncate">
                      {p.isPlayer ? mc.youTag.replace('{name}', playerName || mc.you) : p.name}
                    </span>
                  </div>
                  <span className="text-[11px] sm:text-xs font-bold tabular-nums text-[#5a4e42] shrink-0">
                    {p.eliminated ? `KO R${p.eliminatedRound ?? round}` : `${p.hp} HP`}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={handlePlayAgain}
                className="painted-btn-primary flex-1 h-9 sm:h-10 rounded-xl text-xs font-extrabold cursor-pointer"
              >
                {mc.playAgain}
              </button>
              <button
                type="button"
                onClick={handleExit}
                className="painted-btn-secondary flex-1 h-9 sm:h-10 rounded-xl text-xs font-bold cursor-pointer"
              >
                {mc.backToLobby}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Gold Income Estimate Tooltip Overlay */}
      {isGoldTooltipOpen && (
        <div
          className="fixed inset-0 z-[76] bg-transparent"
          onClick={() => setIsGoldTooltipOpen(false)}
        >
          <div
            data-mc-gold-tooltip="1"
            className={`absolute ${
              isShopCollapsed
                ? 'bottom-11 sm:bottom-12'
                : 'bottom-[134px] [@media(max-height:500px)]:bottom-[128px] sm:bottom-[136px] lg:bottom-[150px]'
            } right-2 w-52 rounded-xl bg-[#1a1510]/90 border border-[#c8a97e]/50 p-2 text-[#f7f0e2] shadow-2xl space-y-1 text-[11px] font-medium`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#c8a97e]/25 pb-1 font-extrabold text-amber-300">
              <span>{language === 'en' ? 'Next Round Gold Estimate' : 'Estimasi Gold Ronde Depan'}</span>
              <button
                type="button"
                onClick={() => setIsGoldTooltipOpen(false)}
                className="text-xs font-bold text-[#d8c7ad] hover:text-white cursor-pointer"
              >
                ×
              </button>
            </div>
            <div className="space-y-0.5 text-[10px] text-[#e1d2ba]">
              <div className="flex justify-between">
                <span>{language === 'en' ? 'Base Round Income' : 'Pendapatan Dasar'}:</span>
                <span className="font-bold text-amber-200">+5G</span>
              </div>
              <div className="flex justify-between">
                <span>{language === 'en' ? 'Interest (10G = +1G)' : 'Bunga (10G = +1G)'}:</span>
                <span className="font-bold text-emerald-300">+{calculateGoldInterest(gold)}G</span>
              </div>
              {(() => {
                const cmdBonus = getCommanderEffects(commanderId, round).roundGoldBonus + teamCreepBuffs.commanderGoldPerRound;
                if (cmdBonus > 0) {
                  return (
                    <div className="flex justify-between">
                      <span>{language === 'en' ? 'Commander / Buff' : 'Commander / Buff'}:</span>
                      <span className="font-bold text-sky-300">+{cmdBonus}G</span>
                    </div>
                  );
                }
                return null;
              })()}
              <div className="flex justify-between border-t border-[#c8a97e]/25 pt-1 font-black text-amber-300 text-[11px]">
                <span>{language === 'en' ? 'Total Estimated' : 'Total Estimasi'}:</span>
                <span>+{5 + calculateGoldInterest(gold) + getCommanderEffects(commanderId, round).roundGoldBonus + teamCreepBuffs.commanderGoldPerRound}G</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
