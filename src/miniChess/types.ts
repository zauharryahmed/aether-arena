export type Language = 'id' | 'en';

export type FactionId =
  | 'rim_rimba'
  | 'bara_senja'
  | 'bayu_angin'
  | 'karang_batu'
  | 'taring_liar'
  | 'embunnusa'
  | 'kilau_fajar'
  | 'summoner';

export type RoleId =
  | 'defender'
  | 'bruiser'
  | 'swordsman'
  | 'marksman'
  | 'mage'
  | 'assassin';

export type HeroId =
  | 'gorilla'
  | 'orangutan'
  | 'chameleon'
  | 'phoenix'
  | 'salamander'
  | 'basilisk'
  | 'falcon'
  | 'sylph'
  | 'swallow'
  | 'turtle'
  | 'armadillo'
  | 'golem'
  | 'wolf'
  | 'lynx'
  | 'badger'
  | 'owl'
  | 'axolotl'
  | 'mantis'
  | 'kitsune'
  | 'griffin'
  | 'peacock'
  | 'kodiak'
  | 'drake'
  | 'beetle'
  | 'toad'
  | 'raven';

export type SpecialUnitId =
  | 'creep_imp'
  | 'creep_boar'
  | 'creep_boss'
  | 'archer_tower'
  | 'summon_beetle'
  | 'summon_tadpole'
  | 'summon_crow';

export type CommanderId = 'brave' | 'lovely' | 'genius' | 'hardy';

export type UnitTeam = 'player' | 'bot';
export type StarLevel = 1 | 2 | 3;
export type TargetPriorityMode = 'nearest' | 'lowest_hp';

export type GamePhase =
  | 'PREP'
  | 'GO_GO_CARD'
  | 'CREEP_REWARD'
  | 'BATTLE'
  | 'ROUND_RESULT'
  | 'GAME_OVER';

export type MiniChessScreenMode =
  | 'mode_select'
  | 'commander_select'
  | 'entering'
  | 'waiting_room'
  | 'arena';

export type CreepRoundKind = 'normal' | 'mid_gold_hp' | 'mid_monster' | 'boss';

export interface FactionDef {
  id: FactionId;
  name: string;
  colorHex: string;
  bgTint: string;
  maxThreshold: 2 | 3;
  thresholds: readonly number[];
  desc2: string;
  desc2En: string;
  desc3?: string;
  desc3En?: string;
}

export interface RoleDef {
  id: RoleId;
  name: string;
  colorHex: string;
  thresholds: readonly number[];
  maxThreshold: number;
  descLow: string;
  descLowEn: string;
  descHigh: string;
  descHighEn: string;
}

export interface HeroCombatKit {
  basicName: string;
  basicNameEn: string;
  basicDesc: string;
  basicDescEn: string;
  name: string;
  nameEn: string;
  skillDesc: string;
  skillDescEn: string;
  isAoe?: boolean;
  skillMultiplier: number;
  manaMax: number;
  effectKind: 'damage' | 'heal_self' | 'shield_self' | 'aoe' | 'summon' | 'crit_strike';
  summonKind?: 'summon_beetle' | 'summon_tadpole' | 'summon_crow';
}

export interface HeroDef {
  id: HeroId;
  name: string;
  faction: FactionId;
  extraFaction?: FactionId;
  role: RoleId;
  extraRole?: RoleId;
  cost: 1 | 2 | 3;
  baseHp: number;
  baseAtk: number;
  range: number;
  attackCooldownTicks: number;
  accentHex: string;
  combatKit: HeroCombatKit;
}

export interface CommanderDef {
  id: CommanderId;
  name: string;
  roleTag: string;
  roleTagEn: string;
  skillName: string;
  skillNameEn: string;
  shortDesc: string;
  shortDescEn: string;
  detailDesc: string;
  detailDescEn: string;
  accentHex: string;
  bgTintClass: string;
  borderTintClass: string;
  textAccentClass: string;
}

export interface OwnedUnit {
  uid: string;
  heroId: HeroId;
  baseCost?: number;
  star: StarLevel;
  location: 'board' | 'bench';
  row: number;
  col: number;
  benchIndex: number;
}

export interface ShopSlot {
  slotId: string;
  heroId: HeroId;
  sold: boolean;
}

export interface SummonedTower {
  id: string;
  faction?: FactionId;
  role: RoleId;
  row: number;
  col: number;
}

