export type GameScreenState = 'title' | 'play' | 'pause' | 'level_clear' | 'over' | 'win';

export type BiomeKind =
  | 'home'
  | 'city'
  | 'mirrors'
  | 'shadow_web'
  | 'forest'
  | 'lava'
  | 'desert'
  | 'storm'
  | 'cyber_core'
  | 'neon_subway'
  | 'aurora'
  | 'glacier_cavern'
  | 'clockwork'
  | 'steam_foundry'
  | 'ruins'
  | 'bamboo'
  | 'obsidian'
  | 'cathedral'
  | 'crystal_palace'
  | 'golden_library'
  | 'magma_forge'
  | 'ash_canyon'
  | 'sky_citadel'
  | 'magnetic_spire'
  | 'swamp'
  | 'mushroom'
  | 'coral_abyss'
  | 'sanctuary'
  | 'void';

export type EnemyKind =
  | 'phone'
  | 'scroll'
  | 'mirror'
  | 'judge'
  | 'rage'
  | 'totem'
  | 'storm'
  | 'pressure'
  | 'glacier'
  | 'clock_bot'
  | 'phantom'
  | 'siren'
  | 'leech'
  | 'colossus';

export type MiniBossKind = 'abyss_warden' | 'prism_seraph' | 'magma_titan';

export type WeatherKind =
  | 'clear'
  | 'rain'
  | 'storm_lightning'
  | 'snow'
  | 'blizzard'
  | 'embers'
  | 'ash'
  | 'sandstorm'
  | 'spores'
  | 'petals'
  | 'void_rift'
  | 'aurora_mist'
  | 'cyber_data'
  | 'steam';

export interface BiomeConfig {
  name: string;
  sky: [string, string];
  ground: string;
  top: string;
  kind: BiomeKind;
  weather: WeatherKind;
  weatherLabel: string;
}

export interface LevelConfig {
  id: number;
  name: string;
  shortName: string;
  subtitle: string;
  enemyType: EnemyKind;
  hazardTitle: string;
  bg: [string, string];
  ground: string;
  length: number;
  isBoss?: boolean;
  biomes: BiomeConfig[];
  defeatMessage: string;
  clearMessage: string;
}

export interface Platform {
  x: number;
  y: number;
  w: number;
  h: number;
  baseX: number;
  baseY: number;
  moveX?: number;
  moveY?: number;
  moveSpeed?: number;
  movePhase?: number;
  dx?: number;
  dy?: number;
  crumble?: boolean;
  crumbleState?: 'solid' | 'shaking' | 'gone';
  crumbleTimer?: number;
}

