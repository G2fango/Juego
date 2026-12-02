import { SoundEngine } from './audio';
import {
  GAME_HEIGHT,
  GAME_WIDTH,
  LEVELS,
  generateLevel,
  getBiomeAt,
  makeEnemy,
  pickRandomMiniBossAssignments,
} from './levels';
import { LEVEL_STORIES, VICTORY_EPILOGUE_BEATS } from './story';
import { ThreeSceneRenderer } from './three/sceneRenderer';
import {
  Ally,
  Boss,
  Checkpoint,
  Collectible,
  Enemy,
  GameScreenState,
  Hazard,
  HudSnapshot,
  LevelStats,
  MiniBoss,
  MiniBossKind,
  Particle,
  Platform,
  Player,
  PopupText,
  Projectile,
  RunSnapshot,
  StoryBeat,
  StoryCameraTarget,
  StoryHeroPose,
  StoryMood,
  StorySpeaker,
  UpgradeLevels,
} from './types';
import { DEFAULT_UPGRADES, computeUpgradeStats } from './upgrades';

const AMBIENT_COLORS: Record<string, string> = {
  lava: '#ff8a2a',
  magma_forge: '#f97316',
  ash_canyon: '#fb7185',
  forest: '#e05a47',
  bamboo: '#34d399',
  swamp: '#a3e635',
  mushroom: '#e879f9',
  home: '#fde68a',
  golden_library: '#fde047',
  city: '#38e1ff',
  neon_subway: '#38bdf8',
  mirrors: '#e879f9',
  shadow_web: '#a855f7',
  cathedral: '#a78bfa',
  crystal_palace: '#67e8f9',
  desert: '#cbd5e1',
  storm: '#facc15',
  magnetic_spire: '#38bdf8',
  aurora: '#67e8f9',
  glacier_cavern: '#bae6fd',
  cyber_core: '#2dd4bf',
  coral_abyss: '#5eead4',
  ruins: '#4ade80',
  clockwork: '#fbbf24',
  steam_foundry: '#fb923c',
  sky_citadel: '#60a5fa',
  obsidian: '#e879f9',
  sanctuary: '#fde047',
  void: '#8a6aff',
};