export interface BattleUnit {
  uid: string;
  heroId: HeroId;
  team: UnitTeam;
  star: StarLevel;
  row: number;
  col: number;
  maxHp: number;
  currentHp: number;
  shield: number;
  atk: number;
  range: number;
  attackCooldownTicks: number;
  cooldownLeft: number;
  mana: number;
  manaMax: number;
  dodgeChance: number;
  dmgReduction: number;
  critChance: number;
  lifesteal: number;
  bonusManaPerHit?: number;
  healPowerPct?: number;
  aoeSplashRatio?: number;
  skillDmgPct?: number;
  isHitFlash?: boolean;
  specialKind?: SpecialUnitId;
  customName?: string;
  customFactions?: FactionId[];
  customRoles?: RoleId[];
  isBoss?: boolean;
  isSummonedMinion?: boolean;
  parentUid?: string;
  targetPriority?: TargetPriorityMode;
  rimbaTier?: number;
  summonerTier?: number;
  basicAttackCounter?: number;
  hasSummoned?: boolean;
}

export interface FloatingCombatPopup {
  id: string;
  row: number;
  col: number;
  text: string;
  tone: 'damage' | 'crit' | 'heal' | 'shield' | 'arcane' | 'dodge';
}

export interface CombatVisualEffect {
  id: string;
  kind: 'basic' | 'skill' | 'aoe_splash';
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
  accentHex: string;
}

export interface ActiveSynergy {
  id: string;
  kind: 'faction' | 'role';
  name: string;
  count: number;
  maxCount: number;
  thresholds: readonly number[];
  nextThreshold: number | null;
  tier: number;
  activeText: string;
}

export interface GoGoCardDef {
  id: 'random_faction' | 'extra_slot' | 'archer_tower_role';
  title: string;
  titleEn: string;
  desc: string;
  descEn: string;
  accentHex: string;
  bonusFaction?: FactionId;
  towerRole?: RoleId;
}

export interface CreepBuffDef {
  id: 'creep_atk' | 'creep_def' | 'creep_speed';
  title: string;
  titleEn: string;
  desc: string;
  descEn: string;
  accentHex: string;
}

export interface MidMonsterRewardDef {
  id: 'mid_hp_boost' | 'mid_gold_burst' | 'mid_sustain_aura';
  title: string;
  titleEn: string;
  desc: string;
  descEn: string;
  accentHex: string;
}

export interface SpecialOfferDef {
  id: 'offer_aether_crown' | 'offer_warlord' | 'offer_titan_aegis';
  title: string;
  titleEn: string;
  desc: string;
  descEn: string;
  accentHex: string;
}

export interface TeamCreepBuffs {
  atkPct: number;
  hpPct: number;
  defPct: number;
  atkSpeedPct: number;
  commanderRegenPerRound: number;
  commanderGoldPerRound: number;
}

export interface ParticipantState {
  id: string;
  name: string;
  isPlayer: boolean;
  isHuman: boolean;
  photoURL?: string | null;
  hp: number;
  maxHp: number;
  eliminated: boolean;
  eliminatedRound: number | null;
  koOrder?: number;
  avatarHero: HeroId;
  accentHex: string;
  wins: number;
  losses: number;
  botTower?: SummonedTower;
}

export interface LiveMatchupInfo {
  id: string;
  round: number;
  kind: 'pvp_player' | 'pvp_bot' | 'pve_player';
  aId: string;
  aName: string;
  bId: string;
  bName: string;
  bIsMirror?: boolean;
  bIsCreep?: boolean;
  aStartUnits: number;
  bStartUnits: number;
  aAliveUnits: number;
  bAliveUnits: number;
  aHp: number;
  bHp: number;
  aMaxHp: number;
  bMaxHp: number;
  aHpDelta: number;
  bHpDelta: number;
  damageDealt: number;
  status: 'prep' | 'fighting' | 'finished';
  winnerId: string | null;
  tick: number;
}

export interface RoundBannerSummary {
  won: boolean;
  opponentName: string;
  hpDelta: number;
  goldEarned: number;
  baseGoldEarned?: number;
  interestEarned?: number;
  commanderGoldEarned?: number;
  otherUpdates: string[];
}

export type ArenaThemeId = 'emerald_meadow' | 'forest_grove' | 'deep_ocean';

export interface ArenaRoundTheme {
  id: string;
  themeId: ArenaThemeId;
  name: string;
  nameEn: string;
  patternType: 'dots' | 'grid' | 'diamond' | 'waves';
  patternStrokeHex: string;
  stageTintClass: string;
  boardFrameClass: string;
  topGlowClass: string;
  bottomGlowClass: string;
  badgeClass: string;
  enemyTileClass: string;
  playerTileClass: string;
  fogColor: string;
  fogDensity: number;
  hemiSkyColor: string;
  hemiGroundColor: string;
  keyLightColor: string;
  keyLightIntensity: number;
  rimLightColor: string;
  fillLightColor: string;
  tileEnemyHex: string;
  tilePlayerHex: string;
  tileBevelHex: string;
  rimHex: string;
  bezelHex: string;
  plinthHex: string;
  skirtHex: string;
  terraceRingHex: string;
  dividerHex: string;
}