export interface Hazard {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Player {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  grounded: boolean;
  coyote: number;
  jumpBuffer: number;
  airJumps: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  inv: number;
  atkCd: number;
  atkAnim: number;
  atkComboStep: number;
  atkComboTimer: number;
  bowCd: number;
  bowAnim: number;
  arrows: number;
  maxArrows: number;
  arrowRecharge: number;
  humorCd: number;
  humorMaxCd: number;
  humorWaveTimer: number;
  dashCd: number;
  dashTimer: number;
  dashParried: boolean;
  slamCd: number;
  slamMaxCd: number;
  slamTimer: number;
  slamAirborne: boolean;
  landTimer: number;
  safeFrames: number;
  shield: boolean;
  squashX: number;
  squashY: number;
  power: number;
  phase2: boolean;
  phase2Timer: number;
  phase2MaxTimer: number;
  transformTimer: number;
  extraLives: number;
  maxExtraLives: number;
  reviveState: 'none' | 'shattering' | 'reassembling';
  reviveTimer: number;
  safeX: number;
  safeY: number;
  capeHistory: Array<{ x: number; y: number }>;
  dashTrail: Array<{ x: number; y: number; facing: 1 | -1; alpha: number }>;
}

export interface Enemy {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  w: number;
  h: number;
  minX: number;
  maxX: number;
  vx: number;
  hp: number;
  maxHp: number;
  state: 0 | 1 | 2;
  timer: number;
  cd: number;
  stun: number;
  enraged: boolean;
  dir: number;
  hitFlash: number;
  baseY: number;
  facing: 1 | -1;
  strikeX?: number;
}

export interface Boss {
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  timer: number;
  stun: number;
  dir: 1 | -1;
  ateAlly: boolean;
  eatenOnce: boolean;
  allyFreed: boolean;
  hitFlash: number;
  tendrilTimer: number;
  tendrilX: number;
  tendrilX2: number;
  tendrilState: 0 | 1 | 2;
  tendrilCountdown: number;
  phase: 1 | 2 | 3 | 4;
  phaseTransformTimer: number;
  summonedPhase2: boolean;
  summonedPhase3: boolean;
  summonedPhase4: boolean;
  riftTimer: number;
  riftCd: number;
  introTimer: number;
  beamState: 0 | 1 | 2;
  beamTimer: number;
  beamY: number;
  beamY2: number;
  lightningCd: number;
}

export interface MiniBoss {
  id: number;
  kind: MiniBossKind;
  name: string;
  subtitle: string;
  x: number;
  y: number;
  w: number;
  h: number;
  minX: number;
  maxX: number;
  vx: number;
  hp: number;
  maxHp: number;
  phase: 1 | 2 | 3 | 4;
  phaseTransformTimer: number;
  timer: number;
  cd: number;
  stun: number;
  dir: 1 | -1;
  facing: 1 | -1;
  hitFlash: number;
  baseY: number;
  activated: boolean;
  attackState: 0 | 1 | 2;
  attackTimer: number;
  lightningCd: number;
  riftCd: number;
  riftTimer: number;
  summonedPhase4: boolean;
}

export interface Ally {
  x: number;
  y: number;
  zapTimer: number;
  zapCd: number;
  healCd: number;
  healTimer: number;
  novaCd: number;
  novaTimer: number;
  gone: boolean;
  empowered: boolean;
  target: { x: number; y: number } | null;
  chainTarget: { x: number; y: number } | null;
}

export interface Projectile {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  text?: string;
  kind:
    | 'whisper'
    | 'notif'
    | 'shockwave'
    | 'beam'
    | 'lightning'
    | 'sword_beam'
    | 'arrow'
    | 'ice_shard'
    | 'gear'
    | 'hero_wave'
    | 'void_beam'
    | 'ember_orb';
  life: number;
  fromPlayer?: boolean;
  pierce?: number;
  damage?: number;
}

export interface Collectible {
  x: number;
  y: number;
  collected: boolean;
  kind: 'calm' | 'shield_boost' | 'essence';
  bobOffset: number;
}

export interface Checkpoint {
  x: number;
  y: number;
  activated: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  ambient?: boolean;
}

export interface PopupText {
  x: number;
  y: number;
  text: string;
  life: number;
  color: string;
  size?: number;
}

export interface LevelStats {
  time: number;
  damageTaken: number;
  enemiesDefeated: number;
  maxCombo: number;
  rank: 'S' | 'A' | 'B';
}

export type UpgradeKey =
  | 'sword'
  | 'solar_blade'
  | 'frost_edge'
  | 'quiver'
  | 'multibow'
  | 'phoenix_bow'
  | 'vitality'
  | 'discipline'
  | 'humor'
  | 'meteor_slam'
  | 'swift_step'
  | 'sky_wings'
  | 'iron_resolve'
  | 'ally'
  | 'ally_heal'
  | 'ally_nova'
  | 'ally_chrono'
  | 'ally_orb'
  | 'ally_blessing'
  | 'essence_magnet'
  | 'vampiric_light'
  | 'combo_frenzy'
  | 'thorns_aura'
  | 'treasure_luck';

export type UpgradeLevels = Record<UpgradeKey, number>;

export type StorySpeaker = 'G2fango' | 'Ada' | 'El Vacío' | 'Narrador';
export type StoryCameraTarget = 'hero' | 'ally' | 'vanguard' | 'boss' | 'wide';
export type StoryHeroPose = 'idle' | 'ready' | 'salute' | 'kneel' | 'phase2';
export type StoryMood = 'calm' | 'tense' | 'hope' | 'omen' | 'climax' | 'dawn';

export interface StoryBeat {
  speaker: StorySpeaker;
  mood: StoryMood;
  text: string;
  cameraTarget: StoryCameraTarget;
  heroPose: StoryHeroPose;
  bossReveal?: boolean;
}

export interface LevelStoryChapter {
  chapterTitle: string;
  originClue: string;
  beats: StoryBeat[];
}

export interface RunSnapshot {
  levelIndex: number;
  checkpointReached: boolean;
  checkpointX: number;
  checkpointY: number;
  hp: number;
  arrows: number;
  power: number;
  extraLives?: number;
  totalTime: number;
  savedAt: number;
}

export interface SaveData {
  unlockedLevel: number;
  bestTimes: Record<number, number>;
  bestRanks: Record<number, 'S' | 'A' | 'B'>;
  totalBestRun: number | null;
  muted: boolean;
  essence: number;
  upgrades: UpgradeLevels;
  seenStoryLevels: number[];
  activeRun: RunSnapshot | null;
  lastSavedAt: number | null;
}

export interface SaveSlotEntry {
  slotId: 1 | 2 | 3;
  name: string;
  data: SaveData;
}

export interface SaveStoreV2 {
  activeSlotId: 1 | 2 | 3;
  muted: boolean;
  slots: Record<1 | 2 | 3, SaveData>;
}

export interface HudSnapshot {
  screen: GameScreenState;
  levelIndex: number;
  levelName: string;
  hp: number;
  maxHp: number;
  shield: boolean;
  shieldProgress: number;
  humorReady: number;
  slamReady: number;
  dashReady: boolean;
  dashCdRatio: number;
  heroPower: number;
  heroPhase2: boolean;
  heroPhase2Ratio: number;
  heroTransformActive: boolean;
  extraLives: number;
  maxExtraLives: number;
  heroReviveActive: boolean;
  hurtFlash: boolean;
  combo: number;
  maxCombo: number;
  time: number;
  levelTime: number;
  checkpointActive: boolean;
  enemiesDefeated: number;
  damageTaken: number;
  lastStats: LevelStats | null;
  bossHp: number | null;
  bossMaxHp: number | null;
  bossPhase: 1 | 2 | 3 | 4;
  miniBossHp: number | null;
  miniBossMaxHp: number | null;
  miniBossPhase: 1 | 2 | 3 | 4;
  miniBossName: string;
  levelProgress: number;
  allyGone: boolean;
  allyHealUnlocked: boolean;
  allyNovaUnlocked: boolean;
  allyEmpowered: boolean;
  arrows: number;
  maxArrows: number;
  essence: number;
  runEssenceEarned: number;
  biomeName: string;
  biomeWeatherLabel: string;
  bannerTitle: string;
  bannerSubtitle: string;
  bannerVisible: boolean;
  bossIntroActive: boolean;
  storyActive: boolean;
  storyIsVictoryEpilogue: boolean;
  storyChapterTitle: string;
  storyOriginClue: string;
  storySpeaker: StorySpeaker;
  storyText: string;
  storyStep: number;
  storyTotalSteps: number;
  storyMood: StoryMood;
  voiceEnabled: boolean;
  voiceLoading: boolean;
  voiceError: string | null;
  solarBladeLv: number;
  multibowLv: number;
  meteorSlamLv: number;
  swiftStepLv: number;
}