function overlaps(
  a: { x: number; y: number; w: number; h: number },
  b: { x: number; y: number; w: number; h: number }
): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export class G2fangoEngine {
  private container: HTMLElement;
  private threeRenderer: ThreeSceneRenderer;
  private sound: SoundEngine;
  private onStateChange: (snapshot: HudSnapshot) => void;
  private onLevelComplete: (levelIndex: number, stats: LevelStats, isFinalWin: boolean) => void;
  private onEssenceChange: (totalEssence: number) => void;
  private onCheckpointSave?: (run: RunSnapshot) => void;

  private storyActive = false;
  private storyIsVictoryEpilogue = false;
  private storyQueue: StoryBeat[] = [];
  private storyStep = 0;
  private storyChapterTitle = '';
  private storyOriginClue = '';
  private storyAdvanceCd = 0;
  private storyPlayedLevels = new Set<number>();
  private pendingVictoryStats: { levelIndex: number; stats: LevelStats } | null = null;

  private upgrades: UpgradeLevels = { ...DEFAULT_UPGRADES };
  private essence = 0;
  private runEssenceEarned = 0;

  private screen: GameScreenState = 'title';
  private levelIndex = 0;
  private actualLength = 3400;
  private flagX = 3200;

  private platforms: Platform[] = [];
  private hazards: Hazard[] = [];
  private enemies: Enemy[] = [];
  private collectibles: Collectible[] = [];
  private checkpoint: Checkpoint | null = null;
  private checkpointReached = false;
  private checkpointPos = { x: 60, y: 300 };

  private player!: Player;
  private standingPlatform: Platform | null = null;
  private ally!: Ally;
  private boss: Boss | null = null;
  private miniBossAssignments: Record<number, MiniBossKind> = pickRandomMiniBossAssignments(0);
  private miniBoss: MiniBoss | null = null;
  private projectiles: Projectile[] = [];
  private particles: Particle[] = [];
  private popups: PopupText[] = [];

  private cam = 0;
  private frame = 0;
  private hitStop = 0;
  private shake = 0;
  private totalTime = 0;
  private levelTime = 0;
  private bannerFrames = 0;
  private bannerText = '';
  private currentBiomeName = '';
  private currentBiomeWeatherLabel = '';

  private combo = 0;
  private comboTimer = 0;
  private maxCombo = 0;
  private damageTaken = 0;
  private enemiesDefeated = 0;
  private vampiricKillCounter = 0;
  private allyOrbCd = 200;
  private allyBlessingCd = 180;
  private lastStats: LevelStats | null = null;

  private keys: Record<string, boolean> = {};
  private jumpHeldPrev = false;
  private touchActive: Record<string, boolean> = {};
  private joystickX = 0;
  private showTouchControls = false;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private accumulator = 0;
  private hudSyncCounter = 0;
  private hudDirty = false;
  private renderDirty = true;
  private lastCachedBanner = '';
  private cachedBannerTitle = '';
  private cachedBannerSubtitle = '';
  private dashShockedEnemies = new Set<Enemy>();
  private dashShockedBoss = false;
  private dashShockedMiniBoss = false;
  private projHitEnemies = new WeakMap<Projectile, Set<Enemy>>();
  private projHitMiniBoss = new WeakSet<Projectile>();

  constructor(
    container: HTMLElement,
    sound: SoundEngine,
    initialEssence: number,
    initialUpgrades: UpgradeLevels,
    onStateChange: (snapshot: HudSnapshot) => void,
    onLevelComplete: (levelIndex: number, stats: LevelStats, isFinalWin: boolean) => void,
    onEssenceChange: (totalEssence: number) => void,
    onCheckpointSave?: (run: RunSnapshot) => void
  ) {
    this.container = container;
    this.threeRenderer = new ThreeSceneRenderer(container);
    this.sound = sound;
    this.essence = initialEssence;
    this.upgrades = { ...initialUpgrades };
    this.onStateChange = onStateChange;
    this.onLevelComplete = onLevelComplete;
    this.onEssenceChange = onEssenceChange;
    this.onCheckpointSave = onCheckpointSave;

    if (typeof window !== 'undefined') {
      this.showTouchControls =
        'ontouchstart' in window || navigator.maxTouchPoints > 0;
    }

    this.sound.setOnVoiceStateChange(() => {
      this.hudDirty = true;
      this.emitHud();
    });

    this.buildLevel(0, false);
    this.bindEvents();
    this.startLoop();
  }

  public syncEconomy(essence: number, upgrades: UpgradeLevels): void {
    this.essence = essence;
    this.upgrades = { ...upgrades };
    if (this.player) {
      const stats = computeUpgradeStats(this.upgrades);
      const hpDiff = Math.max(0, stats.maxHp - this.player.maxHp);
      this.player.maxHp = stats.maxHp;
      this.player.hp = Math.min(stats.maxHp, this.player.hp + hpDiff);
      const arrowDiff = Math.max(0, stats.maxArrows - this.player.maxArrows);
      this.player.maxArrows = stats.maxArrows;
      this.player.arrows = Math.min(stats.maxArrows, this.player.arrows + arrowDiff);
      this.player.humorMaxCd = stats.humorMaxCd;
      this.player.slamMaxCd = stats.slamMaxCd;
      const nextMaxExtra = (this.upgrades.vitality ?? 0) >= 2 ? 2 : 1;
      const extraDiff = Math.max(0, nextMaxExtra - this.player.maxExtraLives);
      this.player.maxExtraLives = nextMaxExtra;
      this.player.extraLives = Math.min(nextMaxExtra, this.player.extraLives + extraDiff);
    }
    this.emitHud();
  }

  public toggleVoiceEnabled(): void {
    const next = !this.sound.isVoiceEnabled();
    this.sound.setVoiceEnabled(next);
    if (next && this.storyActive) {
      const beat = this.storyQueue[this.storyStep];
      if (beat) {
        this.sound.speakDialog(beat.speaker, beat.text, beat.mood);
        const upcoming = this.storyQueue[this.storyStep + 1];
        if (upcoming) {
          this.sound.preloadDialog(upcoming.speaker, upcoming.text, upcoming.mood);
        }
      }
    }
    this.emitHud();
  }

  public replayStoryVoice(): void {
    if (!this.storyActive) return;
    this.sound.unlock();
    const beat = this.storyQueue[this.storyStep];
    if (beat) {
      this.sound.speakDialog(beat.speaker, beat.text, beat.mood);
    }
  }

  private grantEssence(amount: number, showPopupX?: number, showPopupY?: number): void {
    if (amount <= 0) return;
    const stats = computeUpgradeStats(this.upgrades);
    const boosted = Math.max(1, Math.round(amount * stats.essenceMultiplier));
    this.essence += boosted;
    this.runEssenceEarned += boosted;
    this.hudDirty = true;
    this.onEssenceChange(this.essence);
    if (showPopupX !== undefined && showPopupY !== undefined) {
      this.addPopup(showPopupX, showPopupY, `+${boosted} ✨`, '#fde047', 13);
    }
  }

  public setShowTouchControls(show: boolean): void {
    this.showTouchControls = show;
  }

  public setTouchHold(key: 'left' | 'right' | 'jump', active: boolean): void {
    this.sound.unlock();
    if (active && this.screen !== 'play') return;
    this.touchActive[key] = active;
  }

  public setJoystickAxis(axisX: number): void {
    this.sound.unlock();
    if (this.screen !== 'play') {
      this.joystickX = 0;
      return;
    }
    this.joystickX = Math.max(-1, Math.min(1, axisX));
  }

  public clearTouchInputs(): void {
    this.touchActive.left = false;
    this.touchActive.right = false;
    this.touchActive.jump = false;
    this.joystickX = 0;
  }

  private clearAllInputs(): void {
    this.keys = {};
    this.clearTouchInputs();
    this.jumpHeldPrev = false;
  }

  public triggerTouchAction(action: 'atk' | 'bow' | 'hum' | 'dash' | 'slam' | 'phase2'): void {
    this.sound.unlock();
    if (this.screen !== 'play' || this.storyActive) return;
    if (action === 'atk') this.performAttack();
    else if (action === 'bow') this.performBowAttack();
    else if (action === 'hum') this.performHumor();
    else if (action === 'dash') this.performDash();
    else if (action === 'slam') this.performMeteorSlam();
    else if (action === 'phase2') this.activateHeroPhase2();
  }

  public getScreen(): GameScreenState {
    return this.screen;
  }

  private startStoryCutscene(
    chapterTitle: string,
    originClue: string,
    beats: StoryBeat[],
    isVictoryEpilogue = false
  ): void {
    if (!beats || beats.length === 0) return;
    this.clearAllInputs();
    this.storyActive = true;
    this.storyIsVictoryEpilogue = isVictoryEpilogue;
    this.storyQueue = beats;
    this.storyStep = 0;
    this.storyChapterTitle = chapterTitle;
    this.storyOriginClue = originClue;
    this.storyAdvanceCd = 12;
    this.sound.speakDialog(beats[0].speaker, beats[0].text, beats[0].mood);
    if (beats[1]) {
      this.sound.preloadDialog(beats[1].speaker, beats[1].text, beats[1].mood);
    }
    if (beats[2]) {
      this.sound.preloadDialog(beats[2].speaker, beats[2].text, beats[2].mood);
    }
    this.renderDirty = true;
    this.emitHud();
  }

  private triggerLevelStoryIfNeeded(levelIdx: number): void {
    if (this.storyPlayedLevels.has(levelIdx)) return;
    const chapter = LEVEL_STORIES[levelIdx];
    if (!chapter || chapter.beats.length === 0) return;
    this.storyPlayedLevels.add(levelIdx);
    this.startStoryCutscene(chapter.chapterTitle, chapter.originClue, chapter.beats, false);
  }

  public advanceStoryBeat(): void {
    if (!this.storyActive || this.storyAdvanceCd > 0) return;
    this.sound.unlock();
    this.storyStep++;
    if (this.storyStep >= this.storyQueue.length) {
      this.finishStoryCutscene();
      return;
    }
    this.storyAdvanceCd = 10;
    const beat = this.storyQueue[this.storyStep];
    if (beat) {
      this.sound.speakDialog(beat.speaker, beat.text, beat.mood);
      const nextBeat = this.storyQueue[this.storyStep + 1];
      if (nextBeat) {
        this.sound.preloadDialog(nextBeat.speaker, nextBeat.text, nextBeat.mood);
      }
    }
    this.renderDirty = true;
    this.emitHud();
  }

  public skipStory(): void {
    if (!this.storyActive) return;
    this.sound.unlock();
    this.finishStoryCutscene();
  }

  private finishStoryCutscene(): void {
    const wasEpilogue = this.storyIsVictoryEpilogue;
    this.storyActive = false;
    this.storyIsVictoryEpilogue = false;
    this.storyQueue = [];
    this.storyStep = 0;
    this.storyChapterTitle = '';
    this.storyOriginClue = '';
    this.sound.stopVoice();
    this.renderDirty = true;

    if (wasEpilogue) {
      this.clearAllInputs();
      this.screen = 'win';
      this.sound.stopMusic();
      this.sound.playVictory();
      if (this.pendingVictoryStats) {
        this.onLevelComplete(
          this.pendingVictoryStats.levelIndex,
          this.pendingVictoryStats.stats,
          true
        );
        this.pendingVictoryStats = null;
      }
    }
    this.emitHud();
  }

  public exportRunState(): RunSnapshot | null {
    if (!this.player || (this.screen !== 'play' && this.screen !== 'pause')) {
      return null;
    }
    return {
      levelIndex: this.levelIndex,
      checkpointReached: this.checkpointReached,
      checkpointX: this.checkpointPos.x,
      checkpointY: this.checkpointPos.y,
      hp: Math.max(1, Math.min(this.player.maxHp, this.player.hp)),
      arrows: Math.max(0, Math.min(this.player.maxArrows, this.player.arrows)),
      power: Math.max(0, Math.min(100, Math.round(this.player.power))),
      extraLives: this.player.extraLives,
      totalTime: this.totalTime,
      savedAt: Date.now(),
    };
  }

  public resumeSavedRun(run: RunSnapshot): void {
    this.sound.unlock();
    this.storyActive = false;
    this.storyIsVictoryEpilogue = false;
    this.pendingVictoryStats = null;
    this.storyPlayedLevels.clear();
    this.storyPlayedLevels.add(run.levelIndex);
    this.totalTime = Math.max(0, run.totalTime ?? 0);
    this.runEssenceEarned = 0;
    this.vampiricKillCounter = 0;
    this.lastStats = null;
    this.miniBossAssignments = pickRandomMiniBossAssignments(run.levelIndex);
    this.checkpointReached = Boolean(run.checkpointReached);
    this.checkpointPos = {
      x: run.checkpointX || 60,
      y: run.checkpointY || 300,
    };
    this.buildLevel(run.levelIndex, Boolean(run.checkpointReached));
    this.player.hp = Math.max(1, Math.min(this.player.maxHp, run.hp || this.player.maxHp));
    this.player.arrows = Math.max(0, Math.min(this.player.maxArrows, run.arrows ?? this.player.maxArrows));
    this.player.power = Math.max(0, Math.min(100, run.power ?? 0));
    if (typeof run.extraLives === 'number') {
      this.player.extraLives = Math.max(0, Math.min(this.player.maxExtraLives, run.extraLives));
    }
    this.screen = 'play';
    this.renderDirty = true;
    this.sound.startMusic(this.levelIndex);
    this.bannerText = 'PROGRESO CARGADO|¡De vuelta al combate!';
    this.bannerFrames = 130;
    this.emitHud();
  }

  public startNewGame(startLevel = 0): void {
    this.sound.unlock();
    this.storyPlayedLevels.clear();
    this.pendingVictoryStats = null;
    this.storyActive = false;
    this.storyIsVictoryEpilogue = false;
    this.totalTime = 0;
    this.runEssenceEarned = 0;
    this.vampiricKillCounter = 0;
    this.lastStats = null;
    this.checkpointReached = false;
    this.miniBossAssignments = pickRandomMiniBossAssignments(startLevel);
    this.buildLevel(startLevel, false);
    this.screen = 'play';
    this.renderDirty = true;
    this.sound.startMusic(startLevel);
    this.triggerLevelStoryIfNeeded(startLevel);
    this.emitHud();
  }

  public retryLevel(fromCheckpoint: boolean): void {
    this.sound.unlock();
    this.storyActive = false;
    this.storyIsVictoryEpilogue = false;
    this.pendingVictoryStats = null;
    this.buildLevel(this.levelIndex, fromCheckpoint && this.checkpointReached);
    this.screen = 'play';
    this.renderDirty = true;
    this.sound.startMusic(this.levelIndex);
    this.emitHud();
  }

  public advanceNextLevel(): void {
    const next = this.levelIndex + 1;
    if (next >= LEVELS.length) {
      this.clearAllInputs();
      this.screen = 'win';
      this.renderDirty = true;
      this.sound.stopMusic();
      this.emitHud();
      return;
    }
    this.sound.unlock();
    this.storyActive = false;
    this.storyIsVictoryEpilogue = false;
    this.pendingVictoryStats = null;
    this.checkpointReached = false;
    this.buildLevel(next, false);
    this.screen = 'play';
    this.renderDirty = true;
    this.sound.startMusic(next);
    this.triggerLevelStoryIfNeeded(next);
    this.emitHud();
  }

  public togglePause(): void {
    if (this.screen === 'play') {
      if (this.storyActive) return;
      this.clearAllInputs();
      this.screen = 'pause';
      this.renderDirty = true;
      this.sound.stopMusic();
      this.emitHud();
    } else if (this.screen === 'pause') {
      this.clearTouchInputs();
      this.jumpHeldPrev = false;
      this.blurActiveUiElement();
      this.screen = 'play';
      this.renderDirty = true;
      this.sound.startMusic(this.levelIndex);
      this.emitHud();
    }
  }

  public returnToTitle(): void {
    this.clearAllInputs();
    this.storyActive = false;
    this.storyIsVictoryEpilogue = false;
    this.pendingVictoryStats = null;
    this.screen = 'title';
    this.renderDirty = true;
    this.sound.stopVoice();
    this.sound.stopMusic();
    this.buildLevel(0, false);
    this.emitHud();
  }

  private blurActiveUiElement(): void {
    if (typeof document === 'undefined') return;
    const active = document.activeElement as HTMLElement | null;
    if (active && active !== document.body && typeof active.blur === 'function') {
      active.blur();
    }
  }

  private buildLevel(idx: number, useCheckpoint: boolean): void {
    this.clearTouchInputs();
    this.jumpHeldPrev = false;
    this.blurActiveUiElement();
    this.levelIndex = Math.max(0, Math.min(LEVELS.length - 1, idx));
    const level = LEVELS[this.levelIndex];
    const assignedMiniBoss = this.miniBossAssignments[this.levelIndex] ?? null;
    const generated = generateLevel(this.levelIndex, assignedMiniBoss);

    this.platforms = generated.platforms;
    this.hazards = generated.hazards;
    this.enemies = generated.enemies;
    this.miniBoss = generated.miniBoss;
    this.collectibles = generated.collectibles;
    this.checkpoint = generated.checkpoint;
    this.flagX = generated.flagX;
    this.actualLength = generated.actualLength;
    this.standingPlatform = null;

    if (useCheckpoint && this.checkpoint) {
      this.checkpoint.activated = true;
      this.enemies = this.enemies.filter((e) => e.x > this.checkpoint!.x + 140);
      this.collectibles = this.collectibles.filter((c) => c.x > this.checkpoint!.x + 60);
      if (this.miniBoss && this.miniBoss.x < this.checkpoint.x + 80) {
        this.miniBoss = null;
      }
    } else {
      this.checkpointReached = false;
    }

    const spawnX = useCheckpoint && this.checkpoint ? this.checkpointPos.x : 60;
    const spawnY = useCheckpoint && this.checkpoint ? this.checkpointPos.y : 310;
    const stats = computeUpgradeStats(this.upgrades);
    const maxExtraLives = (this.upgrades.vitality ?? 0) >= 2 ? 2 : 1;

    this.player = {
      x: spawnX,
      y: spawnY,
      w: 26,
      h: 44,
      vx: 0,
      vy: 0,
      grounded: false,
      coyote: 0,
      jumpBuffer: 0,
      airJumps: stats.maxAirJumps,
      facing: 1,
      hp: stats.maxHp,
      maxHp: stats.maxHp,
      inv: 45,
      atkCd: 0,
      atkAnim: 0,
      atkComboStep: 0,
      atkComboTimer: 0,
      bowCd: 0,
      bowAnim: 0,
      arrows: stats.maxArrows,
      maxArrows: stats.maxArrows,
      arrowRecharge: 0,
      humorCd: 0,
      humorMaxCd: stats.humorMaxCd,
      humorWaveTimer: 0,
      dashCd: 0,
      dashTimer: 0,
      dashParried: false,
      slamCd: 0,
      slamMaxCd: stats.slamMaxCd,
      slamTimer: 0,
      slamAirborne: false,
      landTimer: 0,
      safeFrames: 0,
      shield: false,
      squashX: 1,
      squashY: 1,
      power: 0,
      phase2: false,
      phase2Timer: 0,
      phase2MaxTimer: 780,
      transformTimer: 0,
      extraLives: maxExtraLives,
      maxExtraLives,
      reviveState: 'none',
      reviveTimer: 0,
      safeX: spawnX,
      safeY: spawnY,
      capeHistory: [
        { x: spawnX, y: spawnY + 14 },
        { x: spawnX - 8, y: spawnY + 20 },
        { x: spawnX - 16, y: spawnY + 26 },
        { x: spawnX - 24, y: spawnY + 32 },
      ],
      dashTrail: [],
    };
    this.dashShockedEnemies.clear();
    this.dashShockedBoss = false;
    this.dashShockedMiniBoss = false;
    this.allyOrbCd = stats.allyOrbCd > 0 ? Math.min(120, stats.allyOrbCd) : 200;
    this.allyBlessingCd = 160;

    this.ally = {
      x: spawnX - 36,
      y: spawnY - 12,
      zapTimer: 0,
      zapCd: stats.allyZapCd,
      healCd: stats.allyHealCd > 0 ? Math.min(360, stats.allyHealCd) : 600,
      healTimer: 0,
      novaCd: stats.allyNovaCd > 0 ? Math.min(240, stats.allyNovaCd) : 420,
      novaTimer: 0,
      gone: false,
      empowered: false,
      target: null,
      chainTarget: null,
    };

    this.boss = level.isBoss
      ? {
          x: 780,
          y: 230,
          w: 120,
          h: 160,
          hp: 600,
          maxHp: 600,
          phase: 1,
          phaseTransformTimer: 0,
          timer: 0,
          stun: 0,
          dir: -1,
          ateAlly: false,
          eatenOnce: false,
          allyFreed: false,
          hitFlash: 0,
          tendrilTimer: 105,
          tendrilX: 300,
          tendrilX2: 600,
          tendrilState: 0,
          tendrilCountdown: 0,
          summonedPhase2: false,
          summonedPhase3: false,
          summonedPhase4: false,
          riftTimer: 0,
          riftCd: 185,
          introTimer: 210,
          beamState: 0,
          beamTimer: 145,
          beamY: 344,
          beamY2: 272,
          lightningCd: 105,
        }
      : null;

    this.projectiles = [];
    this.particles = [];
    this.popups = [];
    this.levelTime = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.maxCombo = 0;
    this.damageTaken = 0;
    this.enemiesDefeated = 0;
    this.hitStop = 0;
    this.shake = 0;

    this.cam = Math.max(0, Math.min(this.actualLength - GAME_WIDTH, spawnX - GAME_WIDTH / 2));
    this.bannerFrames = 170;
    this.bannerText = `${level.name}|${level.subtitle}`;
    const startBiome = getBiomeAt(level, spawnX, this.actualLength);
    this.currentBiomeName = startBiome.name;
    this.currentBiomeWeatherLabel = startBiome.weatherLabel;

    this.threeRenderer.rebuildLevel(
      level,
      this.actualLength,
      this.platforms,
      this.hazards,
      this.enemies,
      this.collectibles,
      this.checkpoint,
      this.flagX,
      Boolean(this.boss),
      this.miniBoss?.kind ?? null
    );
    this.renderDirty = true;
  }

  private spawnParticles(x: number, y: number, color: string, count = 8, speed = 3): void {
    const budget = Math.max(0, 85 - this.particles.length);
    const actualCount = Math.min(count, budget);
    for (let i = 0; i < actualCount; i++) {
      this.particles.push({
        x,
        y,
        vx: (Math.random() - 0.5) * speed * 2,
        vy: (Math.random() - 0.85) * speed,
        life: 20 + Math.random() * 20,
        maxLife: 40,
        color,
        size: 4,
      });
    }
  }

  private spawnBossCalmLife(): void {
    if (!this.boss) return;
    const activeCalmCount = this.collectibles.filter(
      (c) => !c.collected && c.kind === 'calm'
    ).length;
    if (activeCalmCount >= 4) return;

    const spots = [
      { x: 158, y: 264 },
      { x: 492, y: 204 },
      { x: 822, y: 264 },
      { x: 310, y: 358 },
      { x: 660, y: 358 },
    ];
    const spot = spots[Math.floor(Math.random() * spots.length)];
    const col: Collectible = {
      x: spot.x + (Math.random() - 0.5) * 32,
      y: spot.y,
      collected: false,
      kind: 'calm',
      bobOffset: Math.random() * 6,
    };
    this.collectibles.push(col);
    this.threeRenderer.addCollectible(col);
    this.spawnParticles(col.x + 9, col.y + 9, '#fb7185', 8, 2.5);
  }

  private addPopup(x: number, y: number, text: string, color = '#ffd23f', size = 15): void {
    this.popups.push({ x, y, text, life: 42, color, size });
  }

  private registerCombo(): void {
    this.combo++;
    this.comboTimer = 180;
    if (this.combo > this.maxCombo) {
      this.maxCombo = this.combo;
    }
  }

  private addHeroPower(amount: number): void {
    if (!this.player || this.player.phase2 || amount <= 0) return;
    const prev = this.player.power;
    this.player.power = Math.min(100, prev + amount);
    if (prev < 100 && this.player.power >= 100) {
      this.sound.playShieldReady();
      this.addPopup(this.player.x + 13, this.player.y - 28, '¡SEGUNDA FASE LISTA (Q)!', '#fef08a', 15);
    }
    this.hudDirty = true;
  }

  public activateHeroPhase2(): void {
    if (this.screen !== 'play' || this.storyActive || !this.player) return;
    const p = this.player;
    if (p.power < 100 || p.phase2) return;

    const upgStats = computeUpgradeStats(this.upgrades);
    p.power = 0;
    p.phase2 = true;
    p.phase2MaxTimer = 780;
    p.phase2Timer = 780;
    p.transformTimer = 28;
    p.inv = Math.max(p.inv, 68);
    p.squashX = 1.28;
    p.squashY = 1.28;
    p.arrows = p.maxArrows;
    p.arrowRecharge = 0;
    p.atkCd = 0;

    if (p.hp < p.maxHp) {
      p.hp = Math.min(p.maxHp, p.hp + 1);
    } else if (!p.shield) {
      p.shield = true;
      p.safeFrames = upgStats.shieldSafeFramesRequired;
    }

    this.shake = 11;
    this.hitStop = 5;
    this.sound.playHeroTransform();
    this.spawnParticles(p.x + p.w * 0.5, p.y + p.h * 0.5, '#fef08a', 32, 6.2);
    this.spawnParticles(p.x + p.w * 0.5, p.y + p.h * 0.5, '#38e1ff', 16, 5.0);
    if (!this.ally.gone) {
      this.ally.zapCd = Math.min(this.ally.zapCd, 8);
      this.spawnParticles(this.ally.x + 8, this.ally.y + 8, '#a7f3d0', 14, 4.2);
    }
    this.addPopup(p.x + 13, p.y - 32, '¡SEGUNDA FASE DESATADA!', '#fef08a', 17);
    this.bannerText = 'SEGUNDA FASE · ASCENSO ASTRAL|¡Poder, velocidad y rayos dobles desbloqueados!';
    this.bannerFrames = 130;

    const cx = p.x + p.w * 0.5;
    const cy = p.y + p.h * 0.5;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (Math.hypot(e.x + e.w * 0.5 - cx, e.y + e.h * 0.5 - cy) <= 230) {
        e.stun = Math.max(e.stun, 105);
        const pushDir = e.x + e.w * 0.5 >= cx ? 1 : -1;
        e.x = Math.max(e.minX, Math.min(e.maxX, e.x + pushDir * 24));
        this.damageEnemy(e, 3, false);
      }
    }
    for (const dir of [-1, 1] as const) {
      this.projectiles.push({
        x: dir > 0 ? p.x + p.w : p.x - 24,
        y: p.y + 8,
        w: 28,
        h: 26,
        vx: dir * 8.6,
        vy: 0,
        kind: 'hero_wave',
        life: 44,
        fromPlayer: true,
        damage: 6,
        pierce: 4,
      });
    }
    this.hudDirty = true;
    this.emitHud();
  }

  private triggerHeroRevive(fromAbyss = false): void {
    const p = this.player;
    p.extraLives = Math.max(0, p.extraLives - 1);
    p.hp = 1;
    if (fromAbyss) {
      p.x = p.safeX;
      p.y = p.safeY;
    }
    p.vx = 0;
    p.vy = 0;
    p.slamAirborne = false;
    p.dashTimer = 0;
    p.reviveState = 'shattering';
    p.reviveTimer = 115;
    p.inv = 140;
    this.shake = 14;
    this.hitStop = 5;
    this.sound.playHeroShatter();
    this.spawnParticles(p.x + p.w * 0.5, p.y + p.h * 0.5, '#fbbf24', 24, 5.2);
    this.spawnParticles(p.x + p.w * 0.5, p.y + p.h * 0.5, '#38e1ff', 14, 4.2);
    this.addPopup(p.x + 13, p.y - 26, '¡DESTROZADO! REENSAMBLANDO...', '#fbbf24', 15);
    this.bannerText = 'VIDA EXTRA ACTIVADA|Reuniendo tus fragmentos de luz...';
    this.bannerFrames = 115;
    this.hudDirty = true;
  }

  private damagePlayer(): void {
    const p = this.player;
    if (p.inv > 0 || p.dashTimer > 0 || p.reviveState !== 'none') return;
    const upgStats = computeUpgradeStats(this.upgrades);

    if (p.shield) {
      p.shield = false;
      p.inv = 65;
      p.safeFrames = 0;
      this.shake = 6;
      this.sound.playShieldBreak();
      this.spawnParticles(p.x + p.w / 2, p.y + p.h / 2, '#38e1ff', 14, 4);
      this.addPopup(p.x + 13, p.y - 12, 'ESCUDO ROTO', '#67e8f9', 13);
      if (upgStats.shieldThornsDamage > 0) {
        const cx = p.x + p.w * 0.5;
        const cy = p.y + p.h * 0.5;
        for (let i = this.enemies.length - 1; i >= 0; i--) {
          const e = this.enemies[i];
          if (Math.hypot(e.x + e.w * 0.5 - cx, e.y + e.h * 0.5 - cy) <= 185) {
            this.damageEnemy(e, upgStats.shieldThornsDamage, false);
          }
        }
        if (this.miniBoss && Math.hypot(this.miniBoss.x + this.miniBoss.w * 0.5 - cx, this.miniBoss.y + this.miniBoss.h * 0.5 - cy) <= 210) {
          this.damageMiniBoss(upgStats.shieldThornsDamage);
        }
        if (this.boss && Math.hypot(this.boss.x + 60 - cx, this.boss.y + 80 - cy) <= 230) {
          this.damageBoss(upgStats.shieldThornsDamage);
        }
        this.addPopup(p.x + 13, p.y - 26, '¡ESPINAS DE LUZ!', '#e879f9', 12);
      }
      this.hudDirty = true;
      return;
    }

    p.hp--;
    this.damageTaken++;
    this.combo = 0;
    p.inv = upgStats.hurtInvFrames;
    p.safeFrames = 0;
    p.vy = -7.5;
    p.vx = -p.facing * 6;
    this.shake = 11;
    this.hitStop = 4;
    this.sound.playHurt();
    this.spawnParticles(p.x + 13, p.y + 20, '#fb7185', 14, 4);

    if (upgStats.ironResolvePulseDamage > 0 && p.hp > 0) {
      const cx = p.x + p.w * 0.5;
      const cy = p.y + p.h * 0.5;
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if (Math.hypot(e.x + e.w * 0.5 - cx, e.y + e.h * 0.5 - cy) <= 165) {
          e.stun = Math.max(e.stun, 55);
          this.damageEnemy(e, upgStats.ironResolvePulseDamage, false);
        }
      }
      if (this.miniBoss && Math.hypot(this.miniBoss.x + this.miniBoss.w * 0.5 - cx, this.miniBoss.y + this.miniBoss.h * 0.5 - cy) <= 185) {
        this.damageMiniBoss(upgStats.ironResolvePulseDamage);
      }
      for (let pi = this.projectiles.length - 1; pi >= 0; pi--) {
        const pr = this.projectiles[pi];
        if (!pr.fromPlayer && pr.kind !== 'whisper' && Math.hypot(pr.x - cx, pr.y - cy) <= 165) {
          this.projectiles.splice(pi, 1);
        }
      }
      this.addPopup(p.x + 13, p.y - 24, '¡VOLUNTAD DE ACERO!', '#cbd5e1', 12);
    }

    this.hudDirty = true;

    if (p.hp <= 0) {
      if (p.extraLives > 0) {
        this.triggerHeroRevive(false);
      } else {
        this.triggerGameOver();
      }
    }
  }

  private triggerGameOver(): void {
    this.clearAllInputs();
    this.screen = 'over';
    this.renderDirty = true;
    this.sound.stopMusic();
    this.sound.playGameOver();
    this.emitHud();
  }

  private damageEnemy(enemy: Enemy, amount: number, fromMelee = false): void {
    const frontalGuard =
      fromMelee &&
      enemy.stun <= 0 &&
      Math.sign(this.player.x - enemy.x) === enemy.facing &&
      (enemy.kind === 'pressure' || (enemy.kind === 'colossus' && enemy.state === 1));
    if (frontalGuard) {
      this.sound.playBlocked();
      this.spawnParticles(
        enemy.x + (enemy.facing > 0 ? enemy.w : 0),
        enemy.y + 18,
        enemy.kind === 'colossus' ? '#4ade80' : '#38e1ff',
        10,
        3.5
      );
      this.addPopup(
        enemy.x + enemy.w / 2,
        enemy.y - 10,
        enemy.kind === 'colossus' ? 'GUARDIA' : 'ESCUDO',
        enemy.kind === 'colossus' ? '#86efac' : '#67e8f9',
        12
      );
      this.player.vx = -this.player.facing * 4;
      return;
    }

    enemy.hp -= amount;
    enemy.enraged = true;
    enemy.hitFlash = 5;
    this.hitStop = 3;
    this.registerCombo();
    this.spawnParticles(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, '#ffd23f', 10, 3.8);

    if (enemy.hp <= 0) {
      this.addHeroPower(14);
      const idx = this.enemies.indexOf(enemy);
      if (idx !== -1) {
        this.enemies.splice(idx, 1);
      }
      this.enemiesDefeated++;
      this.sound.playDefeatEnemy();
      const isElite =
        enemy.kind === 'colossus' ||
        enemy.kind === 'totem' ||
        enemy.kind === 'pressure' ||
        enemy.kind === 'storm';
      const baseReward = isElite
        ? 22
        : enemy.kind === 'phantom' ||
            enemy.kind === 'siren' ||
            enemy.kind === 'rage' ||
            enemy.kind === 'mirror' ||
            enemy.kind === 'clock_bot'
          ? 16
          : 12;
      const upgStats = computeUpgradeStats(this.upgrades);
      const comboBonus = Math.min(12, Math.max(0, this.combo - 1) * 2);
      const luckBonus = isElite ? upgStats.treasureLuckLv * 5 : upgStats.treasureLuckLv;
      const totalReward = baseReward + comboBonus + luckBonus;
      const boostedShown = Math.max(1, Math.round(totalReward * upgStats.essenceMultiplier));
      this.grantEssence(totalReward);

      if (upgStats.vampiricKillsNeeded > 0) {
        this.vampiricKillCounter++;
        if (this.vampiricKillCounter >= upgStats.vampiricKillsNeeded) {
          this.vampiricKillCounter = 0;
          if (this.player.hp < this.player.maxHp) {
            this.player.hp++;
            this.addPopup(this.player.x + 13, this.player.y - 24, '¡SIFÓN +1 ♥!', '#fb7185', 14);
          } else if (!this.player.shield) {
            this.player.safeFrames = Math.min(
              upgStats.shieldSafeFramesRequired,
              this.player.safeFrames + 180
            );
            this.addPopup(this.player.x + 13, this.player.y - 24, '¡SIFÓN +CALMA!', '#67e8f9', 13);
          }
          this.hudDirty = true;
        }
      }

      if (isElite && upgStats.treasureLuckLv > 0 && Math.random() < 0.2 * upgStats.treasureLuckLv) {
        const col: Collectible = {
          x: enemy.x + enemy.w * 0.5 - 9,
          y: enemy.y + enemy.h - 24,
          collected: false,
          kind: 'calm',
          bobOffset: Math.random() * 6,
        };
        this.collectibles.push(col);
        this.threeRenderer.addCollectible(col);
      }

      if (this.boss && Math.random() < 0.04) {
        this.spawnBossCalmLife();
      }
      this.addPopup(
        enemy.x + enemy.w / 2,
        enemy.y,
        this.combo > 1 ? `¡x${this.combo}! +${boostedShown}✨` : `+${boostedShown} ✨`,
        '#fde047',
        16
      );
    } else {
      this.addHeroPower(7);
      this.sound.playHitEnemy();
      const pushDir = Math.sign(enemy.x - this.player.x) || 1;
      enemy.x = Math.max(enemy.minX, Math.min(enemy.maxX, enemy.x + pushDir * 14));
    }
  }

  private damageMiniBoss(amount: number): void {
    const mb = this.miniBoss;
    if (!mb || mb.phaseTransformTimer > 0 || this.screen !== 'play') return;
    if (!mb.activated) {
      mb.activated = true;
      this.bannerText = `MINIBOSS · ${mb.name}|${mb.subtitle}`;
      this.bannerFrames = 140;
    }

    mb.hp -= amount;
    mb.hitFlash = 5;
    this.hitStop = 3;
    this.registerCombo();
    this.addHeroPower(6);
    this.sound.playBossHit();
    this.spawnParticles(
      mb.x + mb.w * 0.5,
      mb.y + mb.h * 0.5,
      mb.phase === 4 ? '#fbbf24' : mb.phase === 3 ? '#38bdf8' : '#f43f5e',
      10,
      3.8
    );
    this.addPopup(mb.x + mb.w * 0.5, mb.y - 6, `¡-${amount}!`, '#f0abfc', 15);
    this.hudDirty = true;

    if (mb.hp <= 0) {
      this.addHeroPower(30);
      const upgStats = computeUpgradeStats(this.upgrades);
      const reward = 70 + upgStats.treasureLuckLv * 18;
      const cx = mb.x + mb.w * 0.5;
      const cy = mb.y + mb.h * 0.5;
      this.miniBoss = null;
      this.enemiesDefeated++;
      this.shake = 10;
      this.sound.playDefeatEnemy();
      this.grantEssence(reward);
      if (this.player.hp < this.player.maxHp) {
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + (upgStats.treasureLuckLv >= 2 ? 2 : 1));
      }
      this.player.arrows = this.player.maxArrows;
      this.spawnParticles(cx, cy, '#fde047', 26, 5.2);
      this.addPopup(cx, cy - 20, `¡MINIBOSS DERROTADO! +${Math.round(reward * upgStats.essenceMultiplier)}✨`, '#fde047', 16);
      this.bannerText = '¡MINIBOSS SUPERADO!|Recuperaste tu calma y flechas.';
      this.bannerFrames = 135;
      this.hudDirty = true;
    }
  }

  private damageBoss(amount: number): void {
    if (
      !this.boss ||
      this.boss.introTimer > 0 ||
      this.boss.phaseTransformTimer > 0 ||
      this.screen !== 'play'
    ) {
      return;
    }
    this.boss.hp -= amount;
    this.boss.hitFlash = 5;
    this.hitStop = 3;
    this.registerCombo();
    this.addHeroPower(5);
    this.sound.playBossHit();
    this.spawnParticles(
      this.boss.x + 60,
      this.boss.y + 80,
      this.boss.phase === 4
        ? '#fbbf24'
        : this.boss.phase === 3
          ? '#38bdf8'
          : this.boss.phase === 2
            ? '#fb7185'
            : '#c084fc',
      12,
      4
    );
    this.addPopup(this.boss.x + 60, this.boss.y + 10, `¡-${amount}!`, '#f0abfc', 16);
    this.hudDirty = true;

    if (this.boss.hp > 0 && Math.random() < 0.04) {
      this.spawnBossCalmLife();
    }

    if (this.boss.hp <= 0) {
      this.boss.hp = 0;
      this.completeLevel(true);
    }
  }

  private performDash(): void {
    if (this.screen !== 'play' || this.player.reviveState !== 'none') return;
    const p = this.player;
    if (p.dashCd > 0 || p.dashTimer > 0) return;

    const upgStats = computeUpgradeStats(this.upgrades);
    p.dashTimer = 11;
    p.dashParried = false;
    p.dashCd = upgStats.dashCd;
    p.inv = Math.max(p.inv, 16);
    p.squashX = 1.28;
    p.squashY = 0.78;
    this.dashShockedEnemies.clear();
    this.dashShockedBoss = false;
    this.dashShockedMiniBoss = false;
    this.hudDirty = true;
    this.sound.playDash();
    this.spawnParticles(p.x + p.w / 2, p.y + p.h / 2, p.phase2 ? '#fef08a' : '#38e1ff', 15, 4.4);
    this.spawnParticles(p.x + p.w / 2, p.y + p.h * 0.85, '#e2e8f0', 6, 2.6);
  }

  private performAttack(): void {
    if (
      this.screen !== 'play' ||
      this.storyActive ||
      this.player.reviveState !== 'none' ||
      this.player.atkCd > 0
    ) {
      return;
    }
    const p = this.player;
    const upgStats = computeUpgradeStats(this.upgrades);
    const comboStep = p.atkComboTimer > 0 ? (p.atkComboStep + 1) % 3 : 0;
    p.atkComboStep = comboStep;
    p.atkComboTimer = 40;
    p.atkCd = p.phase2 ? (comboStep === 2 ? 10 : 7) : comboStep === 2 ? 15 : 11;
    p.atkAnim = 9;
    const isAirPlunge = !p.grounded && p.vy > 0.5;
    if (comboStep === 2 && p.grounded && p.dashTimer <= 0) {
      p.vx = p.facing * (p.phase2 ? 7.2 : 5.8);
    } else if (isAirPlunge && p.dashTimer <= 0) {
      p.vy = Math.max(p.vy, 4.2);
      this.spawnParticles(p.x + p.w / 2, p.y + p.h / 2, '#67e8f9', 8, 3.2);
    }
    this.spawnParticles(
      p.x + (p.facing > 0 ? p.w + 18 : -18),
      p.y + p.h * 0.48,
      p.phase2 ? '#fef08a' : upgStats.solarBladeLv > 0 ? '#fb923c' : comboStep === 2 ? '#fde047' : '#67e8f9',
      comboStep === 2 ? 11 : 6,
      comboStep === 2 ? 4.2 : 2.9
    );
    this.sound.playSlash(comboStep);
    if (p.phase2) {
      this.sound.playPhase2Slash();
    }

    const comboBonusDmg = this.combo >= 4 ? upgStats.comboFrenzyLv : 0;
    const fairySwordBonus = !this.ally.gone ? upgStats.allyBlessingSwordBonus : 0;
    const frostFinisherBonus = comboStep === 2 ? upgStats.frostEdgeLv : 0;
    const phase2DmgBonus = p.phase2 ? 2 : 0;
    const meleeDamage =
      (comboStep === 2 ? 4 : 2) +
      upgStats.swordBonusDamage +
      comboBonusDmg +
      fairySwordBonus +
      frostFinisherBonus +
      phase2DmgBonus +
      (isAirPlunge ? 1 : 0);
    const solarReach = comboStep === 2 ? upgStats.solarBladeLv * 9 : upgStats.solarBladeLv * 4;
    const reach = (comboStep === 2 ? 68 : 58) + upgStats.swordReachBonus + solarReach + (p.phase2 ? 14 : 0);
    const hitbox =
      comboStep === 2
        ? {
            x: p.facing > 0 ? p.x - 16 : p.x - (reach + 8),
            y: p.y - 10,
            w: reach + 24,
            h: p.h + 20,
          }
        : {
            x: p.facing > 0 ? p.x + p.w - 6 : p.x - (reach - 2),
            y: p.y - 8,
            w: reach,
            h: p.h + 16,
          };

    let plungeShown = false;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const enemy = this.enemies[i];
      if (overlaps(hitbox, enemy)) {
        if (upgStats.frostStunFrames > 0) {
          enemy.stun = Math.max(enemy.stun, upgStats.frostStunFrames);
          this.spawnParticles(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, '#7dd3fc', 8, 3);
        }
        this.damageEnemy(enemy, meleeDamage, true);
        if (isAirPlunge && !plungeShown) {
          plungeShown = true;
          this.addPopup(p.x + 13, p.y - 16, '¡GOLPE AÉREO!', '#67e8f9', 14);
          this.shake = Math.max(this.shake, 4);
        } else if (comboStep === 2) {
          this.spawnParticles(
            enemy.x + enemy.w / 2,
            enemy.y + enemy.h / 2,
            p.phase2 ? '#fef08a' : upgStats.solarBladeLv > 0 ? '#fb923c' : '#fde047',
            12,
            4.5
          );
          this.addPopup(enemy.x + enemy.w / 2, enemy.y - 12, `¡TORBELLINO ${meleeDamage}!`, '#fde047', 14);
          this.shake = Math.max(this.shake, 5);
        }
        if (p.arrows < p.maxArrows) {
          p.arrows = Math.min(p.maxArrows, p.arrows + 1);
          p.arrowRecharge = 0;
        }
      }
    }

    if (this.miniBoss && overlaps(hitbox, this.miniBoss)) {
      const mbDmg =
        (comboStep === 2 ? 4 : 2) +
        phase2DmgBonus +
        Math.floor((upgStats.swordBonusDamage + comboBonusDmg + fairySwordBonus + frostFinisherBonus + (isAirPlunge ? 1 : 0)) / 2);
      if (comboStep === 2 && upgStats.frostStunFrames > 0) {
        this.miniBoss.stun = Math.max(this.miniBoss.stun, Math.round(upgStats.frostStunFrames * 0.35));
      }
      this.damageMiniBoss(mbDmg);
      if (p.arrows < p.maxArrows) {
        p.arrows = Math.min(p.maxArrows, p.arrows + 1);
        p.arrowRecharge = 0;
      }
    }

    if (this.boss && overlaps(hitbox, this.boss)) {
      const bossDmg =
        (comboStep === 2 ? 3 : 2) +
        phase2DmgBonus +
        Math.floor((upgStats.swordBonusDamage + comboBonusDmg + fairySwordBonus + frostFinisherBonus + (isAirPlunge ? 1 : 0)) / 2);
      this.damageBoss(bossDmg);
      if (isAirPlunge && !plungeShown) {
        this.addPopup(p.x + 13, p.y - 16, '¡GOLPE AÉREO!', '#67e8f9', 14);
      }
      if (p.arrows < p.maxArrows) {
        p.arrows = Math.min(p.maxArrows, p.arrows + 1);
        p.arrowRecharge = 0;
      }
    }

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      if (
        !proj.fromPlayer &&
        (proj.kind === 'notif' ||
          proj.kind === 'beam' ||
          proj.kind === 'ice_shard' ||
          proj.kind === 'gear' ||
          proj.kind === 'ember_orb' ||
          proj.kind === 'void_beam') &&
        overlaps(hitbox, proj)
      ) {
        this.projectiles.splice(i, 1);
        const solarBonus = upgStats.solarBladeLv;
        if (solarBonus > 0) {
          this.grantEssence(solarBonus);
        }
        this.spawnParticles(proj.x, proj.y, p.phase2 ? '#fef08a' : solarBonus > 0 ? '#fb923c' : '#ff4fd8', 8, 3);
        this.addPopup(
          proj.x,
          proj.y,
          solarBonus > 0 ? `CORTADO +${solarBonus}✨` : 'CORTADO',
          solarBonus > 0 ? '#fb923c' : '#38e1ff',
          11
        );
      }
    }

    // Heroic Sword Beam on Phase 2 (dual wave), 3rd Combo Finisher, full HP, Shield, or Solar Blade
    if (p.phase2 || comboStep === 2 || p.hp === p.maxHp || p.shield || upgStats.solarBladeLv > 0) {
      if (!p.phase2) {
        this.sound.playSwordBeam();
      }
      const vyWaves = p.phase2 ? [-0.42, 0.42] : [0];
      for (const vyVal of vyWaves) {
        this.projectiles.push({
          x: p.facing > 0 ? p.x + p.w : p.x - 20,
          y: p.y + 9,
          w: p.phase2 ? 28 : 24,
          h: p.phase2 ? 26 : 24,
          vx: p.facing * (8.4 + upgStats.solarBladeLv * 0.65 + (p.phase2 ? 1.8 : 0)),
          vy: vyVal,
          kind: 'sword_beam',
          life: 40 + upgStats.solarBladeLv * 5 + (p.phase2 ? 12 : 0),
          fromPlayer: true,
          damage: 2 + upgStats.solarBladeLv + (comboStep === 2 ? 1 : 0) + comboBonusDmg + (p.phase2 ? 3 : 0),
          pierce: p.phase2 ? 3 : upgStats.solarBladeLv >= 3 || comboStep === 2 ? 2 : 1,
        });
      }
    }
  }

  private performBowAttack(): void {
    if (this.screen !== 'play' || this.storyActive || this.player.reviveState !== 'none') return;
    const p = this.player;
    if (p.bowCd > 0 || p.arrows <= 0) return;

    const upgStats = computeUpgradeStats(this.upgrades);
    p.arrows--;
    p.bowCd = p.phase2 ? 7 : 11;
    p.bowAnim = 11;
    this.hudDirty = true;
    this.sound.playBowShoot();
    this.spawnParticles(
      p.x + (p.facing > 0 ? p.w + 6 : -6),
      p.y + 18,
      upgStats.phoenixBowLv > 0 ? '#fb923c' : p.phase2 ? '#fef08a' : '#67e8f9',
      7,
      3.1
    );

    const vyList =
      upgStats.multibowLv === 0
        ? [0]
        : upgStats.multibowLv === 1
          ? [-0.55, 0.55]
          : upgStats.multibowLv === 2
            ? [-1.1, 0, 1.1]
            : [-1.35, -0.45, 0.45, 1.35];
    const pierceCount = p.phase2 ? Math.max(2, upgStats.multibowLv >= 3 ? 3 : 2) : upgStats.multibowLv >= 3 ? 2 : 1;
    const comboBowBonus = this.combo >= 4 ? upgStats.comboFrenzyLv : 0;
    const arrowSpeed = 12.2 * (1 + upgStats.phoenixBowLv * 0.12) * (p.phase2 ? 1.18 : 1);
    const arrowDamage = 3 + upgStats.phoenixBowLv + comboBowBonus + (p.phase2 ? 2 : 0);

    for (const vy of vyList) {
      this.projectiles.push({
        x: p.facing > 0 ? p.x + p.w : p.x - 22,
        y: p.y + 17,
        w: 22,
        h: 8,
        vx: p.facing * arrowSpeed,
        vy,
        kind: 'arrow',
        life: 64,
        fromPlayer: true,
        pierce: pierceCount,
        damage: arrowDamage,
      });
    }
  }

  private performMeteorSlam(): void {
    if (this.screen !== 'play' || this.player.reviveState !== 'none') return;
    const p = this.player;
    if (p.slamCd > 0 || p.slamAirborne) return;

    const upgStats = computeUpgradeStats(this.upgrades);
    p.slamCd = upgStats.slamMaxCd;
    p.slamMaxCd = upgStats.slamMaxCd;
    p.inv = Math.max(p.inv, 20);
    this.hudDirty = true;

    if (!p.grounded) {
      p.slamAirborne = true;
      p.vy = 17;
      p.vx *= 0.35;
      this.sound.playDash();
      this.spawnParticles(p.x + p.w / 2, p.y + p.h / 2, '#c084fc', 12, 3.8);
    } else {
      this.executeSlamImpact();
    }
  }

  private executeSlamImpact(): void {
    const p = this.player;
    const upgStats = computeUpgradeStats(this.upgrades);
    p.slamAirborne = false;
    p.slamTimer = 20;
    p.squashX = 1.36;
    p.squashY = 0.7;
    this.shake = 12;
    this.hitStop = 3;
    this.sound.playSlam();
    this.spawnParticles(p.x + p.w / 2, p.y + p.h, '#c084fc', 24, 5.4);
    this.spawnParticles(p.x + p.w / 2, p.y + p.h, '#fde047', 14, 4.6);
    this.addPopup(p.x + 13, p.y - 20, '¡GOLPE METEORO!', '#e9d5ff', 16);

    const cx = p.x + p.w * 0.5;
    const cy = p.y + p.h * 0.5;

    for (let pi = this.projectiles.length - 1; pi >= 0; pi--) {
      const pr = this.projectiles[pi];
      if (
        !pr.fromPlayer &&
        pr.kind !== 'whisper' &&
        Math.hypot(pr.x - cx, pr.y - cy) <= upgStats.slamRadius + 35
      ) {
        this.spawnParticles(pr.x, pr.y, '#c084fc', 5, 2.5);
        this.projectiles.splice(pi, 1);
      }
    }

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (Math.hypot(e.x + e.w * 0.5 - cx, e.y + e.h * 0.5 - cy) <= upgStats.slamRadius) {
        if (e.kind === 'pressure' || e.kind === 'colossus') {
          e.stun = 120;
          e.state = 0;
        }
        const pushDir = e.x + e.w * 0.5 >= cx ? 1 : -1;
        e.x = Math.max(e.minX, Math.min(e.maxX, e.x + pushDir * 18));
        this.damageEnemy(e, upgStats.slamDamage, false);
      }
    }

    if (
      this.miniBoss &&
      Math.hypot(this.miniBoss.x + this.miniBoss.w * 0.5 - cx, this.miniBoss.y + this.miniBoss.h * 0.5 - cy) <=
        upgStats.slamRadius + 48
    ) {
      this.damageMiniBoss(Math.max(4, Math.ceil(upgStats.slamDamage * 0.85)));
    }

    if (
      this.boss &&
      Math.hypot(this.boss.x + this.boss.w * 0.5 - cx, this.boss.y + this.boss.h * 0.5 - cy) <=
        upgStats.slamRadius + 75
    ) {
      this.damageBoss(Math.max(3, Math.ceil(upgStats.slamDamage * 0.7)));
    }

    for (const dir of [-1, 1] as const) {
      this.projectiles.push({
        x: dir > 0 ? p.x + p.w : p.x - 24,
        y: p.y + p.h - 24,
        w: 26,
        h: 24,
        vx: dir * 7.4,
        vy: 0,
        kind: 'hero_wave',
        life: 36,
        fromPlayer: true,
        damage: Math.max(3, upgStats.slamDamage - 1),
        pierce: 3,
      });
    }
  }

  private performHumor(): void {
    if (this.screen !== 'play' || this.player.reviveState !== 'none' || this.player.humorCd > 0) return;
    const p = this.player;
    const upgStats = computeUpgradeStats(this.upgrades);
    p.humorCd = p.humorMaxCd;
    p.humorWaveTimer = 18;
    this.hudDirty = true;
    this.sound.playHumor();
    this.addPopup(p.x + 13, p.y - 22, '¡JAJAJA!', '#fde047', 18);
    this.spawnParticles(p.x + 13, p.y + 14, '#fde047', 20, 5.2);
    this.spawnParticles(p.x + 13, p.y + 14, '#38bdf8', 12, 4.4);

    const px = p.x + p.w * 0.5;
    const py = p.y + p.h * 0.5;
    let landedHit = false;

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const enemy = this.enemies[i];
      if (Math.hypot(enemy.x - p.x, enemy.y - p.y) < upgStats.humorRadius) {
        landedHit = true;
        if (enemy.kind === 'pressure' && enemy.stun <= 0) {
          this.addPopup(enemy.x + enemy.w / 2, enemy.y - 12, 'ESCUDO ROTO', '#fde047', 12);
        }
        enemy.stun = 205;
        enemy.state = 0;
        const pushDir = enemy.x + enemy.w * 0.5 >= px ? 1 : -1;
        enemy.x = Math.max(enemy.minX, Math.min(enemy.maxX, enemy.x + pushDir * 14));
        this.damageEnemy(enemy, upgStats.humorDamage, false);
      }
    }

    // Disperse nearby enemy projectiles with the golden wave of humor
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      if (
        !proj.fromPlayer &&
        (proj.kind === 'notif' ||
          proj.kind === 'beam' ||
          proj.kind === 'ice_shard' ||
          proj.kind === 'gear' ||
          proj.kind === 'ember_orb') &&
        Math.hypot(proj.x - px, proj.y - py) < upgStats.humorRadius
      ) {
        this.spawnParticles(proj.x, proj.y, '#fde047', 5, 2.5);
        this.projectiles.splice(i, 1);
      }
    }

    if (this.miniBoss && Math.abs(this.miniBoss.x + this.miniBoss.w * 0.5 - p.x) < 420) {
      landedHit = true;
      this.miniBoss.stun = Math.max(this.miniBoss.stun, 95);
      this.damageMiniBoss(Math.max(1, upgStats.humorDamage));
    }

    if (this.boss && Math.abs(this.boss.x + 60 - p.x) < 460) {
      landedHit = true;
      this.boss.stun = Math.max(this.boss.stun, 120);
      this.damageBoss(Math.max(1, upgStats.humorDamage));
      if (this.boss.ateAlly) {
        this.boss.ateAlly = false;
        this.boss.allyFreed = true;
        this.ally.gone = false;
        this.ally.empowered = true;
        this.bannerText = '¡Liberaste a tu aliado!|La lealtad y el humor brillan más fuerte.';
        this.bannerFrames = 150;
        this.spawnParticles(this.boss.x + 60, this.boss.y + 80, '#4ade80', 22, 5);
      }
    }

    if (landedHit && !p.shield) {
      p.safeFrames = Math.min(upgStats.shieldSafeFramesRequired, p.safeFrames + 150);
    }
    if (landedHit) {
      this.addHeroPower(12);
    }
  }

  private completeLevel(isFinalWin: boolean): void {
    this.clearAllInputs();
    const level = LEVELS[this.levelIndex];
    const rank: 'S' | 'A' | 'B' =
      this.damageTaken === 0 && this.levelTime < (level.isBoss ? 195 : 85)
        ? 'S'
        : this.damageTaken <= 2
          ? 'A'
          : 'B';

    const tierBonus = Math.min(this.levelIndex, 10) * 14;
    const clearBonus = isFinalWin
      ? 350
      : rank === 'S'
        ? 110 + tierBonus
        : rank === 'A'
          ? 85 + Math.round(tierBonus * 0.8)
          : 65 + Math.round(tierBonus * 0.65);
    this.grantEssence(clearBonus);

    const stats: LevelStats = {
      time: this.levelTime,
      damageTaken: this.damageTaken,
      enemiesDefeated: this.enemiesDefeated,
      maxCombo: this.maxCombo,
      rank,
    };

    this.lastStats = stats;
    this.renderDirty = true;

    if (isFinalWin) {
      this.pendingVictoryStats = { levelIndex: this.levelIndex, stats };
      this.startStoryCutscene(
        'Epílogo · El Amanecer sin Sombras',
        'El miedo pierde su forma cuando dejas de pelear en silencio.',
        VICTORY_EPILOGUE_BEATS,
        true
      );
      return;
    }

    this.sound.stopMusic();
    this.screen = 'level_clear';
    this.sound.playLevelClear();
    this.onLevelComplete(this.levelIndex, stats, false);
    this.emitHud();
  }

  private updatePlatforms(): void {
    for (const plat of this.platforms) {
      const prevX = plat.x;
      const prevY = plat.y;

      if (plat.moveX || plat.moveY) {
        const phase = (plat.movePhase ?? 0) + this.frame * (plat.moveSpeed ?? 0.03);
        plat.x = plat.baseX + Math.sin(phase) * (plat.moveX ?? 0);
        plat.y = plat.baseY + Math.cos(phase) * (plat.moveY ?? 0);
      }

      plat.dx = plat.x - prevX;
      plat.dy = plat.y - prevY;

      if (plat.crumble) {
        if (plat.crumbleState === 'shaking') {
          plat.crumbleTimer = (plat.crumbleTimer ?? 0) - 1;
          if ((plat.crumbleTimer ?? 0) <= 0) {
            plat.crumbleState = 'gone';
            plat.crumbleTimer = 160;
            this.sound.playCrumble();
            this.spawnParticles(plat.x + plat.w / 2, plat.y + 6, '#a8a29e', 10, 2.5);
          }
        } else if (plat.crumbleState === 'gone') {
          plat.crumbleTimer = (plat.crumbleTimer ?? 0) - 1;
          if ((plat.crumbleTimer ?? 0) <= 0) {
            plat.crumbleState = 'solid';
          }
        }
      }
    }
  }

  private moveWithCollisions(entity: Player): void {
    if (this.standingPlatform && this.standingPlatform.crumbleState !== 'gone') {
      entity.x += this.standingPlatform.dx ?? 0;
      entity.y += this.standingPlatform.dy ?? 0;
    }

    const prevBottom = entity.y + entity.h;

    entity.x += entity.vx;
    const minX = entity.x - 36;
    const maxX = entity.x + entity.w + 36;
    for (let i = 0; i < this.platforms.length; i++) {
      const plat = this.platforms[i];
      if (plat.crumble && plat.crumbleState === 'gone') continue;
      // Thin elevated platforms (h <= 20) are jump-through one-way ledges, never horizontal walls
      if (plat.h <= 20) continue;
      if (plat.x + plat.w < minX || plat.x > maxX) continue;
      if (overlaps(entity, plat)) {
        // Forgiving 7px ledge step-up so running/landing near a ground edge never snags
        if (entity.vy >= 0 && prevBottom <= plat.y + 7) {
          entity.y = plat.y - entity.h;
          entity.grounded = true;
          this.standingPlatform = plat;
          entity.vy = 0;
        } else if (entity.vx > 0) {
          entity.x = plat.x - entity.w;
        } else if (entity.vx < 0) {
          entity.x = plat.x + plat.w;
        }
      }
    }

    const wasGrounded = entity.grounded;
    entity.y += entity.vy;
    entity.grounded = false;
    this.standingPlatform = null;
    const yMinX = entity.x - 16;
    const yMaxX = entity.x + entity.w + 16;

    for (let i = 0; i < this.platforms.length; i++) {
      const plat = this.platforms[i];
      if (plat.crumble && plat.crumbleState === 'gone') continue;
      if (plat.x + plat.w < yMinX || plat.x > yMaxX) continue;
      const isOneWay = plat.h <= 20;
      if (isOneWay && (entity.vy < 0 || prevBottom > plat.y + 9)) continue;
      if (overlaps(entity, plat)) {
        if (entity.vy >= 0) {
          entity.y = plat.y - entity.h;
          entity.grounded = true;
          this.standingPlatform = plat;

          if (plat.crumble && plat.crumbleState === 'solid') {
            plat.crumbleState = 'shaking';
            plat.crumbleTimer = 34;
          }

          if (entity.slamAirborne) {
            this.executeSlamImpact();
          } else if (!wasGrounded && entity.vy > 5) {
            entity.squashX = 1.22;
            entity.squashY = 0.8;
            entity.landTimer = 8;
            this.spawnParticles(entity.x + entity.w / 2, entity.y + entity.h, '#ffffff66', 5, 1.8);
          }
        } else if (entity.vy < 0 && !isOneWay) {
          entity.y = plat.y + plat.h;
        }
        entity.vy = 0;
      }
    }
  }

  private update(): void {
    if (this.hitStop > 0) {
      this.hitStop--;
      return;
    }

    const level = LEVELS[this.levelIndex];
    const p = this.player;
    this.totalTime += 1 / 60;
    this.levelTime += 1 / 60;

    this.updatePlatforms();

    p.squashX += (1 - p.squashX) * 0.22;
    p.squashY += (1 - p.squashY) * 0.22;

    if (p.reviveState !== 'none') {
      p.reviveTimer--;
      p.vx = 0;
      p.vy = 0;
      if (p.reviveTimer === 55) {
        p.reviveState = 'reassembling';
        this.sound.playHeroRevive();
        this.spawnParticles(p.x + p.w * 0.5, p.y + p.h * 0.5, '#fde047', 22, 4.6);
      } else if (this.frame % 4 === 0) {
        this.spawnParticles(
          p.x + p.w * 0.5 + (Math.random() - 0.5) * 34,
          p.y + Math.random() * p.h,
          p.reviveState === 'reassembling' ? '#fde047' : '#38e1ff',
          2,
          2.2
        );
      }
      if (p.reviveTimer <= 0) {
        p.reviveState = 'none';
        p.reviveTimer = 0;
        p.hp = Math.max(3, Math.ceil(p.maxHp * 0.65));
        p.inv = 110;
        p.squashX = 1.25;
        p.squashY = 1.25;
        this.shake = 10;
        const cx = p.x + p.w * 0.5;
        const cy = p.y + p.h * 0.5;
        for (let pi = this.projectiles.length - 1; pi >= 0; pi--) {
          const pr = this.projectiles[pi];
          if (!pr.fromPlayer && pr.kind !== 'whisper' && Math.hypot(pr.x - cx, pr.y - cy) <= 225) {
            this.projectiles.splice(pi, 1);
          }
        }
        for (let ei = this.enemies.length - 1; ei >= 0; ei--) {
          const e = this.enemies[ei];
          if (Math.hypot(e.x + e.w * 0.5 - cx, e.y + e.h * 0.5 - cy) <= 210) {
            e.stun = Math.max(e.stun, 100);
            this.damageEnemy(e, 3, false);
          }
        }
        for (const dir of [-1, 1] as const) {
          this.projectiles.push({
            x: dir > 0 ? p.x + p.w : p.x - 24,
            y: p.y + 10,
            w: 26,
            h: 24,
            vx: dir * 8.0,
            vy: 0,
            kind: 'hero_wave',
            life: 38,
            fromPlayer: true,
            damage: 4,
            pierce: 3,
          });
        }
        this.spawnParticles(cx, cy, '#fde047', 26, 5.2);
        this.addPopup(p.x + 13, p.y - 28, '+VIDA EXTRA · ¡RENACIDO!', '#fde047', 16);
        this.hudDirty = true;
      }

      let ptWrite = 0;
      for (let i = 0; i < this.particles.length; i++) {
        const pt = this.particles[i];
        pt.x += pt.vx;
        pt.y += pt.vy;
        if (!pt.ambient) pt.vy += 0.14;
        pt.life--;
        if (pt.life > 0) this.particles[ptWrite++] = pt;
      }
      this.particles.length = ptWrite;

      let popWrite = 0;
      for (let i = 0; i < this.popups.length; i++) {
        const pop = this.popups[i];
        pop.y -= 0.65;
        pop.life--;
        if (pop.life > 0) this.popups[popWrite++] = pop;
      }
      this.popups.length = popWrite;

      const targetCam = Math.max(0, Math.min(this.actualLength - GAME_WIDTH, p.x - GAME_WIDTH / 2));
      this.cam += (targetCam - this.cam) * 0.16;
      if (this.bannerFrames > 0) this.bannerFrames--;
      if (this.shake > 0) this.shake--;
      return;
    }

    if (this.comboTimer > 0) {
      this.comboTimer--;
      if (this.comboTimer === 0) this.combo = 0;
    }

    if (p.dashCd > 0) p.dashCd--;

    // Fade dash trail ghosts in-place (zero GC)
    let trailWrite = 0;
    for (let i = 0; i < p.dashTrail.length; i++) {
      const ghost = p.dashTrail[i];
      ghost.alpha -= 0.08;
      if (ghost.alpha > 0.05) {
        p.dashTrail[trailWrite++] = ghost;
      }
    }
    p.dashTrail.length = trailWrite;

    const moveRight = Boolean(
      this.keys.ArrowRight || this.keys.KeyD || this.touchActive.right
    );
    const moveLeft = Boolean(
      this.keys.ArrowLeft || this.keys.KeyA || this.touchActive.left
    );
    const keyAxis = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);
    const axis = Math.max(-1, Math.min(1, keyAxis + this.joystickX));

    const upgStats = computeUpgradeStats(this.upgrades);

    if (p.dashTimer > 0) {
      p.dashTimer--;
      p.vx = p.facing * 11.6;
      p.vy = 0;
      if (this.frame % 2 === 0) {
        p.dashTrail.push({ x: p.x, y: p.y, facing: p.facing, alpha: 0.55 });
      }
      if (upgStats.dashShockDamage > 0) {
        for (let i = this.enemies.length - 1; i >= 0; i--) {
          const e = this.enemies[i];
          if (!this.dashShockedEnemies.has(e) && overlaps(p, e)) {
            this.dashShockedEnemies.add(e);
            this.damageEnemy(e, upgStats.dashShockDamage, false);
            this.sound.playAllyZap();
            this.spawnParticles(e.x + e.w / 2, e.y + e.h / 2, '#38e1ff', 10, 3.8);
            this.addPopup(e.x + e.w / 2, e.y - 10, `⚡-${upgStats.dashShockDamage}`, '#67e8f9', 13);
          }
        }
        if (this.miniBoss && !this.dashShockedMiniBoss && overlaps(p, this.miniBoss)) {
          this.dashShockedMiniBoss = true;
          this.damageMiniBoss(Math.max(2, upgStats.dashShockDamage));
          this.sound.playAllyZap();
          this.spawnParticles(
            this.miniBoss.x + this.miniBoss.w * 0.5,
            this.miniBoss.y + this.miniBoss.h * 0.5,
            '#38e1ff',
            12,
            4
          );
        }
        if (this.boss && !this.dashShockedBoss && overlaps(p, this.boss)) {
          this.dashShockedBoss = true;
          this.damageBoss(Math.max(2, upgStats.dashShockDamage - 1));
          this.sound.playAllyZap();
          this.spawnParticles(this.boss.x + 60, this.boss.y + 80, '#38e1ff', 12, 4);
        }
      }
      if (!p.dashParried) {
        let dodged = false;
        for (let i = 0; i < this.enemies.length; i++) {
          if (overlaps(p, this.enemies[i])) {
            dodged = true;
            break;
          }
        }
        if (!dodged && this.miniBoss && overlaps(p, this.miniBoss)) {
          dodged = true;
        }
        if (!dodged && this.boss && overlaps(p, this.boss)) {
          dodged = true;
        }
        if (!dodged) {
          for (let i = 0; i < this.projectiles.length; i++) {
            const pr = this.projectiles[i];
            if (!pr.fromPlayer && overlaps(p, pr)) {
              dodged = true;
              break;
            }
          }
        }
        if (dodged) {
          p.dashParried = true;
          this.grantEssence(8);
          this.addHeroPower(18);
          p.slamCd = Math.max(0, p.slamCd - 60);
          p.humorCd = Math.max(0, p.humorCd - 60);
          if (p.arrows < p.maxArrows) {
            p.arrows = Math.min(p.maxArrows, p.arrows + 1);
            p.arrowRecharge = 0;
          }
          this.sound.playPickup();
          this.spawnParticles(p.x + p.w / 2, p.y + p.h / 2, '#67e8f9', 14, 3.8);
          this.addPopup(p.x + 13, p.y - 14, '¡ESQUIVE PERFECTO! +8✨', '#67e8f9', 13);
        }
      }
    } else {
      if (p.grounded && axis !== 0 && Math.abs(p.vx) > 2.2 && Math.sign(axis) !== Math.sign(p.vx)) {
        this.spawnParticles(p.x + p.w / 2, p.y + p.h, '#cbd5e1', 3, 1.5);
      }
      p.vx = axis * 4.4 * upgStats.moveSpeedMultiplier * (p.phase2 ? 1.22 : 1);
      if (axis !== 0) p.facing = axis > 0 ? 1 : -1;

      if (p.grounded) {
        p.coyote = 7;
        p.airJumps = upgStats.maxAirJumps;
      } else if (p.coyote > 0) {
        p.coyote--;
      }

      const jumpHeld = Boolean(
        this.keys.Space || this.keys.ArrowUp || this.keys.KeyW || this.touchActive.jump
      );
      if (jumpHeld && !this.jumpHeldPrev) {
        p.jumpBuffer = 7;
      }
      this.jumpHeldPrev = jumpHeld;

      if (p.jumpBuffer > 0) {
        p.jumpBuffer--;
      }

      if (p.jumpBuffer > 0 && p.coyote > 0) {
        p.vy = -13.6 * upgStats.jumpBoostMultiplier;
        p.grounded = false;
        this.standingPlatform = null;
        p.coyote = 0;
        p.jumpBuffer = 0;
        p.squashX = 0.82;
        p.squashY = 1.22;
        this.spawnParticles(p.x + p.w / 2, p.y + p.h, '#ffffff99', 6, 2);
        this.sound.playJump();
      } else if (p.jumpBuffer > 0 && p.airJumps > 0) {
        p.vy = -12.6 * upgStats.jumpBoostMultiplier;
        p.airJumps--;
        this.standingPlatform = null;
        p.jumpBuffer = 0;
        p.squashX = 0.84;
        p.squashY = 1.18;
        this.spawnParticles(p.x + p.w / 2, p.y + p.h, '#38e1ff', 10, 3);
        this.sound.playDoubleJump();
      }

      if (!jumpHeld && p.vy < -5 && !p.slamAirborne) {
        p.vy *= 0.85;
      }

      p.vy = Math.min(p.vy + (p.slamAirborne ? 1.45 : 0.62), p.slamAirborne ? 19 : 14);
    }

    this.moveWithCollisions(p);
    p.x = Math.max(0, Math.min(this.actualLength - p.w, p.x));

    if (
      p.grounded &&
      this.standingPlatform &&
      !this.standingPlatform.crumble &&
      !this.standingPlatform.moveX &&
      !this.standingPlatform.moveY
    ) {
      let overHazard = false;
      for (let i = 0; i < this.hazards.length; i++) {
        const hz = this.hazards[i];
        if (p.x + p.w + 8 > hz.x && p.x - 8 < hz.x + hz.w && Math.abs(p.y + p.h - hz.y) < 36) {
          overHazard = true;
          break;
        }
      }
      if (!overHazard) {
        p.safeX = p.x;
        p.safeY = p.y;
      }
    }

    // 4-node flowing cape trail physics (mutate in-place, zero allocation)
    const cape0 = p.capeHistory[0];
    cape0.x = p.x + (p.facing > 0 ? 6 : 20);
    cape0.y = p.y + 14;
    for (let i = 1; i < p.capeHistory.length; i++) {
      const prev = p.capeHistory[i - 1];
      const curr = p.capeHistory[i];
      const targetX = prev.x - p.facing * 7.5;
      const targetY = prev.y + 4.5 + Math.sin(this.frame / 4.5 + i) * 1.4;
      curr.x += (targetX - curr.x) * 0.36;
      curr.y += (targetY - curr.y) * 0.36;
    }

    if (p.y > GAME_HEIGHT + 80) {
      this.damageTaken++;
      this.combo = 0;
      p.hp--;
      if (p.hp > 0) {
        p.x = p.safeX;
        p.y = p.safeY;
        p.vx = 0;
        p.vy = 0;
        p.inv = 85;
        this.shake = 9;
        this.sound.playHurt();
        this.addPopup(p.x + 13, p.y - 18, '-1 ♥ ABISMO', '#fb7185', 14);
        this.hudDirty = true;
      } else if (p.extraLives > 0) {
        this.triggerHeroRevive(true);
        return;
      } else {
        this.triggerGameOver();
        return;
      }
    }

    for (let i = 0; i < this.hazards.length; i++) {
      const hz = this.hazards[i];
      if (hz.x + hz.w < p.x - 16 || hz.x > p.x + p.w + 16) continue;
      if (overlaps(p, hz)) {
        this.damagePlayer();
      }
    }

    const biome = getBiomeAt(level, p.x, this.actualLength);
    if (biome.name !== this.currentBiomeName) {
      this.currentBiomeName = biome.name;
      this.currentBiomeWeatherLabel = biome.weatherLabel;
      this.bannerText = `${biome.name}|${biome.weatherLabel}`;
      this.bannerFrames = 125;
      this.hudDirty = true;
    }

    if (this.frame % 4 === 0) {
      const d = biome.kind;
      const isRain = d === 'city' || d === 'storm' || d === 'neon_subway' || d === 'magnetic_spire';
      const isEmber =
        d === 'lava' ||
        d === 'home' ||
        d === 'clockwork' ||
        d === 'sanctuary' ||
        d === 'magma_forge' ||
        d === 'steam_foundry' ||
        d === 'ash_canyon';
      const isWind =
        d === 'forest' ||
        d === 'desert' ||
        d === 'aurora' ||
        d === 'glacier_cavern' ||
        d === 'bamboo' ||
        d === 'sky_citadel';
      this.particles.push({
        x: this.cam + Math.random() * GAME_WIDTH,
        y: isEmber ? GAME_HEIGHT * (0.7 + Math.random() * 0.3) : isRain ? -10 : Math.random() * GAME_HEIGHT * 0.65,
        vx: isWind ? -1.4 : isRain ? -0.45 : (Math.random() - 0.5) * 0.85,
        vy: isEmber ? -1.4 : isRain ? 2.6 : d === 'forest' || d === 'ruins' || d === 'bamboo' ? 1.1 : 0.3,
        life: isRain ? 68 : 95,
        maxLife: 95,
        color: AMBIENT_COLORS[d] ?? '#ffffff',
        size: d === 'storm' || d === 'city' || d === 'cyber_core' || d === 'neon_subway' ? 2.5 : 3.2,
        ambient: true,
      });
    }

    let ptWrite = 0;
    for (let i = 0; i < this.particles.length; i++) {
      const pt = this.particles[i];
      pt.x += pt.vx;
      pt.y += pt.vy;
      if (!pt.ambient) pt.vy += 0.14;
      pt.life--;
      if (pt.life > 0) {
        this.particles[ptWrite++] = pt;
      }
    }
    this.particles.length = ptWrite;

    let popWrite = 0;
    for (let i = 0; i < this.popups.length; i++) {
      const pop = this.popups[i];
      pop.y -= 0.65;
      pop.life--;
      if (pop.life > 0) {
        this.popups[popWrite++] = pop;
      }
    }
    this.popups.length = popWrite;

    if (p.atkCd > 0) p.atkCd--;
    if (p.atkAnim > 0) p.atkAnim--;
    if (p.atkComboTimer > 0) p.atkComboTimer--;
    if (p.bowCd > 0) p.bowCd--;
    if (p.bowAnim > 0) p.bowAnim--;
    if (p.humorCd > 0) p.humorCd--;
    if (p.humorWaveTimer > 0) p.humorWaveTimer--;
    if (p.slamCd > 0) p.slamCd--;
    if (p.slamTimer > 0) p.slamTimer--;
    if (p.landTimer > 0) p.landTimer--;
    if (p.inv > 0) p.inv--;
    if (p.transformTimer > 0) p.transformTimer--;
    if (p.phase2) {
      p.phase2Timer--;
      if (this.frame % 3 === 0) {
        this.spawnParticles(
          p.x + p.w * 0.5 + (Math.random() - 0.5) * 20,
          p.y + Math.random() * p.h,
          '#fef08a',
          1,
          1.4
        );
      }
      if (p.phase2Timer <= 0) {
        p.phase2 = false;
        p.phase2Timer = 0;
        this.addPopup(p.x + 13, p.y - 22, 'Fin de Segunda Fase', '#fde68a', 13);
        this.hudDirty = true;
      }
    }

    if (p.arrows < p.maxArrows) {
      p.arrowRecharge += p.phase2 ? 2 : 1;
      if (p.arrowRecharge >= upgStats.arrowRechargeFrames) {
        p.arrowRecharge = 0;
        p.arrows++;
      }
    } else {
      p.arrowRecharge = 0;
    }

    if (!p.shield) {
      p.safeFrames++;
      if (p.safeFrames >= upgStats.shieldSafeFramesRequired) {
        p.shield = true;
        this.sound.playShieldReady();
        this.addPopup(p.x + 13, p.y - 18, '¡ESCUDO DE DISCIPLINA!', '#38e1ff', 13);
      }
    }

    if (this.checkpoint && !this.checkpoint.activated && p.x > this.checkpoint.x - 16) {
      this.checkpoint.activated = true;
      this.checkpointReached = true;
      this.checkpointPos = { x: this.checkpoint.x, y: this.checkpoint.y - p.h - 4 };
      const healAmount = 1 + upgStats.treasureLuckLv;
      const prevHp = p.hp;
      p.hp = Math.min(p.maxHp, p.hp + healAmount);
      const healedAmt = p.hp - prevHp;
      if (upgStats.treasureLuckLv >= 3 && !p.shield) {
        p.shield = true;
        p.safeFrames = upgStats.shieldSafeFramesRequired;
        this.sound.playShieldReady();
      }
      p.arrows = p.maxArrows;
      p.arrowRecharge = 0;
      this.hudDirty = true;
      this.sound.playCheckpoint();
      this.spawnParticles(this.checkpoint.x + 2, this.checkpoint.y - 40, '#4ade80', 18, 4);
      this.addPopup(
        this.checkpoint.x,
        this.checkpoint.y - 68,
        upgStats.treasureLuckLv >= 3
          ? `PUNTO DE CALMA · +${Math.max(1, healedAmt)}♥ · ESCUDO`
          : healedAmt > 0
            ? `PUNTO DE CALMA · +${healedAmt} ♥`
            : 'PUNTO DE CALMA · FLECHAS',
        '#86efac',
        14
      );
      const snap = this.exportRunState();
      if (snap) {
        this.onCheckpointSave?.(snap);
      }
    }

    const pcx = p.x + p.w * 0.5;
    const pcy = p.y + p.h * 0.5;
    for (let i = 0; i < this.collectibles.length; i++) {
      const col = this.collectibles[i];
      if (col.collected) continue;
      const ccx = col.x + 9;
      const ccy = col.y + 9;
      const dist = Math.hypot(pcx - ccx, pcy - ccy);
      if (upgStats.magnetRadius > 0 && dist < upgStats.magnetRadius && dist > 1) {
        const pullSpeed = Math.min(8.5, 3.2 + (upgStats.magnetRadius - dist) * 0.03);
        col.x += ((pcx - ccx) / dist) * pullSpeed;
        col.y += ((pcy - ccy) / dist) * pullSpeed;
      }
      if (Math.abs(col.x - p.x) > 48 && dist > 20) continue;
      if (
        dist <= 18 ||
        (p.x < col.x + 18 &&
          p.x + p.w > col.x &&
          p.y < col.y + 18 &&
          p.y + p.h > col.y)
      ) {
        col.collected = true;
        this.hudDirty = true;
        this.sound.playPickup();
        if (col.kind === 'essence') {
          this.grantEssence(6);
          this.addHeroPower(6);
          this.addPopup(col.x, col.y - 8, '+6 ✨', '#fde047', 13);
          this.spawnParticles(col.x + 9, col.y + 9, '#fde047', 10, 3);
        } else if (col.kind === 'calm') {
          this.grantEssence(8);
          if (p.hp < p.maxHp) {
            p.hp++;
            this.addPopup(col.x, col.y - 8, '+1 CALMA ♥', '#fb7185', 13);
          } else {
            p.safeFrames = Math.min(upgStats.shieldSafeFramesRequired, p.safeFrames + 220);
            this.addPopup(col.x, col.y - 8, '+DISCIPLINA · +8✨', '#38e1ff', 12);
          }
          this.spawnParticles(col.x + 9, col.y + 9, '#fb7185', 12, 3);
        } else {
          this.grantEssence(8);
          p.safeFrames = Math.min(upgStats.shieldSafeFramesRequired, p.safeFrames + 300);
          this.addPopup(col.x, col.y - 8, '+DISCIPLINA · +8✨', '#38e1ff', 13);
          this.spawnParticles(col.x + 9, col.y + 9, '#38e1ff', 12, 3);
        }
      }
    }

    // Enemies AI (reverse loop avoids array spread allocation)
    for (let ei = this.enemies.length - 1; ei >= 0; ei--) {
      const e = this.enemies[ei];
      if (e.hitFlash > 0) e.hitFlash--;
      if (e.stun > 0) {
        e.stun--;
        continue;
      }

      const dx = p.x - e.x;
      const near = Math.abs(dx) < 280 && Math.abs(p.y - e.y) < 160;

      if (e.kind === 'scroll' || e.kind === 'siren') {
        e.x += e.vx * (e.enraged ? 1.25 : 1);
        e.y = e.baseY + Math.sin(this.frame / (e.kind === 'siren' ? 14 : 16) + e.id) * (e.kind === 'siren' ? 16 : 10);
        if (e.x < e.minX) {
          e.x = e.minX;
          e.vx = Math.abs(e.vx);
        }
        if (e.x > e.maxX) {
          e.x = e.maxX;
          e.vx = -Math.abs(e.vx);
        }

        if (e.state === 0) {
          if (--e.cd <= 0 && near) {
            e.state = 1;
            e.timer = e.kind === 'siren' ? 21 : 25;
            e.dir = Math.sign(dx) || 1;
          }
        } else if (e.state === 1) {
          if (--e.timer <= 0) {
            e.state = 0;
            e.cd = e.kind === 'siren' ? (e.enraged ? 58 : 74) : e.enraged ? 68 : 92;
            if (e.kind === 'siren') {
              const dist = Math.max(1, Math.hypot(p.x - e.x, p.y - e.y));
              const baseVx = ((p.x - e.x) / dist) * 5.1;
              const baseVy = ((p.y - e.y) / dist) * 5.1;
              const spreads = e.enraged ? [-1.1, 0, 1.1] : [-0.65, 0.65];
              for (const sp of spreads) {
                this.projectiles.push({
                  x: e.x + e.w / 2,
                  y: e.y + e.h / 2,
                  w: 16,
                  h: 16,
                  vx: baseVx,
                  vy: baseVy + sp,
                  kind: 'notif',
                  life: 155,
                });
              }
            } else {
              this.projectiles.push({
                x: e.x + e.w / 2,
                y: e.y + e.h / 2,
                w: 16,
                h: 16,
                vx: Math.sign(dx || 1) * (e.enraged ? 4.9 : 4.2),
                vy: 0,
                kind: 'notif',
                life: 160,
              });
            }
          }
        }
      } else if (e.kind === 'judge' || e.kind === 'phantom' || e.kind === 'glacier') {
        e.x += e.vx * (e.enraged ? 1.32 : 1);
        e.y = e.baseY + Math.sin(this.frame / 22 + e.id) * 9;
        if (e.x < e.minX) {
          e.x = e.minX;
          e.vx = Math.abs(e.vx);
        }
        if (e.x > e.maxX) {
          e.x = e.maxX;
          e.vx = -Math.abs(e.vx);
        }

        if (e.state === 0) {
          if (--e.cd <= 0 && near) {
            e.state = 1;
            e.timer = e.kind === 'phantom' ? 21 : 26;
          }
        } else if (e.state === 1) {
          if (--e.timer <= 0) {
            e.state = 0;
            e.cd = e.kind === 'phantom' ? 66 : e.enraged ? 68 : 88;
            const dist = Math.max(1, Math.hypot(p.x - e.x, p.y - e.y));
            if (e.kind === 'glacier') {
              const vyList = e.enraged ? [-1.15, 0, 0.95] : [-0.45, 0.45];
              for (const vyVal of vyList) {
                this.projectiles.push({
                  x: e.x + e.w / 2,
                  y: e.y + e.h / 2,
                  w: 16,
                  h: 10,
                  vx: Math.sign(dx || 1) * 5.3,
                  vy: vyVal,
                  kind: 'ice_shard',
                  life: 145,
                });
              }
            } else {
              const spd = e.kind === 'phantom' ? 5.6 : 4.8;
              const vyOffsets = e.enraged ? [-1.05, 0, 1.05] : [0];
              for (const off of vyOffsets) {
                this.projectiles.push({
                  x: e.x + e.w / 2,
                  y: e.y + e.h / 2,
                  w: 14,
                  h: 14,
                  vx: ((p.x - e.x) / dist) * spd,
                  vy: ((p.y - e.y) / dist) * spd + off,
                  kind: 'beam',
                  life: 145,
                });
              }
            }
          }
        }
      } else if (e.kind === 'clock_bot') {
        e.x += e.vx * (e.enraged ? 1.4 : 1);
        if (e.x < e.minX) {
          e.x = e.minX;
          e.vx = Math.abs(e.vx);
        }
        if (e.x > e.maxX) {
          e.x = e.maxX;
          e.vx = -Math.abs(e.vx);
        }
        e.facing = e.vx >= 0 ? 1 : -1;

        if (e.state === 0) {
          if (--e.cd <= 0 && near) {
            e.state = 1;
            e.timer = 20;
          }
        } else if (e.state === 1) {
          if (--e.timer <= 0) {
            e.state = 0;
            e.cd = e.enraged ? 64 : 84;
            const gVy = e.enraged ? [-0.95, 0, 0.7] : [-0.3, 0.35];
            for (const vyVal of gVy) {
              this.projectiles.push({
                x: e.x + e.w / 2,
                y: e.y + e.h * 0.45,
                w: 16,
                h: 16,
                vx: Math.sign(dx || 1) * (e.enraged ? 5.6 : 4.9),
                vy: vyVal,
                kind: 'gear',
                life: 150,
              });
            }
          }
        }
      } else if (e.kind === 'storm') {
        e.x += e.vx * (e.enraged ? 1.32 : 1);
        e.y = e.baseY + Math.sin(this.frame / 18 + e.id) * 7;
        if (e.x < e.minX) {
          e.x = e.minX;
          e.vx = Math.abs(e.vx);
        }
        if (e.x > e.maxX) {
          e.x = e.maxX;
          e.vx = -Math.abs(e.vx);
        }

        if (e.state === 0) {
          if (--e.cd <= 0 && near) {
            e.state = 1;
            e.timer = e.enraged ? 23 : 30;
            e.strikeX = e.enraged
              ? Math.max(e.minX, Math.min(e.maxX + e.w, p.x + p.w * 0.5))
              : e.x + e.w / 2;
          }
        } else if (e.state === 1) {
          if (--e.timer <= 0) {
            e.state = 0;
            e.cd = e.enraged ? 60 : 80;
            this.sound.playLightning();
            this.projectiles.push({
              x: (e.strikeX ?? e.x + e.w / 2) - 8,
              y: e.y + e.h,
              w: 16,
              h: 36,
              vx: 0,
              vy: 9.6,
              kind: 'lightning',
              life: 45,
            });
          }
        }
      } else if (e.kind === 'totem' || e.kind === 'colossus') {
        if (e.state === 0) {
          e.x += e.vx * (e.enraged ? 1.44 : 1);
          if (e.x < e.minX) {
            e.x = e.minX;
            e.vx = Math.abs(e.vx);
          }
          if (e.x > e.maxX) {
            e.x = e.maxX;
            e.vx = -Math.abs(e.vx);
          }
          e.facing = Math.abs(dx) < 240 ? (dx >= 0 ? 1 : -1) : e.vx >= 0 ? 1 : -1;
          if (--e.cd <= 0 && near) {
            e.state = 1;
            e.timer = e.kind === 'colossus' ? 30 : 28;
          }
        } else if (e.state === 1) {
          if (--e.timer <= 0) {
            e.state = 0;
            e.cd = e.kind === 'colossus' ? (e.enraged ? 68 : 92) : e.enraged ? 72 : 96;
            this.shake = Math.max(this.shake, 5);
            this.spawnParticles(
              e.x + e.w / 2,
              e.y + e.h,
              e.kind === 'colossus' ? '#4ade80' : '#ff7a1f',
              10,
              3
            );
            this.projectiles.push(
              {
                x: e.x - 10,
                y: e.y + e.h - 14,
                w: 22,
                h: 14,
                vx: e.kind === 'colossus' ? -5.0 : -4.4,
                vy: 0,
                kind: 'shockwave',
                life: 62,
              },
              {
                x: e.x + e.w - 12,
                y: e.y + e.h - 14,
                w: 22,
                h: 14,
                vx: e.kind === 'colossus' ? 5.0 : 4.4,
                vy: 0,
                kind: 'shockwave',
                life: 62,
              }
            );
            if (e.kind === 'colossus') {
              this.projectiles.push({
                x: e.x + e.w * 0.5 - 8,
                y: e.y + e.h * 0.4,
                w: 16,
                h: 16,
                vx: e.facing * 5.2,
                vy: 0,
                kind: 'void_beam',
                life: 120,
              });
            } else if (e.enraged) {
              this.projectiles.push({
                x: e.x + e.w * 0.5 - 8,
                y: e.y + 8,
                w: 16,
                h: 16,
                vx: Math.sign(dx || 1) * 4.2,
                vy: -0.9,
                kind: 'ember_orb',
                life: 125,
              });
            }
          }
        }
      } else if (e.kind === 'pressure') {
        if (e.state === 0) {
          e.x += e.vx * (e.enraged ? 1.5 : 1);
          if (e.x < e.minX) {
            e.x = e.minX;
            e.vx = Math.abs(e.vx);
          }
          if (e.x > e.maxX) {
            e.x = e.maxX;
            e.vx = -Math.abs(e.vx);
          }
          e.facing = Math.abs(dx) < 220 ? (dx >= 0 ? 1 : -1) : e.vx >= 0 ? 1 : -1;
          if (e.enraged && near && Math.abs(dx) < 185 && --e.cd <= 0) {
            e.state = 1;
            e.timer = 17;
            e.dir = Math.sign(dx) || 1;
          }
        } else if (e.state === 1) {
          if (--e.timer <= 0) {
            e.state = 2;
            e.timer = 18;
          }
        } else {
          e.x = Math.max(e.minX, Math.min(e.maxX, e.x + e.dir * 6.4));
          if (--e.timer <= 0) {
            e.state = 0;
            e.cd = 76;
          }
        }
      } else {
        // Ground chargers: phone, mirror, rage, leech
        if (e.state === 0) {
          e.x += e.vx * (e.enraged ? 1.6 : 1);
          if (e.x < e.minX) {
            e.x = e.minX;
            e.vx = Math.abs(e.vx);
          }
          if (e.x > e.maxX) {
            e.x = e.maxX;
            e.vx = -Math.abs(e.vx);
          }
          e.facing = e.vx >= 0 ? 1 : -1;
          if (--e.cd <= 0 && near) {
            e.state = 1;
            e.timer = e.kind === 'rage' || e.kind === 'mirror' || e.kind === 'leech' ? 18 : 26;
            e.dir = Math.sign(dx) || 1;
          }
        } else if (e.state === 1) {
          if (--e.timer <= 0) {
            e.state = 2;
            e.timer = e.kind === 'leech' ? 32 : 28;
            if (e.kind === 'mirror' || e.kind === 'leech') {
              this.spawnParticles(
                e.x + e.w / 2,
                e.y + e.h / 2,
                e.kind === 'leech' ? '#a855f7' : '#e879f9',
                8,
                3
              );
            }
          }
        } else {
          const dashSpeed =
            (e.kind === 'leech' ? 8.4 : e.kind === 'mirror' ? 8.0 : e.kind === 'rage' ? 7.6 : 6.1) *
            (e.enraged ? 1.22 : 1);
          e.x = Math.max(e.minX, Math.min(e.maxX, e.x + e.dir * dashSpeed));
          if (e.kind === 'rage') {
            const hopProg = 1 - e.timer / 28;
            e.y = e.baseY - Math.sin(hopProg * Math.PI) * 26;
          }
          if (--e.timer <= 0) {
            e.y = e.baseY;
            if (e.kind === 'mirror' && e.enraged) {
              for (const vyOff of [-0.95, 0, 0.95]) {
                this.projectiles.push({
                  x: e.x + e.w / 2,
                  y: e.y + e.h / 2,
                  w: 14,
                  h: 14,
                  vx: (Math.sign(dx) || e.dir) * 5.2,
                  vy: vyOff,
                  kind: 'beam',
                  life: 115,
                });
              }
            } else if (e.kind === 'rage' && e.enraged) {
              this.projectiles.push({
                x: e.x + e.w / 2,
                y: e.y + e.h / 2,
                w: 14,
                h: 14,
                vx: (Math.sign(dx) || e.dir) * 5.2,
                vy: -0.4,
                kind: 'ember_orb',
                life: 115,
              });
            }
            e.state = 0;
            e.cd = e.enraged ? 46 : 62;
          }
        }
      }

      if (overlaps(p, e)) {
        if (p.vy > 1 && p.y + p.h - e.y < 24) {
          this.damageEnemy(e, upgStats.stompDamage, false);
          p.vy = -9.5;
        } else {
          this.damagePlayer();
        }
      }
    }

    // Loyal Fairy ("Ada") update: Chain Lightning + Healing Aura + Protective Nova + Astral Orbs + Blessing
    if (!this.ally.gone) {
      this.ally.x += (p.x - 40 * p.facing - this.ally.x) * 0.085;
      this.ally.y = p.y - 16 + Math.sin(this.frame / 15) * 6;
      if (this.frame % 6 === 0) {
        this.spawnParticles(
          this.ally.x + 8 + (Math.random() - 0.5) * 10,
          this.ally.y + 10 + (Math.random() - 0.5) * 8,
          this.ally.empowered || p.phase2 ? '#fde047' : '#6ee7b7',
          1,
          1.3
        );
      }
      if (this.ally.zapTimer > 0) this.ally.zapTimer--;
      if (this.ally.healTimer > 0) this.ally.healTimer--;
      if (this.ally.novaTimer > 0) this.ally.novaTimer--;
      this.ally.zapCd--;

      if (this.ally.zapCd <= 0) {
        this.ally.chainTarget = null;
        let bestEnemy: Enemy | null = null;
        let bestDist = 275;
        for (const e of this.enemies) {
          const dist = Math.hypot(e.x - p.x, e.y - p.y);
          if (dist < bestDist) {
            bestDist = dist;
            bestEnemy = e;
          }
        }
        if (bestEnemy) {
          this.ally.target = { x: bestEnemy.x + bestEnemy.w / 2, y: bestEnemy.y + bestEnemy.h / 2 };
          this.ally.zapTimer = 14;
          this.ally.zapCd = this.ally.empowered
            ? Math.max(85, Math.round(upgStats.allyZapCd * 0.72))
            : upgStats.allyZapCd;
          this.sound.playAllyZap();
          this.spawnParticles(
            this.ally.x + 8,
            this.ally.y + 8,
            this.ally.empowered ? '#fde047' : '#67e8f9',
            5,
            2.4
          );

          let chainEnemy: Enemy | null = null;
          if (upgStats.allyChainCount > 0 || this.ally.empowered) {
            let bestChainDist = 210;
            for (const cand of this.enemies) {
              if (cand === bestEnemy) continue;
              const cDist = Math.hypot(cand.x - bestEnemy.x, cand.y - bestEnemy.y);
              if (cDist < bestChainDist) {
                bestChainDist = cDist;
                chainEnemy = cand;
              }
            }
          }

          this.damageEnemy(bestEnemy, upgStats.allyDamage, false);
          if (chainEnemy) {
            this.ally.chainTarget = {
              x: chainEnemy.x + chainEnemy.w / 2,
              y: chainEnemy.y + chainEnemy.h / 2,
            };
            this.damageEnemy(chainEnemy, Math.max(1, upgStats.allyDamage - 1), false);
            this.spawnParticles(this.ally.chainTarget.x, this.ally.chainTarget.y, '#34d399', 8, 3);
          }
        } else if (
          this.miniBoss &&
          this.miniBoss.phaseTransformTimer <= 0 &&
          Math.abs(this.miniBoss.x + this.miniBoss.w * 0.5 - p.x) < 360
        ) {
          this.ally.target = {
            x: this.miniBoss.x + this.miniBoss.w * 0.5,
            y: this.miniBoss.y + this.miniBoss.h * 0.5,
          };
          this.ally.zapTimer = 14;
          this.ally.zapCd = this.ally.empowered
            ? Math.max(95, Math.round(upgStats.allyZapCd * 0.72))
            : upgStats.allyZapCd;
          this.sound.playAllyZap();
          this.damageMiniBoss(
            this.ally.empowered ? Math.max(2, upgStats.allyDamage) : upgStats.allyDamage >= 3 ? 2 : 1
          );
        } else if (
          this.boss &&
          this.boss.introTimer <= 0 &&
          this.boss.phaseTransformTimer <= 0 &&
          Math.abs(this.boss.x + 60 - p.x) < 350
        ) {
          this.ally.target = { x: this.boss.x + 60, y: this.boss.y + 80 };
          this.ally.zapTimer = 14;
          this.ally.zapCd = this.ally.empowered
            ? Math.max(95, Math.round(upgStats.allyZapCd * 0.72))
            : upgStats.allyZapCd;
          this.sound.playAllyZap();
          this.damageBoss(
            this.ally.empowered ? Math.max(2, upgStats.allyDamage) : upgStats.allyDamage >= 3 ? 2 : 1
          );
        } else {
          this.ally.zapCd = 30;
        }
      }

      // Fairy Healing Aura
      const effectiveHealCd =
        upgStats.allyHealCd > 0 ? upgStats.allyHealCd : this.ally.empowered ? 720 : 0;
      if (effectiveHealCd > 0) {
        this.ally.healCd--;
        if (this.ally.healCd <= 0) {
          const needsHeal = p.hp < p.maxHp;
          const needsDiscipline =
            (this.upgrades.ally_heal >= 2 || this.ally.empowered) &&
            !p.shield &&
            p.safeFrames < upgStats.shieldSafeFramesRequired * 0.75;
          if (needsHeal || needsDiscipline) {
            this.ally.healCd = effectiveHealCd;
            this.ally.healTimer = 24;
            this.sound.playFairyHeal();
            if (needsHeal) {
              p.hp = Math.min(p.maxHp, p.hp + 1);
              this.addPopup(p.x + 13, p.y - 20, '+1 ♥ HADA', '#4ade80', 14);
            }
            if (needsDiscipline) {
              p.safeFrames = Math.min(upgStats.shieldSafeFramesRequired, p.safeFrames + 260);
              if (!needsHeal) {
                this.addPopup(p.x + 13, p.y - 20, '+CALMA HADA', '#67e8f9', 13);
              }
            }
            this.spawnParticles(p.x + p.w / 2, p.y + p.h / 2, '#4ade80', 14, 3.5);
            this.hudDirty = true;
          } else {
            this.ally.healCd = 45;
          }
        }
      }

      // Fairy Protective Nova
      const effectiveNovaCd =
        upgStats.allyNovaCd > 0 ? upgStats.allyNovaCd : this.ally.empowered ? 480 : 0;
      const effectiveNovaRadius =
        upgStats.allyNovaRadius > 0 ? upgStats.allyNovaRadius : this.ally.empowered ? 165 : 0;
      if (effectiveNovaCd > 0) {
        this.ally.novaCd--;
        if (this.ally.novaCd <= 0) {
          const ax = this.ally.x + 8;
          const ay = this.ally.y + 8;
          let dangerNear = false;
          for (const e of this.enemies) {
            if (Math.hypot(e.x + e.w * 0.5 - ax, e.y + e.h * 0.5 - ay) < effectiveNovaRadius) {
              dangerNear = true;
              break;
            }
          }
          if (
            !dangerNear &&
            this.miniBoss &&
            Math.hypot(this.miniBoss.x + this.miniBoss.w * 0.5 - ax, this.miniBoss.y + this.miniBoss.h * 0.5 - ay) <
              effectiveNovaRadius + 30
          ) {
            dangerNear = true;
          }
          if (!dangerNear) {
            for (const pr of this.projectiles) {
              if (!pr.fromPlayer && Math.hypot(pr.x - ax, pr.y - ay) < effectiveNovaRadius) {
                dangerNear = true;
                break;
              }
            }
          }
          if (dangerNear) {
            this.ally.novaCd = effectiveNovaCd;
            this.ally.novaTimer = 20;
            this.sound.playFairyNova();
            this.spawnParticles(ax, ay, '#a7f3d0', 18, 4.4);
            this.addPopup(ax, ay - 16, '¡DESTELLO DEL HADA!', '#a7f3d0', 14);

            for (let pi = this.projectiles.length - 1; pi >= 0; pi--) {
              const pr = this.projectiles[pi];
              if (
                !pr.fromPlayer &&
                pr.kind !== 'whisper' &&
                Math.hypot(pr.x - ax, pr.y - ay) <= effectiveNovaRadius + 30
              ) {
                this.spawnParticles(pr.x, pr.y, '#6ee7b7', 5, 2.2);
                this.projectiles.splice(pi, 1);
              }
            }
            for (let ei = this.enemies.length - 1; ei >= 0; ei--) {
              const e = this.enemies[ei];
              if (Math.hypot(e.x + e.w * 0.5 - ax, e.y + e.h * 0.5 - ay) <= effectiveNovaRadius) {
                e.stun = 115;
                e.state = 0;
                this.damageEnemy(e, 1, false);
              }
            }
            if (
              this.miniBoss &&
              Math.hypot(this.miniBoss.x + this.miniBoss.w * 0.5 - ax, this.miniBoss.y + this.miniBoss.h * 0.5 - ay) <=
                effectiveNovaRadius + 35
            ) {
              this.miniBoss.stun = Math.max(this.miniBoss.stun, 45);
              this.damageMiniBoss(1);
            }
          } else {
            this.ally.novaCd = 25;
          }
        }
      }

      // Fairy Astral Orbs (ally_orb)
      if (upgStats.allyOrbCd > 0) {
        this.allyOrbCd--;
        if (this.allyOrbCd <= 0) {
          const ax = this.ally.x + 8;
          const ay = this.ally.y + 8;
          let targetX: number | null = null;
          let targetY: number | null = null;
          let bestDist = 420;
          for (const e of this.enemies) {
            const d = Math.hypot(e.x + e.w * 0.5 - ax, e.y + e.h * 0.5 - ay);
            if (d < bestDist) {
              bestDist = d;
              targetX = e.x + e.w * 0.5;
              targetY = e.y + e.h * 0.5;
            }
          }
          if (targetX === null && this.miniBoss && this.miniBoss.phaseTransformTimer <= 0) {
            const d = Math.hypot(this.miniBoss.x + this.miniBoss.w * 0.5 - ax, this.miniBoss.y + this.miniBoss.h * 0.5 - ay);
            if (d < 460) {
              targetX = this.miniBoss.x + this.miniBoss.w * 0.5;
              targetY = this.miniBoss.y + this.miniBoss.h * 0.5;
            }
          }
          if (targetX === null && this.boss && this.boss.introTimer <= 0 && this.boss.phaseTransformTimer <= 0) {
            const d = Math.hypot(this.boss.x + 60 - ax, this.boss.y + 80 - ay);
            if (d < 480) {
              targetX = this.boss.x + 60;
              targetY = this.boss.y + 80;
            }
          }
          if (targetX !== null && targetY !== null) {
            this.allyOrbCd = upgStats.allyOrbCd;
            const dist = Math.max(1, Math.hypot(targetX - ax, targetY - ay));
            const dirX = (targetX - ax) / dist;
            const dirY = (targetY - ay) / dist;
            this.sound.playAllyZap();
            for (let oi = 0; oi < upgStats.allyOrbCount; oi++) {
              const spread = (oi - (upgStats.allyOrbCount - 1) * 0.5) * 0.9;
              this.projectiles.push({
                x: ax - 8,
                y: ay - 8,
                w: 18,
                h: 18,
                vx: dirX * 8.4,
                vy: dirY * 8.4 + spread,
                kind: 'sword_beam',
                life: 62,
                fromPlayer: true,
                damage: 2 + upgStats.allyOrbCount,
                pierce: 2,
              });
            }
            this.spawnParticles(ax, ay, '#38bdf8', 8, 3.2);
          } else {
            this.allyOrbCd = 25;
          }
        }
      }

      // Fairy Light Blessing (ally_blessing)
      if (upgStats.allyBlessingShieldFrames > 0 && !p.shield) {
        this.allyBlessingCd--;
        if (this.allyBlessingCd <= 0) {
          this.allyBlessingCd = 180;
          p.safeFrames = Math.min(upgStats.shieldSafeFramesRequired, p.safeFrames + upgStats.allyBlessingShieldFrames);
          this.spawnParticles(p.x + p.w * 0.5, p.y + p.h * 0.5, '#67e8f9', 6, 2.2);
        }
      }
    }

    this.updateMiniBoss(upgStats);

    // Boss update (Epic 4-Phase Eclipse Battle, 600 HP)
    if (this.boss && this.screen === 'play') {
      const b = this.boss;
      if (b.hitFlash > 0) b.hitFlash--;

      if (b.introTimer > 0) {
        b.introTimer--;
        if (b.introTimer === 190) {
          this.shake = 7;
          this.sound.playLightning();
        } else if (b.introTimer === 95) {
          this.sound.playShieldReady();
          this.spawnParticles(b.x + 60, b.y + 50, '#ffffff', 16, 4.2);
        } else if (b.introTimer === 1) {
          this.bannerText = 'FASE I · EL VACÍO DESPIERTA|“Soy la sombra que encerraste. ¡Nadie vendrá por ti!”';
          this.bannerFrames = 140;
          this.emitHud();
        }
        if (this.frame % 4 === 0) {
          this.spawnParticles(
            b.x + 60 + (Math.random() - 0.5) * 90,
            b.y + 40 + Math.random() * 110,
            Math.random() < 0.45 ? '#e9d5ff' : '#a855f7',
            2,
            2.4
          );
        }
      } else if (b.phaseTransformTimer > 0) {
        b.phaseTransformTimer--;
        b.y = 220 + Math.sin(this.frame * 0.35) * 8;
        this.shake = Math.max(this.shake, 3);
        if (this.frame % 3 === 0) {
          const tColor =
            b.phase === 4
              ? '#fbbf24'
              : b.phase === 3
                ? '#38bdf8'
                : Math.random() < 0.5
                  ? '#fb7185'
                  : '#c084fc';
          this.spawnParticles(
            b.x + 60 + (Math.random() - 0.5) * 120,
            b.y + 30 + Math.random() * 130,
            tColor,
            3,
            4.5
          );
        }
        if (b.phaseTransformTimer === 1) {
          this.bannerText =
            b.phase === 4
              ? 'FASE IV · ECLIPSE SUPREMO|¡Corona abisal, 4 rayos, meteoros y triple haz destructor!'
              : b.phase === 3
                ? 'FASE III · TORMENTA DEL ABISMO|¡Despliega sus alas oscuras, lluvia de rayos y doble haz!'
                : 'FASE II · SOMBRAS DESATADAS|¡Libera a Ada con Humor (😂) y esquiva sus portales!';
          this.bannerFrames = 180;
          this.hudDirty = true;
        }
      } else {
        // Trigger Phase 2 (<= 450 HP), Phase 3 (<= 300 HP), Phase 4 (<= 150 HP)
        if (b.hp <= 450 && b.phase === 1) {
          b.phase = 2;
          b.phaseTransformTimer = 65;
          b.stun = 0;
          b.tendrilState = 0;
          b.tendrilTimer = 50;
          b.beamState = 0;
          b.beamTimer = 95;
          this.shake = 10;
          this.sound.playBossPhaseShift(2);
          this.sound.playVoidNova();
          this.spawnParticles(b.x + 60, b.y + 80, '#fb7185', 28, 5.6);
          this.spawnBossCalmLife();
          if (!b.summonedPhase2) {
            b.summonedPhase2 = true;
            this.enemies.push(
              makeEnemy('siren', 240, 310, 70, 440, this.levelIndex),
              makeEnemy('mirror', 680, 390, 440, 920, this.levelIndex)
            );
          }
          if (!b.ateAlly && !b.eatenOnce) {
            b.ateAlly = true;
            b.eatenOnce = true;
            this.ally.gone = true;
          }
          this.hudDirty = true;
        } else if (b.hp <= 300 && b.phase === 2) {
          b.phase = 3;
          b.phaseTransformTimer = 70;
          b.stun = 0;
          b.tendrilState = 0;
          b.tendrilTimer = 44;
          b.beamState = 0;
          b.beamTimer = 85;
          b.lightningCd = 58;
          this.shake = 12;
          this.sound.playBossPhaseShift(3);
          this.sound.playVoidNova();
          this.spawnParticles(b.x + 60, b.y + 80, '#38bdf8', 32, 6.0);
          this.spawnBossCalmLife();
          if (!b.summonedPhase3) {
            b.summonedPhase3 = true;
            this.enemies.push(
              makeEnemy('phantom', 280, 265, 90, 540, this.levelIndex),
              makeEnemy('storm', 620, 235, 360, 880, this.levelIndex),
              makeEnemy('glacier', 470, 290, 220, 740, this.levelIndex)
            );
          }
          this.hudDirty = true;
        } else if (b.hp <= 150 && b.phase === 3) {
          b.phase = 4;
          b.phaseTransformTimer = 75;
          b.stun = 0;
          b.tendrilState = 0;
          b.tendrilTimer = 36;
          b.beamState = 0;
          b.beamTimer = 72;
          b.lightningCd = 45;
          this.shake = 14;
          this.sound.playBossPhaseShift(4);
          this.sound.playVoidNova();
          this.spawnParticles(b.x + 60, b.y + 80, '#fbbf24', 36, 6.4);
          this.spawnBossCalmLife();
          if (!b.summonedPhase4) {
            b.summonedPhase4 = true;
            this.enemies.push(
              makeEnemy('rage', 230, 390, 70, 480, this.levelIndex),
              makeEnemy('leech', 720, 390, 490, 920, this.levelIndex),
              makeEnemy('colossus', 500, 390, 260, 760, this.levelIndex)
            );
          }
          this.hudDirty = true;
        } else if (b.stun > 0) {
          b.stun--;
          b.beamState = 0;
        } else {
          b.timer++;
          if (b.riftTimer > 0) b.riftTimer--;
          const phase = b.phase;
          const speed = phase === 4 ? 2.45 : phase === 3 ? 2.05 : phase === 2 ? 1.65 : 1.25;
          b.x += b.dir * speed;
          if (b.x < 430) b.dir = 1;
          if (b.x > 860) b.dir = -1;

          const fireRate = phase === 4 ? 28 : phase === 3 ? 38 : phase === 2 ? 50 : 72;
          if (b.timer % fireRate === 0) {
            const whispers =
              phase === 4
                ? ['“¡ECLIPSE ETERNO!”', '“¡TU LUZ SE EXTINGUE!”', '“¡NADIE QUEDARÁ EN PIE!”']
                : phase === 3
                  ? ['“¡LA TORMENTA CAE!”', '“¡SOY TU PROPIO MIEDO!”', '“¡SOLO EN LA OSCURIDAD!”']
                  : phase === 2
                    ? ['“¡Nadie te salvará!”', '“¡Ríndete al vacío!”', '“¡Nunca serás suficiente!”']
                    : ['“Nadie va a venir”', '“Estás solo”', '“Todos se van”'];
            const volleyIdx = Math.floor(b.timer / fireRate);
            const text = whispers[volleyIdx % whispers.length];
            const dirSign = Math.sign(p.x - (b.x + 40)) || -1;
            this.projectiles.push({
              x: b.x + (p.x < b.x ? 0 : b.w),
              y: Math.random() < 0.5 ? 356 : 284,
              w: 30,
              h: 24,
              vx: dirSign * (4.9 + phase * 0.55),
              vy: 0,
              text,
              kind: 'whisper',
              life: 240,
            });

            if (volleyIdx % 2 === 1 || phase >= 3) {
              this.projectiles.push({
                x: b.x + (p.x < b.x ? 0 : b.w),
                y: b.y + 68,
                w: 16,
                h: 16,
                vx: dirSign * (5.1 + phase * 0.42),
                vy: -1.15,
                kind: 'ember_orb',
                life: 165,
              });
            }

            if (phase === 1 && volleyIdx % 2 === 0) {
              this.projectiles.push({
                x: b.x + (p.x < b.x ? 0 : b.w),
                y: b.y + 72,
                w: 15,
                h: 15,
                vx: dirSign * 5.2,
                vy: 0.45,
                kind: 'void_beam',
                life: 160,
              });
            }

            if (phase >= 2) {
              this.projectiles.push({
                x: b.x + (p.x < b.x ? 0 : b.w),
                y: 256,
                w: 24,
                h: 20,
                vx: dirSign * (4.8 + phase * 0.38),
                vy: 1.35,
                kind: 'whisper',
                life: 200,
              });
              if (volleyIdx % 2 === 0 || phase >= 3) {
                const beamSpread =
                  phase === 4 ? [-2.2, -1.1, 0, 1.1, 2.2] : [-1.45, -0.45, 0.45, 1.45];
                for (const vyOff of beamSpread) {
                  this.projectiles.push({
                    x: b.x + (p.x < b.x ? 0 : b.w),
                    y: b.y + 72,
                    w: 16,
                    h: 16,
                    vx: dirSign * (5.3 + phase * 0.36),
                    vy: vyOff,
                    kind:
                      phase === 4 && Math.abs(vyOff) > 1.5
                        ? 'ember_orb'
                        : Math.abs(vyOff) < 0.6
                          ? 'void_beam'
                          : 'beam',
                    life: 170,
                  });
                }
              }
            }
          }

          // Phase 3 & 4 Abyssal Sky Lightning Strikes & Void Meteors
          if (phase >= 3) {
            b.lightningCd--;
            if (b.lightningCd <= 0) {
              b.lightningCd = phase === 4 ? 52 : 78;
              this.sound.playLightning();
              const count = phase === 4 ? 4 : 2;
              const offsets = [0, -135, 135, -245];
              for (let li = 0; li < count; li++) {
                const lx = Math.max(45, Math.min(920, p.x + p.w * 0.5 + offsets[li]));
                this.projectiles.push({
                  x: lx - 8,
                  y: 45,
                  w: 16,
                  h: 36,
                  vx: 0,
                  vy: 10.6,
                  kind: 'lightning',
                  life: 48,
                });
              }
              if (phase === 4) {
                this.projectiles.push(
                  {
                    x: Math.max(60, p.x - 105),
                    y: 40,
                    w: 16,
                    h: 16,
                    vx: 1.9,
                    vy: 5.6,
                    kind: 'ember_orb',
                    life: 95,
                  },
                  {
                    x: Math.max(60, Math.min(910, p.x + 8)),
                    y: 35,
                    w: 16,
                    h: 16,
                    vx: 0,
                    vy: 5.8,
                    kind: 'ember_orb',
                    life: 95,
                  },
                  {
                    x: Math.min(910, p.x + 115),
                    y: 40,
                    w: 16,
                    h: 16,
                    vx: -1.9,
                    vy: 5.6,
                    kind: 'ember_orb',
                    life: 95,
                  }
                );
              }
            }
          }

          // Phase 2/3/4 Shadow Rift Teleport + 6-way Void Nova Burst on Arrival
          if (phase >= 2) {
            b.riftCd--;
            if (b.riftCd <= 0) {
              b.riftCd = phase === 4 ? 105 : phase === 3 ? 135 : 170;
              b.riftTimer = 24;
              this.spawnParticles(b.x + 60, b.y + 80, phase === 4 ? '#fbbf24' : '#fb7185', 18, 4.4);
              const targetX = p.x > 640 ? 450 : 820;
              b.x = Math.abs(targetX - p.x) < 160 ? (b.x > 640 ? 450 : 820) : targetX;
              b.dir = p.x < b.x ? -1 : 1;
              this.sound.playVoidNova();
              this.spawnParticles(b.x + 60, b.y + 80, '#f0abfc', 18, 4.6);
              const cx = b.x + 60;
              const cy = b.y + 72;
              const vySpread = phase >= 3 ? [-1.5, 0, 1.3] : [-1.2, 0.8];
              for (const vxSign of [-1, 1]) {
                for (const vyVal of vySpread) {
                  this.projectiles.push({
                    x: cx,
                    y: cy,
                    w: 15,
                    h: 15,
                    vx: vxSign * 5.1,
                    vy: vyVal,
                    kind: 'void_beam',
                    life: 135,
                  });
                }
              }
            }
          }

          // Telegraphed Horizontal Arena Void Beam (Dual in Phase 3, Triple in Phase 4)
          b.beamTimer--;
          if (b.beamState === 0) {
            if (b.beamTimer <= 0) {
              b.beamState = 1;
              b.beamTimer = phase === 4 ? 28 : phase === 3 ? 33 : phase === 2 ? 36 : 42;
              b.beamY = Math.random() < 0.58 ? 344 : 276;
              b.beamY2 = b.beamY === 344 ? 268 : 344;
              this.addPopup(
                p.x + 13,
                p.y - 36,
                phase === 4 ? '¡TRIPLE RAYO ABISAL!' : phase >= 3 ? '¡RAYOS DOBLES!' : '¡RAYO DEL VACÍO!',
                phase === 4 ? '#fbbf24' : '#fb7185',
                14
              );
            }
          } else if (b.beamState === 1) {
            if (b.beamTimer <= 0) {
              b.beamState = 2;
              b.beamTimer = 24;
              this.shake = 7;
              this.sound.playBossBeam();
            }
          } else {
            if (overlaps(p, { x: 0, y: b.beamY - 12, w: 1000, h: 24 })) {
              this.damagePlayer();
            }
            if (phase >= 3 && overlaps(p, { x: 0, y: b.beamY2 - 12, w: 1000, h: 24 })) {
              this.damagePlayer();
            }
            if (phase === 4 && overlaps(p, { x: 0, y: 210 - 12, w: 1000, h: 24 })) {
              this.damagePlayer();
            }
            if (b.beamTimer <= 0) {
              b.beamState = 0;
              b.beamTimer = phase === 4 ? 78 : phase === 3 ? 96 : phase === 2 ? 116 : 145;
            }
          }

          if (b.tendrilState === 0) {
            b.tendrilTimer--;
            if (b.tendrilTimer <= 0) {
              b.tendrilState = 1;
              b.tendrilCountdown = phase >= 3 ? 28 : 34;
              b.tendrilX = Math.max(40, Math.min(910, p.x - 10));
              b.tendrilX2 = Math.max(40, Math.min(910, p.x + 140 > 900 ? p.x - 150 : p.x + 140));
            }
          } else if (b.tendrilState === 1) {
            b.tendrilCountdown--;
            if (b.tendrilCountdown <= 0) {
              b.tendrilState = 2;
              b.tendrilCountdown = 26;
              this.shake = 6;
              if (phase >= 3) {
                this.projectiles.push(
                  {
                    x: b.tendrilX,
                    y: 374,
                    w: 22,
                    h: 14,
                    vx: -5.1,
                    vy: 0,
                    kind: 'shockwave',
                    life: 52,
                  },
                  {
                    x: b.tendrilX + 18,
                    y: 374,
                    w: 22,
                    h: 14,
                    vx: 5.1,
                    vy: 0,
                    kind: 'shockwave',
                    life: 52,
                  }
                );
              }
            }
          } else {
            b.tendrilCountdown--;
            const tendrilXs =
              phase >= 4
                ? [
                    b.tendrilX,
                    b.tendrilX2,
                    Math.max(40, Math.min(910, (b.tendrilX + b.tendrilX2) * 0.5)),
                  ]
                : phase >= 2
                  ? [b.tendrilX, b.tendrilX2]
                  : [b.tendrilX];
            for (const tx of tendrilXs) {
              if (overlaps(p, { x: tx + 4, y: 245, w: 40, h: 145 })) {
                this.damagePlayer();
              }
            }
            if (b.tendrilCountdown <= 0) {
              b.tendrilState = 0;
              b.tendrilTimer = phase === 4 ? 48 : phase === 3 ? 64 : phase === 2 ? 82 : 110;
            }
          }
        }

        b.y = 228 + Math.sin(this.frame / Math.max(20, 44 - b.phase * 6)) * 18;

        // Periodic life heart appearance boost during final boss battle
        if (this.frame % 60 === 0 && Math.random() < 0.04) {
          this.spawnBossCalmLife();
        }

        if (overlaps(p, b)) {
          if (p.vy > 1 && p.y + p.h - b.y < 32) {
            this.damageBoss(2);
            p.vy = -11;
          } else {
            this.damagePlayer();
          }
        }
      }
    }

    // Projectiles update (reverse loop avoids array spread allocations)
    for (let pi = this.projectiles.length - 1; pi >= 0; pi--) {
      const proj = this.projectiles[pi];
      if (!proj) continue;
      proj.x += proj.vx;
      proj.y += proj.vy;
      proj.life--;

      if (proj.kind === 'arrow' && this.frame % 2 === 0) {
        this.spawnParticles(proj.x + proj.w * 0.5, proj.y + proj.h * 0.5, '#fde047', 1, 0.8);
      } else if (proj.kind === 'hero_wave' && this.frame % 2 === 0) {
        this.spawnParticles(proj.x + proj.w * 0.5, proj.y + proj.h * 0.5, '#c084fc', 2, 1.2);
      }

      if (proj.fromPlayer) {
        let hit = false;
        let phoenixImpactPos: { x: number; y: number } | null = null;
        let hitSet = this.projHitEnemies.get(proj);
        for (let ei = this.enemies.length - 1; ei >= 0; ei--) {
          const e = this.enemies[ei];
          if (hitSet?.has(e)) continue;
          if (overlaps(proj, e)) {
            if (!hitSet) {
              hitSet = new Set<Enemy>();
              this.projHitEnemies.set(proj, hitSet);
            }
            hitSet.add(e);
            this.damageEnemy(e, proj.damage ?? 2, false);
            if (proj.kind === 'arrow' && upgStats.phoenixBowLv > 0 && !phoenixImpactPos) {
              phoenixImpactPos = { x: proj.x + proj.w * 0.5, y: proj.y + proj.h * 0.5 };
            }
            const left = (proj.pierce ?? 1) - 1;
            proj.pierce = left;
            if (left <= 0) {
              hit = true;
              break;
            }
          }
        }
        if (
          !hit &&
          this.miniBoss &&
          !this.projHitMiniBoss.has(proj) &&
          overlaps(proj, this.miniBoss)
        ) {
          this.projHitMiniBoss.add(proj);
          this.damageMiniBoss(Math.max(2, Math.ceil((proj.damage ?? 2) * 0.85)));
          if (proj.kind === 'arrow' && upgStats.phoenixBowLv > 0 && !phoenixImpactPos) {
            phoenixImpactPos = { x: proj.x + proj.w * 0.5, y: proj.y + proj.h * 0.5 };
          }
          const left = (proj.pierce ?? 1) - 1;
          proj.pierce = left;
          if (left <= 0) hit = true;
        }
        if (!hit && this.boss && overlaps(proj, this.boss)) {
          this.damageBoss(Math.max(2, Math.ceil((proj.damage ?? 2) * 0.7)));
          if (proj.kind === 'arrow' && upgStats.phoenixBowLv > 0 && !phoenixImpactPos) {
            phoenixImpactPos = { x: proj.x + proj.w * 0.5, y: proj.y + proj.h * 0.5 };
          }
          hit = true;
        }
        if (phoenixImpactPos && upgStats.phoenixBowLv > 0) {
          this.spawnParticles(phoenixImpactPos.x, phoenixImpactPos.y, '#f97316', 12, 4.2);
          for (let ei = this.enemies.length - 1; ei >= 0; ei--) {
            const e = this.enemies[ei];
            if (hitSet?.has(e)) continue;
            if (
              Math.hypot(e.x + e.w * 0.5 - phoenixImpactPos.x, e.y + e.h * 0.5 - phoenixImpactPos.y) <=
              64
            ) {
              this.damageEnemy(e, upgStats.phoenixBowLv, false);
            }
          }
        }
        // Arrows, hero waves and sword beams can also destroy enemy shots
        if (!hit) {
          for (let oi = this.projectiles.length - 1; oi >= 0; oi--) {
            const other = this.projectiles[oi];
            if (
              other &&
              !other.fromPlayer &&
              (other.kind === 'notif' ||
                other.kind === 'beam' ||
                other.kind === 'ice_shard' ||
                other.kind === 'gear' ||
                other.kind === 'ember_orb' ||
                other.kind === 'void_beam') &&
              overlaps(proj, other)
            ) {
              this.projectiles.splice(oi, 1);
              if (oi < pi) pi--;
              this.spawnParticles(other.x, other.y, '#fde047', 6, 2.5);
              hit = proj.kind === 'arrow' && (proj.pierce ?? 1) <= 1;
              break;
            }
          }
        }
        if (hit || proj.life <= 0 || proj.x < -80 || proj.x > this.actualLength + 80) {
          const idx = this.projectiles.indexOf(proj);
          if (idx !== -1) this.projectiles.splice(idx, 1);
        }
      } else {
        if (overlaps(p, proj)) {
          this.damagePlayer();
          const idx = this.projectiles.indexOf(proj);
          if (idx !== -1) this.projectiles.splice(idx, 1);
        } else if (proj.life <= 0 || proj.x < -80 || proj.x > this.actualLength + 80) {
          const idx = this.projectiles.indexOf(proj);
          if (idx !== -1) this.projectiles.splice(idx, 1);
        }
      }
    }

    if (!level.isBoss && p.x > this.flagX) {
      this.completeLevel(false);
      return;
    }

    const targetCam = Math.max(0, Math.min(this.actualLength - GAME_WIDTH, p.x - GAME_WIDTH / 2));
    this.cam += (targetCam - this.cam) * 0.16;

    if (this.bannerFrames > 0) this.bannerFrames--;
    if (this.shake > 0) this.shake--;
  }

  private render(dtSeconds: number): void {
    const level = LEVELS[this.levelIndex] ?? LEVELS[0];
    const upgStats = computeUpgradeStats(this.upgrades);
    const activeBeat = this.storyActive ? this.storyQueue[this.storyStep] : undefined;
    this.threeRenderer.render(
      {
        level,
        actualLength: this.actualLength,
        cam: this.cam,
        frame: this.frame,
        shake: this.shake,
        platforms: this.platforms,
        hazards: this.hazards,
        enemies: this.enemies,
        collectibles: this.collectibles,
        checkpoint: this.checkpoint,
        flagX: this.flagX,
        player: this.player,
        ally: this.ally,
        boss: this.boss,
        miniBoss: this.miniBoss,
        projectiles: this.projectiles,
        particles: this.particles,
        popups: this.popups,
        solarBladeLv: upgStats.solarBladeLv,
        storyActive: this.storyActive,
        storyCameraTarget: activeBeat?.cameraTarget as StoryCameraTarget | undefined,
        storyHeroPose: activeBeat?.heroPose as StoryHeroPose | undefined,
        storySpeaker: activeBeat?.speaker as StorySpeaker | undefined,
        storyBossReveal: Boolean(activeBeat?.bossReveal),
      },
      dtSeconds
    );
  }

  private updateMiniBoss(upgStats: ReturnType<typeof computeUpgradeStats>): void {
    const mb = this.miniBoss;
    if (!mb || this.screen !== 'play') return;

    const p = this.player;
    if (mb.hitFlash > 0) mb.hitFlash--;

    const distToPlayer = Math.abs(mb.x + mb.w * 0.5 - (p.x + p.w * 0.5));
    if (!mb.activated && distToPlayer < 430) {
      mb.activated = true;
      this.bannerText = `MINIBOSS · ${mb.name}|${mb.subtitle}`;
      this.bannerFrames = 145;
      this.sound.playBossPhaseShift(1);
      this.hudDirty = true;
    }

    if (!mb.activated) {
      mb.y = mb.baseY + Math.sin(this.frame / 20) * 6;
      return;
    }

    if (mb.phaseTransformTimer > 0) {
      mb.phaseTransformTimer--;
      mb.y = mb.baseY + Math.sin(this.frame * 0.35) * 6;
      if (this.frame % 4 === 0) {
        const tCol = mb.phase === 4 ? '#fbbf24' : mb.phase === 3 ? '#38bdf8' : '#fb7185';
        this.spawnParticles(mb.x + mb.w * 0.5, mb.y + mb.h * 0.5, tCol, 4, 4);
      }
      if (mb.phaseTransformTimer === 1) {
        const phaseLabel =
          mb.phase === 4 ? 'FASE IV' : mb.phase === 3 ? 'FASE III' : 'FASE II';
        this.bannerText = `${mb.name} · ${phaseLabel}|¡Desata su furia dimensional!`;
        this.bannerFrames = 130;
        this.hudDirty = true;
      }
      return;
    }

    const p2Hp = Math.round(mb.maxHp * 0.75);
    const p3Hp = Math.round(mb.maxHp * 0.5);
    const p4Hp = Math.round(mb.maxHp * 0.25);

    if (mb.hp <= p2Hp && mb.phase === 1) {
      mb.phase = 2;
      mb.phaseTransformTimer = 50;
      mb.stun = 0;
      mb.attackState = 0;
      this.shake = 7;
      this.sound.playBossPhaseShift(2);
      this.spawnParticles(mb.x + mb.w * 0.5, mb.y + mb.h * 0.5, '#fb7185', 22, 4.6);
      this.hudDirty = true;
      return;
    } else if (mb.hp <= p3Hp && mb.phase === 2) {
      mb.phase = 3;
      mb.phaseTransformTimer = 50;
      mb.stun = 0;
      mb.attackState = 0;
      mb.lightningCd = 75;
      this.shake = 8;
      this.sound.playBossPhaseShift(3);
      this.spawnParticles(mb.x + mb.w * 0.5, mb.y + mb.h * 0.5, '#38bdf8', 24, 5);
      this.hudDirty = true;
      return;
    } else if (mb.hp <= p4Hp && mb.phase === 3) {
      mb.phase = 4;
      mb.phaseTransformTimer = 55;
      mb.stun = 0;
      mb.attackState = 0;
      mb.lightningCd = 55;
      this.shake = 10;
      this.sound.playBossPhaseShift(4);
      this.spawnParticles(mb.x + mb.w * 0.5, mb.y + mb.h * 0.5, '#fbbf24', 28, 5.4);
      if (!mb.summonedPhase4) {
        mb.summonedPhase4 = true;
        const minionKind =
          mb.kind === 'abyss_warden'
            ? 'phantom'
            : mb.kind === 'prism_seraph'
              ? 'siren'
              : 'rage';
        const sx = Math.max(mb.minX, Math.min(mb.maxX, mb.x + (p.x < mb.x ? 90 : -90)));
        this.enemies.push(makeEnemy(minionKind, sx, mb.baseY, mb.minX, mb.maxX, this.levelIndex));
      }
      this.hudDirty = true;
      return;
    }

    if (mb.stun > 0) {
      mb.stun--;
    } else {
      mb.timer++;
      if (mb.riftTimer > 0) mb.riftTimer--;
      const phase = mb.phase;
      const moveMult = 1 + (phase - 1) * 0.28;

      if (mb.attackState === 2 && mb.kind === 'magma_titan') {
        mb.x = Math.max(mb.minX, Math.min(mb.maxX, mb.x + mb.dir * (6.8 + phase * 0.6)));
        mb.attackTimer--;
        if (mb.attackTimer <= 0) {
          mb.attackState = 0;
          this.shake = 5;
          this.projectiles.push(
            {
              x: mb.x,
              y: mb.y + mb.h - 14,
              w: 22,
              h: 14,
              vx: -5.2,
              vy: 0,
              kind: 'shockwave',
              life: 62,
            },
            {
              x: mb.x + mb.w - 22,
              y: mb.y + mb.h - 14,
              w: 22,
              h: 14,
              vx: 5.2,
              vy: 0,
              kind: 'shockwave',
              life: 62,
            }
          );
          if (phase >= 3) {
            this.projectiles.push(
              {
                x: Math.max(mb.minX, p.x - 75),
                y: 50,
                w: 16,
                h: 16,
                vx: 0.9,
                vy: 5.2,
                kind: 'ember_orb',
                life: 90,
              },
              {
                x: Math.min(mb.maxX + mb.w, p.x + 85),
                y: 50,
                w: 16,
                h: 16,
                vx: -0.9,
                vy: 5.2,
                kind: 'ember_orb',
                life: 90,
              }
            );
          }
        }
      } else {
        mb.x += mb.vx * moveMult;
        if (mb.x < mb.minX) {
          mb.x = mb.minX;
          mb.vx = Math.abs(mb.vx);
        } else if (mb.x > mb.maxX) {
          mb.x = mb.maxX;
          mb.vx = -Math.abs(mb.vx);
        }
        mb.facing = p.x < mb.x + mb.w * 0.5 ? -1 : 1;
        mb.dir = mb.facing;

        if (mb.kind === 'prism_seraph') {
          mb.y = mb.baseY + Math.sin(this.frame / (19 - phase * 2)) * 18;
        } else if (mb.kind === 'abyss_warden') {
          mb.y = mb.baseY + Math.sin(this.frame / 22) * 8;
        } else {
          mb.y = mb.baseY;
        }

        // Primary Volley
        mb.cd--;
        if (mb.cd <= 0 && distToPlayer < 490) {
          const baseCd =
            mb.kind === 'prism_seraph'
              ? Math.max(38, 80 - phase * 12)
              : mb.kind === 'abyss_warden'
                ? Math.max(44, 86 - phase * 12)
                : Math.max(46, 90 - phase * 12);
          mb.cd = baseCd;

          const cx = mb.x + mb.w * 0.5;
          const cy = mb.y + mb.h * 0.45;
          const dist = Math.max(1, Math.hypot(p.x + p.w * 0.5 - cx, p.y + p.h * 0.5 - cy));
          const aimVx = ((p.x + p.w * 0.5 - cx) / dist) * (4.7 + phase * 0.38);
          const aimVy = ((p.y + p.h * 0.5 - cy) / dist) * (4.7 + phase * 0.38);

          if (mb.kind === 'abyss_warden') {
            const offsets = phase >= 4 ? [-1.6, -0.55, 0.55, 1.6] : phase >= 3 ? [-1.3, 0, 1.3] : phase === 2 ? [-0.85, 0.85] : [0];
            for (const off of offsets) {
              this.projectiles.push({
                x: cx - 7,
                y: cy - 7,
                w: 15,
                h: 15,
                vx: aimVx,
                vy: aimVy + off,
                kind: phase >= 3 && Math.abs(off) > 0.7 ? 'ice_shard' : 'void_beam',
                life: 145,
              });
            }
          } else if (mb.kind === 'prism_seraph') {
            const fan = phase === 4 ? [-2.1, -1.05, 0, 1.05, 2.1] : phase >= 2 ? [-1.25, 0, 1.25] : [-0.65, 0.65];
            for (const off of fan) {
              this.projectiles.push({
                x: cx - 8,
                y: cy - 8,
                w: 16,
                h: 16,
                vx: aimVx,
                vy: aimVy + off,
                kind: Math.abs(off) < 0.2 && phase >= 3 ? 'beam' : 'notif',
                life: 155,
              });
            }
          } else {
            // magma_titan: ember orbs + charge dash in phase 2+
            const spreads = phase >= 4 ? [-1.8, -0.8, 0, 0.8] : phase >= 3 ? [-1.5, -0.4, 0.6] : [-0.9, 0.2];
            for (const vyVal of spreads) {
              this.projectiles.push({
                x: cx - 8,
                y: cy - 8,
                w: 16,
                h: 16,
                vx: mb.facing * (4.8 + phase * 0.34),
                vy: vyVal,
                kind: 'ember_orb',
                life: 150,
              });
            }
            if (phase >= 2) {
              mb.attackState = 2;
              mb.attackTimer = 26;
              this.spawnParticles(cx, cy, '#f97316', 12, 3.8);
            }
          }
        }

        // Phase 2+ Rift Teleport (abyss_warden / prism_seraph)
        if (phase >= 2 && mb.kind !== 'magma_titan') {
          mb.riftCd--;
          if (mb.riftCd <= 0) {
            mb.riftCd = Math.max(110, 200 - phase * 24);
            mb.riftTimer = 20;
            this.spawnParticles(mb.x + mb.w * 0.5, mb.y + mb.h * 0.5, '#c084fc', 12, 3.6);
            const span = mb.maxX - mb.minX;
            const hop = mb.x < mb.minX + span * 0.5 ? mb.maxX - 30 : mb.minX + 30;
            mb.x = Math.max(mb.minX, Math.min(mb.maxX, hop));
            this.sound.playDash();
            this.spawnParticles(mb.x + mb.w * 0.5, mb.y + mb.h * 0.5, '#38bdf8', 12, 3.6);
          }
        }

        // Phase 3 & 4 Sky Lightning Strikes
        if (phase >= 3) {
          mb.lightningCd--;
          if (mb.lightningCd <= 0) {
            mb.lightningCd = phase === 4 ? 72 : 102;
            this.sound.playLightning();
            const count = phase === 4 && mb.kind === 'abyss_warden' ? 3 : phase === 4 ? 2 : 1;
            const offsets = [0, -105, 105];
            for (let li = 0; li < count; li++) {
              const lx = Math.max(
                mb.minX,
                Math.min(mb.maxX + mb.w, p.x + p.w * 0.5 + offsets[li])
              );
              this.projectiles.push({
                x: lx - 8,
                y: 55,
                w: 16,
                h: 36,
                vx: 0,
                vy: 9.6,
                kind: 'lightning',
                life: 48,
              });
            }
          }
        }
      }
    }

    if (overlaps(p, mb)) {
      if (p.vy > 1 && p.y + p.h - mb.y < 28) {
        this.damageMiniBoss(upgStats.stompDamage);
        p.vy = -10.5;
      } else {
        this.damagePlayer();
      }
    }
  }

  private emitHud(): void {
    const level = LEVELS[this.levelIndex] ?? LEVELS[0];
    const upgStats = computeUpgradeStats(this.upgrades);
    if (this.bannerText !== this.lastCachedBanner) {
      this.lastCachedBanner = this.bannerText;
      const sepIdx = this.bannerText.indexOf('|');
      if (sepIdx === -1) {
        this.cachedBannerTitle = this.bannerText;
        this.cachedBannerSubtitle = '';
      } else {
        this.cachedBannerTitle = this.bannerText.slice(0, sepIdx);
        this.cachedBannerSubtitle = this.bannerText.slice(sepIdx + 1);
      }
    }
    const showMiniBoss = Boolean(
      this.miniBoss &&
        (this.miniBoss.activated ||
          Math.abs(this.player.x - this.miniBoss.x) < 520)
    );
    const activeBeat = this.storyActive ? this.storyQueue[this.storyStep] : undefined;
    this.onStateChange({
      screen: this.screen,
      levelIndex: this.levelIndex,
      levelName: level.name,
      hp: this.player.hp,
      maxHp: this.player.maxHp,
      shield: this.player.shield,
      shieldProgress: this.player.shield
        ? 1
        : Math.min(1, this.player.safeFrames / upgStats.shieldSafeFramesRequired),
      humorReady: 1 - Math.max(0, this.player.humorCd) / this.player.humorMaxCd,
      slamReady: 1 - Math.max(0, this.player.slamCd) / Math.max(1, this.player.slamMaxCd),
      dashReady: this.player.dashCd <= 0 && this.player.dashTimer <= 0,
      dashCdRatio:
        this.player.dashTimer > 0
          ? 1
          : 1 - Math.max(0, this.player.dashCd) / Math.max(1, upgStats.dashCd),
      heroPower: Math.round(this.player.power),
      heroPhase2: this.player.phase2,
      heroPhase2Ratio: this.player.phase2
        ? Math.max(0, this.player.phase2Timer / Math.max(1, this.player.phase2MaxTimer))
        : 0,
      heroTransformActive: this.player.transformTimer > 0,
      extraLives: this.player.extraLives,
      maxExtraLives: this.player.maxExtraLives,
      heroReviveActive: this.player.reviveState !== 'none',
      hurtFlash: this.player.inv > 75,
      combo: this.combo,
      maxCombo: this.maxCombo,
      time: this.totalTime,
      levelTime: this.levelTime,
      checkpointActive: this.checkpointReached,
      enemiesDefeated: this.enemiesDefeated,
      damageTaken: this.damageTaken,
      lastStats: this.lastStats,
      bossHp: this.boss ? this.boss.hp : null,
      bossMaxHp: this.boss ? this.boss.maxHp : null,
      bossPhase: this.boss ? this.boss.phase : 1,
      miniBossHp: showMiniBoss && this.miniBoss ? this.miniBoss.hp : null,
      miniBossMaxHp: showMiniBoss && this.miniBoss ? this.miniBoss.maxHp : null,
      miniBossPhase: this.miniBoss ? this.miniBoss.phase : 1,
      miniBossName: showMiniBoss && this.miniBoss ? this.miniBoss.name : '',
      levelProgress: level.isBoss
        ? 1
        : Math.max(0, Math.min(1, this.player.x / Math.max(1, this.flagX))),
      allyGone: this.ally.gone,
      allyHealUnlocked: upgStats.allyHealCd > 0,
      allyNovaUnlocked: upgStats.allyNovaCd > 0,
      allyEmpowered: this.ally.empowered,
      arrows: this.player.arrows,
      maxArrows: this.player.maxArrows,
      essence: this.essence,
      runEssenceEarned: this.runEssenceEarned,
      biomeName: this.currentBiomeName,
      biomeWeatherLabel: this.currentBiomeWeatherLabel,
      bannerTitle: this.cachedBannerTitle,
      bannerSubtitle: this.cachedBannerSubtitle,
      bannerVisible: this.bannerFrames > 0,
      bossIntroActive: !this.storyActive && Boolean(this.boss && this.boss.introTimer > 0),
      storyActive: this.storyActive,
      storyIsVictoryEpilogue: this.storyIsVictoryEpilogue,
      storyChapterTitle: this.storyChapterTitle,
      storyOriginClue: this.storyOriginClue,
      storySpeaker: (activeBeat?.speaker ?? 'Narrador') as StorySpeaker,
      storyText: activeBeat?.text ?? '',
      storyStep: this.storyStep + 1,
      storyTotalSteps: this.storyQueue.length,
      storyMood: (activeBeat?.mood ?? 'calm') as StoryMood,
      voiceEnabled: this.sound.isVoiceEnabled(),
      voiceLoading: this.sound.getVoiceLoading(),
      voiceError: this.sound.getVoiceError(),
      solarBladeLv: upgStats.solarBladeLv,
      multibowLv: upgStats.multibowLv,
      meteorSlamLv: this.upgrades.meteor_slam ?? 0,
      swiftStepLv: this.upgrades.swift_step ?? 0,
    });
  }

  private startLoop(): void {
    const tick = (now: number) => {
      if (typeof document !== 'undefined' && document.hidden) {
        this.lastTimestamp = now;
        this.rafId = this.threeRenderer.scheduleNextFrame(tick);
        return;
      }

      if (this.lastTimestamp === 0) this.lastTimestamp = now;
      const fixedStep = 1000 / 60;
      let dtMs = Math.min(now - this.lastTimestamp, 100);
      if (Math.abs(dtMs - fixedStep) < 1.25) {
        dtMs = fixedStep;
      }
      this.lastTimestamp = now;

      if (this.screen === 'play') {
        this.accumulator = Math.min(this.accumulator + dtMs, fixedStep * 4);
        if (this.storyActive) {
          while (this.accumulator >= fixedStep) {
            this.accumulator -= fixedStep;
            if (this.storyAdvanceCd > 0) this.storyAdvanceCd--;
            this.frame++;
          }
          this.render(Math.max(1 / 120, dtMs / 1000));
        } else {
          while (this.accumulator >= fixedStep) {
            this.accumulator -= fixedStep;
            this.update();
            this.frame++;
            this.hudSyncCounter++;
          }
          if (this.hudDirty || this.hudSyncCounter >= 15) {
            this.hudDirty = false;
            this.hudSyncCounter = 0;
            this.emitHud();
          }
          this.render(Math.max(1 / 120, dtMs / 1000));
        }
      } else {
        this.accumulator = 0;
        if (this.renderDirty) {
          this.renderDirty = false;
          this.render(1 / 60);
        }
      }

      this.rafId = this.threeRenderer.scheduleNextFrame(tick);
    };

    this.rafId = this.threeRenderer.scheduleNextFrame(tick);
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }

    this.keys[e.code] = true;
    if (this.screen === 'play') {
      this.blurActiveUiElement();
    }

    this.sound.unlock();

    if (e.repeat) return;

    if (this.screen === 'play' && this.storyActive) {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyJ' || e.code === 'KeyX') {
        this.advanceStoryBeat();
      } else if (e.code === 'Escape') {
        this.skipStory();
      }
      return;
    }

    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (this.screen === 'play' || this.screen === 'pause') {
        this.togglePause();
      }
      return;
    }

    if (this.screen === 'play') {
      if (e.code === 'KeyJ' || e.code === 'KeyX') {
        this.performAttack();
      } else if (e.code === 'KeyL' || e.code === 'KeyF') {
        this.performBowAttack();
      } else if (e.code === 'KeyK' || e.code === 'KeyZ') {
        this.performHumor();
      } else if (e.code === 'KeyE' || e.code === 'KeyU') {
        this.performMeteorSlam();
      } else if (e.code === 'KeyQ' || e.code === 'KeyV') {
        this.activateHeroPhase2();
      } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyC') {
        this.performDash();
      }
    } else if (e.code === 'Enter') {
      if (this.screen === 'title' || this.screen === 'win') {
        this.startNewGame(0);
      } else if (this.screen === 'level_clear') {
        this.advanceNextLevel();
      } else if (this.screen === 'over') {
        this.retryLevel(this.checkpointReached);
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys[e.code] = false;
  };

  private handleWindowBlur = (): void => {
    this.clearAllInputs();
  };

  private handleVisibilityChange = (): void => {
    if (document.hidden) {
      this.clearAllInputs();
      if (this.screen === 'play') {
        this.sound.stopMusic();
      }
    } else {
      this.lastTimestamp = 0;
      this.renderDirty = true;
      if (this.screen === 'play') {
        this.sound.startMusic(this.levelIndex);
      }
    }
  };

  private handleWindowResize = (): void => {
    this.renderDirty = true;
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);
    window.addEventListener('resize', this.handleWindowResize);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
  }

  public destroy(): void {
    this.threeRenderer.cancelScheduledFrame();
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.sound.setOnVoiceStateChange(null);
    this.sound.stopVoice();
    this.sound.stopMusic();
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
    window.removeEventListener('resize', this.handleWindowResize);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    this.threeRenderer.dispose();
    void this.container;
  }
}
