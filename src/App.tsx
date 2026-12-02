import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUp,
  BookOpen,
  ChevronRight,
  Flame,
  Gamepad2,
  Heart,
  Laugh,
  Layers,
  Mic,
  MicOff,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Save,
  ShoppingBag,
  Sparkles,
  Sword,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import epicGameCoverImg from './assets/images/epic_game_cover_1795798099055.jpg';
import { SaveSlotsModal } from './components/SaveSlotsModal';
import { UpgradeShopModal } from './components/UpgradeShopModal';
import { VirtualJoystick } from './components/VirtualJoystick';
import { SoundEngine } from './game/audio';
import { G2fangoEngine } from './game/engine';
import { LEVELS } from './game/levels';
import { LEVEL_STORIES } from './game/story';
import {
  HudSnapshot,
  LevelStats,
  RunSnapshot,
  SaveData,
  SaveStoreV2,
  StorySpeaker,
  UpgradeKey,
} from './game/types';
import { DEFAULT_UPGRADES, UPGRADE_CATALOG, getUpgradeCost } from './game/upgrades';

const LEGACY_STORAGE_KEY = 'g2fango_save_v1';
const STORAGE_KEY_V2 = 'g2fango_saves_v2';

function createDefaultSave(): SaveData {
  return {
    unlockedLevel: 0,
    bestTimes: {},
    bestRanks: {},
    totalBestRun: null,
    muted: false,
    essence: 45,
    upgrades: { ...DEFAULT_UPGRADES },
    seenStoryLevels: [],
    activeRun: null,
    lastSavedAt: null,
  };
}

function sanitizeSaveData(raw: Partial<SaveData> | null | undefined, mutedFallback = false): SaveData {
  if (!raw) return { ...createDefaultSave(), muted: mutedFallback };
  const activeRunRaw = raw.activeRun;
  const activeRun: RunSnapshot | null =
    activeRunRaw && Number.isFinite(activeRunRaw.levelIndex)
      ? {
          levelIndex: Math.min(LEVELS.length - 1, Math.max(0, Math.floor(activeRunRaw.levelIndex))),
          checkpointReached: Boolean(activeRunRaw.checkpointReached),
          checkpointX: Number.isFinite(activeRunRaw.checkpointX) ? activeRunRaw.checkpointX : 60,
          checkpointY: Number.isFinite(activeRunRaw.checkpointY) ? activeRunRaw.checkpointY : 300,
          hp: Number.isFinite(activeRunRaw.hp) ? Math.max(1, activeRunRaw.hp) : 6,
          arrows: Number.isFinite(activeRunRaw.arrows) ? Math.max(0, activeRunRaw.arrows) : 4,
          power: Number.isFinite(activeRunRaw.power) ? Math.min(100, Math.max(0, activeRunRaw.power)) : 0,
          extraLives:
            typeof activeRunRaw.extraLives === 'number' && Number.isFinite(activeRunRaw.extraLives)
              ? Math.max(0, activeRunRaw.extraLives)
              : undefined,
          totalTime: Number.isFinite(activeRunRaw.totalTime) ? Math.max(0, activeRunRaw.totalTime) : 0,
          savedAt: Number.isFinite(activeRunRaw.savedAt) ? activeRunRaw.savedAt : Date.now(),
        }
      : null;

  return {
    unlockedLevel:
      typeof raw.unlockedLevel === 'number' && Number.isFinite(raw.unlockedLevel)
        ? Math.min(LEVELS.length - 1, Math.max(0, Math.floor(raw.unlockedLevel)))
        : 0,
    bestTimes: raw.bestTimes ?? {},
    bestRanks: raw.bestRanks ?? {},
    totalBestRun:
      typeof raw.totalBestRun === 'number' && Number.isFinite(raw.totalBestRun)
        ? raw.totalBestRun
        : null,
    muted: typeof raw.muted === 'boolean' ? raw.muted : mutedFallback,
    essence:
      typeof raw.essence === 'number' && Number.isFinite(raw.essence)
        ? Math.max(0, raw.essence)
        : 45,
    upgrades: {
      ...DEFAULT_UPGRADES,
      ...(raw.upgrades ?? {}),
    },
    seenStoryLevels: Array.isArray(raw.seenStoryLevels)
      ? raw.seenStoryLevels.filter((n) => typeof n === 'number' && Number.isFinite(n))
      : [],
    activeRun,
    lastSavedAt:
      typeof raw.lastSavedAt === 'number' && Number.isFinite(raw.lastSavedAt)
        ? raw.lastSavedAt
        : null,
  };
}

function loadSaveStore(): SaveStoreV2 {
  try {
    const rawV2 = localStorage.getItem(STORAGE_KEY_V2);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as Partial<SaveStoreV2>;
      const activeSlotId: 1 | 2 | 3 =
        parsed.activeSlotId === 2 || parsed.activeSlotId === 3 ? parsed.activeSlotId : 1;
      const muted = Boolean(parsed.muted);
      return {
        activeSlotId,
        muted,
        slots: {
          1: sanitizeSaveData(parsed.slots?.[1], muted),
          2: sanitizeSaveData(parsed.slots?.[2], muted),
          3: sanitizeSaveData(parsed.slots?.[3], muted),
        },
      };
    }

    const rawLegacy = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (rawLegacy) {
      const parsedLegacy = JSON.parse(rawLegacy) as Partial<SaveData>;
      const migrated = sanitizeSaveData(parsedLegacy);
      const store: SaveStoreV2 = {
        activeSlotId: 1,
        muted: migrated.muted,
        slots: {
          1: { ...migrated, lastSavedAt: Date.now() },
          2: createDefaultSave(),
          3: createDefaultSave(),
        },
      };
      localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(store));
      return store;
    }
  } catch {
    // Ignore storage errors
  }
  return {
    activeSlotId: 1,
    muted: false,
    slots: {
      1: createDefaultSave(),
      2: createDefaultSave(),
      3: createDefaultSave(),
    },
  };
}

function formatSeconds(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${s.toFixed(1).padStart(4, '0')}`;
}

const RANK_ORDER: Record<'S' | 'A' | 'B', number> = { S: 3, A: 2, B: 1 };

function BowIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.1}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M5 4c6 2.5 9 6 9 8s-3 5.5-9 8" />
      <line x1="5" y1="4" x2="5" y2="20" />
      <line x1="3" y1="12" x2="20" y2="12" />
      <polyline points="16 8 20 12 16 16" />
    </svg>
  );
}

const SPEAKER_THEME: Record<StorySpeaker, { border: string; badge: string; accentText: string }> = {
  G2fango: {
    border: 'border-teal-400/70',
    badge: 'bg-teal-500/20 text-teal-100 border-teal-400/55',
    accentText: 'text-teal-300',
  },
  Ada: {
    border: 'border-amber-400/65',
    badge: 'bg-amber-500/20 text-amber-200 border-amber-400/50',
    accentText: 'text-amber-300',
  },
  'El Vacío': {
    border: 'border-purple-500/75',
    badge: 'bg-purple-600/25 text-purple-200 border-purple-400/50',
    accentText: 'text-purple-300',
  },
  Narrador: {
    border: 'border-slate-500/65',
    badge: 'bg-slate-700/50 text-slate-200 border-slate-500/50',
    accentText: 'text-slate-300',
  },
};

function renderSpeakerIcon(speaker: StorySpeaker) {
  if (speaker === 'G2fango') {
    return (
      <img
        src="/assets/aistudio/IMG_0592_80f3b036.jpeg"
        alt="G2fango"
        className="w-6 h-6 object-cover object-top rounded border border-teal-300/80 shrink-0"
      />
    );
  }
  if (speaker === 'Ada') {
    return (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M12 12C9 6 3 5 4 10C4.6 13 8.5 14 12 12ZM12 12C15 6 21 5 20 10C19.4 13 15.5 14 12 12Z"
          fill="#6ee7b7"
          fillOpacity="0.85"
          stroke="#fde047"
          strokeWidth="1.2"
        />
        <path
          d="M12 12.5C9.5 13.5 6.5 16.5 7.5 19C8.3 20.5 11 17 12 14.5C13 17 15.7 20.5 16.5 19C17.5 16.5 14.5 13.5 12 12.5Z"
          fill="#34d399"
          fillOpacity="0.8"
          stroke="#fde047"
          strokeWidth="1.1"
        />
        <circle cx="12" cy="12" r="2.2" fill="#fef08a" />
      </svg>
    );
  }
  if (speaker === 'El Vacío') {
    return (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M6 4L9 11L12 9L15 11L18 4L17 15L12 20L7 15L6 4Z"
          fill="#581c87"
          stroke="#c084fc"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <circle cx="9.5" cy="13.5" r="1.3" fill="#f472b6" />
        <circle cx="14.5" cy="13.5" r="1.3" fill="#f472b6" />
      </svg>
    );
  }
  return <BookOpen className="w-3.5 h-3.5 text-slate-300 shrink-0" aria-hidden="true" />;
}

interface AbilityButtonProps {
  label: string;
  title: string;
  keyCap: string;
  progress?: number; // 0..1 radial fill
  ringColor: string;
  active?: boolean;
  ready?: boolean;
  size?: 'sm' | 'md' | 'lg';
  badge?: string | number;
  baseClass: string;
  readyGlowClass: string;
  onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => void;
  onPointerUp?: (e: React.PointerEvent<HTMLButtonElement>) => void;
  onPointerCancel?: () => void;
  onLostPointerCapture?: () => void;
  children: React.ReactNode;
}

function AbilityButton({
  label,
  title,
  keyCap,
  progress = 1,
  ringColor,
  active = false,
  ready = true,
  size = 'md',
  badge,
  baseClass,
  readyGlowClass,
  onPointerDown,
  onPointerUp,
  onPointerCancel,
  onLostPointerCapture,
  children,
}: AbilityButtonProps) {
  const clamped = Math.max(0, Math.min(1, progress));
  const r = 20;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ * (1 - clamped);
  const dimClass =
    size === 'lg' ? 'w-14 h-14' : size === 'md' ? 'w-12 h-12' : 'w-12 h-12';

  return (
    <button
      type="button"
      aria-label={label}
      title={title}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onLostPointerCapture={onLostPointerCapture}
      className={`relative ${dimClass} rounded-full flex items-center justify-center transition-transform active:scale-90 cursor-pointer touch-none select-none border shadow-[inset_0_2px_4px_rgba(255,255,255,0.24),0_4px_12px_rgba(0,0,0,0.68)] ${
        active
          ? 'bg-gradient-to-br from-amber-300 to-yellow-400 text-slate-950 border-white shadow-[0_0_16px_rgba(251,191,36,0.6)]'
          : ready
            ? `${baseClass} ${readyGlowClass}`
            : 'bg-slate-950/90 text-slate-400 border-slate-700/80 opacity-65'
      }`}
    >
      <svg
        viewBox="0 0 46 46"
        className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
        aria-hidden="true"
      >
        <circle
          cx="23"
          cy="23"
          r={r}
          fill="none"
          stroke="rgba(15, 23, 42, 0.75)"
          strokeWidth="3"
        />
        <circle
          cx="23"
          cy="23"
          r={r}
          fill="none"
          stroke={active ? '#ffffff' : ringColor}
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={dashOffset}
        />
      </svg>

      <span className="relative z-10 flex items-center justify-center">{children}</span>

      <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 px-1.5 h-[14px] rounded bg-slate-950 border border-slate-700 text-[9px] font-mono-tabular font-bold text-slate-200 flex items-center justify-center pointer-events-none whitespace-nowrap">
        {keyCap}
      </span>

      {badge !== undefined && (
        <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-slate-950 text-amber-300 border border-amber-400/75 text-[9px] font-mono-tabular font-bold flex items-center justify-center pointer-events-none">
          {badge}
        </span>
      )}
    </button>
  );
}

export default function App() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<G2fangoEngine | null>(null);
  const soundRef = useRef<SoundEngine | null>(null);
  const saveNoticeTimerRef = useRef<number | null>(null);

  const [saveStore, setSaveStore] = useState<SaveStoreV2>(() => loadSaveStore());
  const saveData = saveStore.slots[saveStore.activeSlotId];
  const [selectedStartLevel, setSelectedStartLevel] = useState<number>(0);
  const [titlePanel, setTitlePanel] = useState<'main' | 'chapters' | 'controls'>('main');
  const [shopOpen, setShopOpen] = useState<boolean>(false);
  const [saveSlotsOpen, setSaveSlotsOpen] = useState<boolean>(false);
  const [saveNotice, setSaveNotice] = useState<boolean>(false);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [touchOverlayEnabled, setTouchOverlayEnabled] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? 'ontouchstart' in window || navigator.maxTouchPoints > 0
      : false
  );

  const [hud, setHud] = useState<HudSnapshot>({
    screen: 'title',
    levelIndex: 0,
    levelName: LEVELS[0].name,
    hp: 6,
    maxHp: 6,
    shield: false,
    shieldProgress: 0,
    humorReady: 1,
    slamReady: 1,
    dashReady: true,
    dashCdRatio: 1,
    heroPower: 0,
    heroPhase2: false,
    heroPhase2Ratio: 0,
    heroTransformActive: false,
    extraLives: 1,
    maxExtraLives: 1,
    heroReviveActive: false,
    hurtFlash: false,
    combo: 0,
    maxCombo: 0,
    time: 0,
    levelTime: 0,
    checkpointActive: false,
    enemiesDefeated: 0,
    damageTaken: 0,
    lastStats: null,
    bossHp: null,
    bossMaxHp: null,
    bossPhase: 1,
    miniBossHp: null,
    miniBossMaxHp: null,
    miniBossPhase: 1,
    miniBossName: '',
    levelProgress: 0,
    allyGone: false,
    allyHealUnlocked: false,
    allyNovaUnlocked: false,
    allyEmpowered: false,
    arrows: 4,
    maxArrows: 4,
    essence: saveData.essence,
    runEssenceEarned: 0,
    biomeName: LEVELS[0].biomes[0].name,
    biomeWeatherLabel: LEVELS[0].biomes[0].weatherLabel,
    bannerTitle: LEVELS[0].name,
    bannerSubtitle: LEVELS[0].subtitle,
    bannerVisible: false,
    bossIntroActive: false,
    storyActive: false,
    storyIsVictoryEpilogue: false,
    storyChapterTitle: '',
    storyOriginClue: '',
    storySpeaker: 'Narrador',
    storyText: '',
    storyStep: 0,
    storyTotalSteps: 0,
    storyMood: 'calm',
    voiceEnabled: true,
    voiceLoading: false,
    voiceError: null,
    solarBladeLv: 0,
    multibowLv: 0,
    meteorSlamLv: 0,
    swiftStepLv: 0,
  });

  const [revealedChars, setRevealedChars] = useState<number>(0);

  useEffect(() => {
    if (!hud.storyActive || !hud.storyText) {
      setRevealedChars(0);
      return;
    }
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setRevealedChars(hud.storyText.length);
      return;
    }
    setRevealedChars(0);
    const total = hud.storyText.length;
    const timer = window.setInterval(() => {
      setRevealedChars((prev) => {
        if (prev >= total) {
          window.clearInterval(timer);
          return prev;
        }
        return Math.min(total, prev + 2);
      });
    }, 24);
    return () => window.clearInterval(timer);
  }, [hud.storyActive, hud.storyStep, hud.storyText]);

  const persistStore = useCallback((updater: (prev: SaveStoreV2) => SaveStoreV2) => {
    setSaveStore((prev) => {
      const next = updater(prev);
      try {
        localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  }, []);

  const persistSave = useCallback(
    (updater: (prev: SaveData) => SaveData) => {
      persistStore((store) => {
        const slotId = store.activeSlotId;
        const updatedSlot = updater(store.slots[slotId]);
        return {
          ...store,
          slots: {
            ...store.slots,
            [slotId]: updatedSlot,
          },
        };
      });
    },
    [persistStore]
  );

  const flashSaveNotice = useCallback(() => {
    setSaveNotice(true);
    if (saveNoticeTimerRef.current !== null) {
      window.clearTimeout(saveNoticeTimerRef.current);
    }
    saveNoticeTimerRef.current = window.setTimeout(() => {
      setSaveNotice(false);
      saveNoticeTimerRef.current = null;
    }, 2400);
  }, []);

  const latestTimeRef = useRef(0);
  latestTimeRef.current = hud.time;
  const hudRef = useRef(hud);
  hudRef.current = hud;

  const handleCheckpointSave = useCallback(
    (run: RunSnapshot) => {
      persistSave((prev) => ({
        ...prev,
        activeRun: run,
        lastSavedAt: run.savedAt,
      }));
    },
    [persistSave]
  );

  const handleManualSave = useCallback(
    (targetSlotId?: 1 | 2 | 3) => {
      const currentHud = hudRef.current;
      let runSnap = engineRef.current?.exportRunState() ?? null;
      if (!runSnap && currentHud.screen === 'level_clear') {
        const nextLevelIdx = Math.min(LEVELS.length - 1, currentHud.levelIndex + 1);
        runSnap = {
          levelIndex: nextLevelIdx,
          checkpointReached: false,
          checkpointX: 60,
          checkpointY: 300,
          hp: currentHud.maxHp,
          arrows: currentHud.maxArrows,
          power: Math.round(currentHud.heroPower),
          extraLives: currentHud.extraLives,
          totalTime: currentHud.time,
          savedAt: Date.now(),
        };
      }
      if (!runSnap) return;

      persistStore((store) => {
        const slotId = targetSlotId ?? store.activeSlotId;
        const currentSlot = store.slots[store.activeSlotId];
        const targetSlot = store.slots[slotId];
        const mergedSeen = Array.from(
          new Set([...targetSlot.seenStoryLevels, ...currentSlot.seenStoryLevels])
        );
        return {
          ...store,
          activeSlotId: slotId,
          slots: {
            ...store.slots,
            [slotId]: {
              ...targetSlot,
              unlockedLevel: Math.max(targetSlot.unlockedLevel, runSnap.levelIndex),
              essence: currentSlot.essence,
              upgrades: { ...currentSlot.upgrades },
              seenStoryLevels: mergedSeen,
              activeRun: runSnap,
              lastSavedAt: runSnap.savedAt,
            },
          },
        };
      });
      flashSaveNotice();
    },
    [flashSaveNotice, persistStore]
  );

  const handleLevelComplete = useCallback(
    (levelIndex: number, stats: LevelStats, isFinalWin: boolean) => {
      const currentHud = hudRef.current;
      const now = Date.now();
      persistSave((prev) => {
        const prevTime = prev.bestTimes[levelIndex];
        const prevRank = prev.bestRanks[levelIndex];
        const nextTimes = {
          ...prev.bestTimes,
          [levelIndex]:
            prevTime === undefined ? stats.time : Math.min(prevTime, stats.time),
        };
        const nextRanks = {
          ...prev.bestRanks,
          [levelIndex]:
            !prevRank || RANK_ORDER[stats.rank] > RANK_ORDER[prevRank]
              ? stats.rank
              : prevRank,
        };
        const nextUnlocked = Math.min(
          LEVELS.length - 1,
          Math.max(prev.unlockedLevel, levelIndex + 1)
        );
        const currentTotalTime = latestTimeRef.current;
        const totalRun = isFinalWin
          ? prev.totalBestRun === null
            ? currentTotalTime
            : Math.min(prev.totalBestRun, currentTotalTime)
          : prev.totalBestRun;
        const nextSeen = prev.seenStoryLevels.includes(levelIndex)
          ? prev.seenStoryLevels
          : [...prev.seenStoryLevels, levelIndex];
        const nextRun: RunSnapshot | null = isFinalWin
          ? null
          : {
              levelIndex: Math.min(LEVELS.length - 1, levelIndex + 1),
              checkpointReached: false,
              checkpointX: 60,
              checkpointY: 300,
              hp: currentHud.maxHp,
              arrows: currentHud.maxArrows,
              power: Math.round(currentHud.heroPower),
              extraLives: currentHud.extraLives,
              totalTime: currentTotalTime,
              savedAt: now,
            };

        return {
          ...prev,
          unlockedLevel: nextUnlocked,
          bestTimes: nextTimes,
          bestRanks: nextRanks,
          totalBestRun: totalRun,
          seenStoryLevels: nextSeen,
          activeRun: nextRun,
          lastSavedAt: now,
        };
      });
    },
    [persistSave]
  );

  const handleEssenceChange = useCallback(
    (totalEssence: number) => {
      persistSave((prev) =>
        prev.essence === totalEssence
          ? prev
          : { ...prev, essence: totalEssence, lastSavedAt: Date.now() }
      );
    },
    [persistSave]
  );

  const handleBuyUpgrade = useCallback(
    (key: UpgradeKey) => {
      const def = UPGRADE_CATALOG.find((u) => u.key === key);
      if (!def) return;
      const curLv = saveData.upgrades[key] ?? 0;
      const cost = getUpgradeCost(def, curLv);
      if (cost === null || saveData.essence < cost) return;

      soundRef.current?.unlock();
      soundRef.current?.playPurchase();

      const nextEssence = saveData.essence - cost;
      const nextUpgrades = {
        ...saveData.upgrades,
        [key]: curLv + 1,
      };

      persistSave((prev) => ({
        ...prev,
        essence: nextEssence,
        upgrades: nextUpgrades,
        lastSavedAt: Date.now(),
      }));
      engineRef.current?.syncEconomy(nextEssence, nextUpgrades);
    },
    [persistSave, saveData.essence, saveData.upgrades]
  );

  const handleSelectSlot = useCallback(
    (slotId: 1 | 2 | 3) => {
      const slotData = saveStore.slots[slotId];
      persistStore((prev) => ({
        ...prev,
        activeSlotId: slotId,
      }));
      engineRef.current?.syncEconomy(slotData.essence, slotData.upgrades);
      setSelectedStartLevel((cur) => Math.min(cur, slotData.unlockedLevel));
    },
    [persistStore, saveStore.slots]
  );

  const handleResumeSlotRun = useCallback(
    (slotId: 1 | 2 | 3) => {
      const slotData = saveStore.slots[slotId];
      persistStore((prev) => ({
        ...prev,
        activeSlotId: slotId,
      }));
      engineRef.current?.syncEconomy(slotData.essence, slotData.upgrades);
      setSaveSlotsOpen(false);
      if (slotData.activeRun) {
        engineRef.current?.resumeSavedRun(slotData.activeRun);
      } else {
        engineRef.current?.startNewGame(slotData.unlockedLevel);
      }
    },
    [persistStore, saveStore.slots]
  );

  const handleResetSlot = useCallback(
    (slotId: 1 | 2 | 3) => {
      const fresh: SaveData = {
        ...createDefaultSave(),
        muted: saveStore.muted,
      };
      persistStore((prev) => ({
        ...prev,
        slots: {
          ...prev.slots,
          [slotId]: fresh,
        },
      }));
      if (slotId === saveStore.activeSlotId) {
        engineRef.current?.syncEconomy(fresh.essence, fresh.upgrades);
        setSelectedStartLevel(0);
      }
    },
    [persistStore, saveStore.activeSlotId, saveStore.muted]
  );

  // Keep latest callback refs for engine without re-instantiating loop
  const completeRef = useRef(handleLevelComplete);
  completeRef.current = handleLevelComplete;
  const essenceRef = useRef(handleEssenceChange);
  essenceRef.current = handleEssenceChange;
  const checkpointRef = useRef(handleCheckpointSave);
  checkpointRef.current = handleCheckpointSave;

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const sound = new SoundEngine(saveStore.muted);
    soundRef.current = sound;

    let engine: G2fangoEngine | null = null;
    try {
      engine = new G2fangoEngine(
        stage,
        sound,
        saveData.essence,
        saveData.upgrades,
        (snapshot) => setHud(snapshot),
        (lvlIdx, stats, isFinalWin) => completeRef.current(lvlIdx, stats, isFinalWin),
        (totalEssence) => essenceRef.current(totalEssence),
        (runSnap) => checkpointRef.current(runSnap)
      );
      engineRef.current = engine;
      setWebglError(null);
    } catch (err) {
      setWebglError(
        err instanceof Error
          ? err.message
          : 'No se pudo iniciar el motor 3D WebGL en este navegador.'
      );
    }

    return () => {
      if (saveNoticeTimerRef.current !== null) {
        window.clearTimeout(saveNoticeTimerRef.current);
      }
      engine?.destroy();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (hud.storyActive && !hud.storyIsVictoryEpilogue) {
      persistSave((prev) => {
        if (prev.seenStoryLevels.includes(hud.levelIndex)) return prev;
        return {
          ...prev,
          seenStoryLevels: [...prev.seenStoryLevels, hud.levelIndex],
          lastSavedAt: Date.now(),
        };
      });
    }
  }, [hud.levelIndex, hud.storyActive, hud.storyIsVictoryEpilogue, persistSave]);

  const toggleMute = useCallback(() => {
    persistStore((prev) => {
      const nextMuted = !prev.muted;
      soundRef.current?.setMuted(nextMuted);
      const slotId = prev.activeSlotId;
      return {
        ...prev,
        muted: nextMuted,
        slots: {
          ...prev.slots,
          [slotId]: {
            ...prev.slots[slotId],
            muted: nextMuted,
          },
        },
      };
    });
  }, [persistStore]);

  const toggleTouchOverlay = useCallback(() => {
    setTouchOverlayEnabled((prev) => {
      const next = !prev;
      engineRef.current?.setShowTouchControls(next);
      return next;
    });
  }, []);

  const handleJoystickChange = useCallback((axisX: number) => {
    engineRef.current?.setJoystickAxis(axisX);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyM') {
        toggleMute();
      }
    };
    const clearTouch = () => {
      engineRef.current?.clearTouchInputs();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('blur', clearTouch);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('blur', clearTouch);
    };
  }, [toggleMute]);

  useEffect(() => {
    if (hud.screen !== 'title') {
      setTitlePanel('main');
    }
    if (hud.screen === 'play') {
      setShopOpen(false);
    }
  }, [hud.screen]);

  const currentLevel = LEVELS[hud.levelIndex] ?? LEVELS[0];
  const selectedLevelObj = LEVELS[selectedStartLevel] ?? LEVELS[0];
  const activeSpeakerTheme = SPEAKER_THEME[hud.storySpeaker] ?? SPEAKER_THEME.Narrador;
  const isPlayingOrPaused = hud.screen === 'play' || hud.screen === 'pause';

  return (
    <div className="min-h-screen bg-[#070812] text-slate-100 flex flex-col justify-between">
      {/* Top Bar */}
      <header className="w-full max-w-[1160px] mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-8 border-b border-slate-800/80">
        <button
          type="button"
          onClick={() => {
            setTitlePanel('main');
            engineRef.current?.returnToTitle();
          }}
          className="font-display text-lg sm:text-xl font-bold tracking-wide text-amber-400 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400 rounded"
        >
          G2FANGO
        </button>

        <div className="hidden sm:flex items-center gap-3 text-xs text-slate-400 font-mono-tabular whitespace-nowrap truncate">
          <span>{hud.screen === 'title' ? 'Edición PC 3D' : currentLevel.name}</span>
          {isPlayingOrPaused && (
            <>
              <span aria-hidden="true">·</span>
              <span>Tiempo {formatSeconds(hud.time)}</span>
              {hud.checkpointActive && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-400">Calma guardada</span>
                </>
              )}
            </>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSaveSlotsOpen(true)}
            aria-label="Ranuras de guardado"
            title="Ranuras de guardado"
            className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs font-medium text-amber-300 hover:bg-slate-800 hover:border-amber-400/50 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Ranura #{saveStore.activeSlotId}</span>
          </button>

          <button
            type="button"
            onClick={toggleTouchOverlay}
            aria-label={touchOverlayEnabled ? 'Ocultar controles táctiles' : 'Mostrar controles táctiles'}
            title={touchOverlayEnabled ? 'Ocultar botones táctiles' : 'Mostrar botones táctiles'}
            className={`p-2 rounded-lg border transition-colors cursor-pointer ${
              touchOverlayEnabled
                ? 'bg-slate-800 border-amber-400/50 text-amber-300'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Gamepad2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={toggleMute}
            aria-label={saveStore.muted ? 'Activar sonido' : 'Silenciar sonido'}
            title={saveStore.muted ? 'Activar sonido (M)' : 'Silenciar (M)'}
            className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:border-slate-700 transition-colors cursor-pointer"
          >
            {saveStore.muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
          </button>

          {isPlayingOrPaused && (
            <button
              type="button"
              onClick={() => {
                if (hud.screen === 'play' && !hud.storyActive) {
                  const snap = engineRef.current?.exportRunState();
                  if (snap) handleCheckpointSave(snap);
                }
                engineRef.current?.togglePause();
              }}
              className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {hud.screen === 'pause' ? (
                <>
                  <Play className="w-3.5 h-3.5 text-amber-400" />
                  <span>Continuar</span>
                </>
              ) : (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  <span>Pausa</span>
                </>
              )}
            </button>
          )}
        </div>
      </header>

      {/* Main 3D Game Stage */}
      <main className="flex-1 flex items-center justify-center px-3 sm:px-6 py-2 sm:py-3">
        <div
          style={{ maxWidth: 'min(1160px, calc((100dvh - 140px) * 16 / 9))' }}
          className="relative w-full min-w-[280px] aspect-video bg-[#15101f] rounded-xl overflow-hidden border border-slate-800 shadow-2xl"
        >
          <div ref={stageRef} className="absolute inset-0 w-full h-full" />

          {webglError && (
            <div className="absolute inset-0 z-40 bg-[#070812]/95 flex flex-col items-center justify-center p-6 text-center gap-3">
              <p className="font-display text-lg font-bold text-rose-400">
                No se pudo mostrar la escena 3D
              </p>
              <p className="text-xs text-slate-300 max-w-md">{webglError}</p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs cursor-pointer"
              >
                Recargar juego
              </button>
            </div>
          )}

          {/* Hurt / Low-HP Edge Vignette */}
          {hud.screen === 'play' && (hud.hurtFlash || hud.hp === 1) && (
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 z-10 transition-opacity ${
                hud.hurtFlash
                  ? 'shadow-[inset_0_0_70px_rgba(244,63,94,0.65)]'
                  : 'shadow-[inset_0_0_48px_rgba(244,63,94,0.32)]'
              }`}
            />
          )}

          {/* Live 3D Edge HUD (Play mode only, hidden during Story Cutscene) */}
          {hud.screen === 'play' && !hud.storyActive && (
            <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-3 sm:p-4">
              <div className="flex items-start justify-between gap-4">
                {/* Top-left: Protagonist Portrait, Health, Discipline Shield, Humor, Meteor & Phase 2 Power */}
                <div className="bg-slate-950/88 border border-slate-800/90 rounded-lg px-3 py-2 flex flex-col gap-1.5 min-w-[205px] max-w-[255px]">
                  <div className="flex items-center gap-2">
                    <img
                      src="/assets/aistudio/IMG_0592_80f3b036.jpeg"
                      alt="Protagonista"
                      className={`w-8 h-9 object-cover object-top rounded-md border shrink-0 ${
                        hud.heroPhase2 ? 'border-amber-300' : 'border-teal-400/75'
                      }`}
                    />
                    <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11px] font-display font-bold text-teal-200 truncate">
                          G2fango
                        </span>
                        <span className="text-[11px] font-mono-tabular text-slate-400">
                          {hud.hp}/{hud.maxHp}
                        </span>
                      </div>
                      <div className="flex items-center flex-wrap gap-1">
                        {Array.from({ length: hud.maxHp }).map((_, i) => (
                          <span
                            key={i}
                            className={`text-sm leading-none ${
                              i < hud.hp ? 'text-rose-400' : 'text-slate-700'
                            }`}
                          >
                            ♥
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono-tabular text-amber-200">
                    <span className="flex items-center gap-1 text-amber-300 font-semibold">
                      <Heart className="w-3 h-3 fill-amber-300 text-amber-300" />
                      <span>Vida Extra</span>
                    </span>
                    <span className="flex items-center gap-1">
                      {Array.from({ length: hud.maxExtraLives }).map((_, idx) => (
                        <span
                          key={idx}
                          className={idx < hud.extraLives ? 'text-amber-300' : 'text-slate-600'}
                        >
                          ✦
                        </span>
                      ))}
                      <span className="text-slate-400 ml-0.5">
                        {hud.extraLives}/{hud.maxExtraLives}
                      </span>
                    </span>
                  </div>

                  {hud.heroReviveActive && (
                    <div className="px-2 py-0.5 rounded bg-amber-400/20 border border-amber-300/60 text-[10px] font-bold text-amber-200 text-center">
                      Reuniendo fragmentos…
                    </div>
                  )}

                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="text-sky-300 font-medium w-16 shrink-0">Disciplina</span>
                    <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          hud.shield ? 'bg-cyan-300' : 'bg-sky-500'
                        }`}
                        style={{ width: `${Math.round(hud.shieldProgress * 100)}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="text-yellow-300 font-medium w-16 shrink-0">Humor 😂</span>
                    <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-yellow-400 transition-all"
                        style={{ width: `${Math.round(hud.humorReady * 100)}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="text-purple-300 font-medium w-16 shrink-0">Meteoro (E)</span>
                    <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-purple-400 transition-all"
                        style={{ width: `${Math.round(hud.slamReady * 100)}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-[11px] pt-0.5 border-t border-slate-800/75">
                    <span className="text-amber-300 font-semibold w-16 shrink-0">
                      {hud.heroPhase2 ? 'Fase II' : 'Poder (Q)'}
                    </span>
                    <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          hud.heroPhase2
                            ? 'bg-gradient-to-r from-amber-300 via-yellow-200 to-orange-400'
                            : hud.heroPower >= 100
                              ? 'bg-gradient-to-r from-amber-400 to-yellow-200'
                              : 'bg-amber-500/80'
                        }`}
                        style={{
                          width: `${
                            hud.heroPhase2
                              ? Math.round(hud.heroPhase2Ratio * 100)
                              : Math.round(hud.heroPower)
                          }%`,
                        }}
                      />
                    </div>
                    <span className="font-mono-tabular text-[10px] text-amber-200 shrink-0">
                      {hud.heroPhase2 ? 'ON' : `${hud.heroPower}%`}
                    </span>
                  </div>

                  {hud.heroPower >= 100 && !hud.heroPhase2 && (
                    <button
                      type="button"
                      onClick={() => engineRef.current?.activateHeroPhase2()}
                      className="pointer-events-auto mt-0.5 w-full px-2.5 py-1 rounded-md bg-gradient-to-r from-amber-400 to-yellow-300 hover:from-amber-300 hover:to-yellow-200 text-slate-950 font-display font-bold text-[11px] tracking-wide flex items-center justify-center gap-1.5 shadow cursor-pointer whitespace-nowrap"
                    >
                      <Zap className="w-3.5 h-3.5 fill-current" />
                      <span>ACTIVAR FASE II (Q)</span>
                    </button>
                  )}
                </div>

                {/* Top-center: Boss Bar & Transient Banner */}
                <div className="flex flex-col items-center gap-2 max-w-md flex-1">
                  {hud.bossHp !== null && hud.bossMaxHp !== null && (
                    <div
                      className={`w-full max-w-xs bg-slate-950/90 rounded-lg px-3 py-1.5 text-center border transition-colors ${
                        hud.bossPhase === 4
                          ? 'border-amber-400/80'
                          : hud.bossPhase === 3
                            ? 'border-sky-400/75'
                            : hud.bossPhase === 2
                              ? 'border-rose-500/70'
                              : 'border-purple-500/50'
                      }`}
                    >
                      <div
                        className={`flex items-center justify-between text-[11px] font-display font-bold mb-1 ${
                          hud.bossPhase === 4
                            ? 'text-amber-300'
                            : hud.bossPhase === 3
                              ? 'text-sky-300'
                              : hud.bossPhase === 2
                                ? 'text-rose-300'
                                : 'text-purple-300'
                        }`}
                      >
                        <span>
                          {hud.bossPhase === 4
                            ? 'FASE IV · ECLIPSE SUPREMO'
                            : hud.bossPhase === 3
                              ? 'FASE III · TORMENTA DEL ABISMO'
                              : hud.bossPhase === 2
                                ? 'FASE II · SOMBRAS DESATADAS'
                                : 'FASE I · EL VACÍO'}
                        </span>
                        <span className="font-mono-tabular">
                          {hud.bossHp}/{hud.bossMaxHp}
                        </span>
                      </div>
                      <div className="relative w-full h-2.5 bg-slate-900 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all ${
                            hud.bossPhase === 4
                              ? 'bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500'
                              : hud.bossPhase === 3
                                ? 'bg-gradient-to-r from-cyan-500 via-sky-400 to-purple-500'
                                : hud.bossPhase === 2
                                  ? 'bg-gradient-to-r from-rose-600 via-red-500 to-fuchsia-400'
                                  : 'bg-gradient-to-r from-fuchsia-500 to-violet-400'
                          }`}
                          style={{
                            width: `${hud.bossMaxHp > 0 ? Math.max(0, Math.round((hud.bossHp / hud.bossMaxHp) * 100)) : 0}%`,
                          }}
                        />
                        <span aria-hidden="true" className="absolute inset-y-0 left-1/4 w-px bg-slate-950/75" />
                        <span aria-hidden="true" className="absolute inset-y-0 left-1/2 w-px bg-slate-950/75" />
                        <span aria-hidden="true" className="absolute inset-y-0 left-3/4 w-px bg-slate-950/75" />
                      </div>
                    </div>
                  )}

                  {hud.miniBossHp !== null && hud.miniBossMaxHp !== null && hud.bossHp === null && (
                    <div className="w-60 sm:w-80 bg-slate-950/90 border border-rose-500/45 rounded-lg px-3 py-1.5">
                      <div className="flex items-center justify-between text-[10px] font-bold tracking-wider uppercase mb-1">
                        <span className="flex items-center gap-1.5 text-rose-200 truncate">
                          <span>{hud.miniBossName}</span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-mono-tabular ${
                              hud.miniBossPhase === 4
                                ? 'bg-amber-500/25 text-amber-200 border border-amber-400/50'
                                : hud.miniBossPhase === 3
                                  ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/50'
                                  : hud.miniBossPhase === 2
                                    ? 'bg-rose-500/25 text-rose-200 border border-rose-400/50'
                                    : 'bg-fuchsia-500/20 text-fuchsia-200 border border-fuchsia-400/40'
                            }`}
                          >
                            FASE{' '}
                            {hud.miniBossPhase === 4
                              ? 'IV'
                              : hud.miniBossPhase === 3
                                ? 'III'
                                : hud.miniBossPhase === 2
                                  ? 'II'
                                  : 'I'}
                          </span>
                        </span>
                        <span className="font-mono-tabular text-slate-300 shrink-0 ml-2">
                          {Math.max(0, hud.miniBossHp)}/{hud.miniBossMaxHp}
                        </span>
                      </div>
                      <div className="relative w-full h-2 bg-slate-900 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all ${
                            hud.miniBossPhase === 4
                              ? 'bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500'
                              : hud.miniBossPhase === 3
                                ? 'bg-gradient-to-r from-cyan-500 via-sky-400 to-indigo-500'
                                : hud.miniBossPhase === 2
                                  ? 'bg-gradient-to-r from-rose-600 via-red-500 to-orange-400'
                                  : 'bg-gradient-to-r from-rose-500 to-fuchsia-400'
                          }`}
                          style={{
                            width: `${hud.miniBossMaxHp > 0 ? Math.max(0, Math.round((hud.miniBossHp / hud.miniBossMaxHp) * 100)) : 0}%`,
                          }}
                        />
                        <span aria-hidden="true" className="absolute inset-y-0 left-1/4 w-px bg-slate-950/75" />
                        <span aria-hidden="true" className="absolute inset-y-0 left-1/2 w-px bg-slate-950/75" />
                        <span aria-hidden="true" className="absolute inset-y-0 left-3/4 w-px bg-slate-950/75" />
                      </div>
                    </div>
                  )}

                  {hud.bossIntroActive && (
                    <div className="bg-slate-950/92 border border-purple-400/70 rounded-xl px-3.5 py-2 flex items-center gap-3 shadow-lg">
                      <img
                        src="/assets/aistudio/IMG_0457_1dcf78b6.jpeg"
                        alt="El Vacío"
                        className="w-11 h-14 object-cover rounded-lg border border-purple-400/60 shrink-0"
                      />
                      <div className="text-left">
                        <div className="text-[10px] font-semibold uppercase tracking-widest text-purple-300">
                          Aparece de la pared del vacío
                        </div>
                        <div className="font-display text-sm sm:text-base font-bold text-white">
                          EL VACÍO
                        </div>
                        <div className="text-[11px] text-slate-300">
                          Tu mayor miedo toma forma…
                        </div>
                      </div>
                    </div>
                  )}

                  {!hud.bossIntroActive && hud.bannerVisible && hud.bannerTitle && (
                    <div className="bg-slate-950/88 border border-amber-400/40 rounded-lg px-4 py-1.5 text-center">
                      <div className="font-display text-xs sm:text-sm font-bold text-amber-300">
                        {hud.bannerTitle}
                      </div>
                      {hud.bannerSubtitle && (
                        <div className="text-[11px] text-slate-300">{hud.bannerSubtitle}</div>
                      )}
                    </div>
                  )}
                </div>

                {/* Top-right: Bow Quiver, Sword Beam, Essence & Biome Weather */}
                <div className="bg-slate-950/85 border border-slate-800/90 rounded-lg px-3 py-2 flex flex-col items-end gap-1 text-right">
                  <div className="text-[11px] font-semibold text-amber-300 uppercase tracking-wider">
                    {hud.biomeName}
                  </div>
                  {hud.biomeWeatherLabel && (
                    <div className="text-[10px] font-medium text-sky-300/90">
                      {hud.biomeWeatherLabel}
                    </div>
                  )}
                  <div className="flex items-center gap-2 text-xs font-mono-tabular">
                    <span className="text-yellow-300 font-semibold">
                      🏹 {hud.arrows}/{hud.maxArrows}
                    </span>
                    <span className="text-slate-500" aria-hidden="true">·</span>
                    <span className="text-amber-300 font-semibold">
                      {hud.essence} ✨
                    </span>
                    {(hud.heroPhase2 || hud.hp === hud.maxHp || hud.shield || hud.solarBladeLv > 0) && (
                      <span
                        className={
                          hud.heroPhase2
                            ? 'text-yellow-200 font-bold'
                            : hud.solarBladeLv > 0
                              ? 'text-orange-300 font-semibold'
                              : 'text-cyan-300 font-semibold'
                        }
                      >
                        {hud.heroPhase2 ? '· Fase II' : hud.solarBladeLv > 0 ? '· Solar' : '· Rayo'}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-mono-tabular text-slate-300 flex items-center gap-1.5">
                    {hud.combo > 1 ? (
                      <span className="text-amber-400 font-bold">Combo x{hud.combo}</span>
                    ) : (
                      <>
                        {!hud.allyGone && (
                          <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                            <path
                              d="M12 12C9 6 3 5 4 10C4.6 13 8.5 14 12 12ZM12 12C15 6 21 5 20 10C19.4 13 15.5 14 12 12Z"
                              fill="#6ee7b7"
                              stroke="#fde047"
                              strokeWidth="1.2"
                            />
                            <circle cx="12" cy="12" r="2" fill="#fef08a" />
                          </svg>
                        )}
                        <span className={hud.allyEmpowered ? 'text-emerald-300 font-semibold' : ''}>
                          {hud.allyGone
                            ? 'Ada atrapada'
                            : `Ada${hud.allyEmpowered ? ' Radiante' : ''}${hud.allyHealUnlocked ? ' · Cura' : ''}${hud.allyNovaUnlocked ? ' · Nova' : ''}`}
                        </span>
                      </>
                    )}
                  </div>
                  {hud.bossHp === null && (
                    <div className="w-full h-1 bg-slate-800 rounded-full overflow-hidden mt-0.5">
                      <div
                        className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all"
                        style={{ width: `${Math.round(hud.levelProgress * 100)}%` }}
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Touch / On-screen Controls when enabled */}
              {touchOverlayEnabled && (
                <div
                  onContextMenu={(e) => e.preventDefault()}
                  className="pointer-events-auto flex items-end justify-between gap-2 pb-1 touch-none select-none"
                >
                  <div className="flex items-center">
                    <VirtualJoystick size="lg" onChange={handleJoystickChange} />
                  </div>

                  <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap justify-end">
                    <AbilityButton
                      label="Segunda Fase"
                      title="Segunda Fase (Q / V)"
                      keyCap="Q"
                      size="md"
                      progress={hud.heroPhase2 ? hud.heroPhase2Ratio : hud.heroPower / 100}
                      ringColor="#facc15"
                      active={hud.heroPhase2}
                      ready={hud.heroPower >= 100}
                      badge="II"
                      baseClass="bg-amber-950/90 text-amber-200 border-amber-400/75 hover:bg-amber-900"
                      readyGlowClass="shadow-[0_0_16px_rgba(251,191,36,0.5)]"
                      onPointerDown={() => engineRef.current?.triggerTouchAction('phase2')}
                    >
                      <Zap className="w-5 h-5" />
                    </AbilityButton>

                    <AbilityButton
                      label="Golpe Meteoro"
                      title="Golpe Meteoro (E / U)"
                      keyCap="E"
                      size="md"
                      progress={hud.slamReady}
                      ringColor="#c084fc"
                      ready={hud.slamReady >= 1}
                      baseClass="bg-purple-950/90 text-purple-200 border-purple-400/75 hover:bg-purple-900"
                      readyGlowClass="shadow-[0_0_14px_rgba(192,132,252,0.45)]"
                      onPointerDown={() => engineRef.current?.triggerTouchAction('slam')}
                    >
                      <Flame className="w-5 h-5" />
                    </AbilityButton>

                    <AbilityButton
                      label="Humor"
                      title="Humor (K / Z)"
                      keyCap="K"
                      size="md"
                      progress={hud.humorReady}
                      ringColor="#fde047"
                      ready={hud.humorReady >= 1}
                      baseClass="bg-yellow-950/90 text-yellow-200 border-yellow-400/75 hover:bg-yellow-900"
                      readyGlowClass="shadow-[0_0_14px_rgba(250,204,21,0.42)]"
                      onPointerDown={() => engineRef.current?.triggerTouchAction('hum')}
                    >
                      <Laugh className="w-5 h-5" />
                    </AbilityButton>

                    <AbilityButton
                      label="Esquive"
                      title="Esquive (Shift / C)"
                      keyCap="SHF"
                      size="md"
                      progress={hud.dashCdRatio}
                      ringColor="#38bdf8"
                      ready={hud.dashReady}
                      baseClass="bg-sky-950/90 text-sky-200 border-sky-400/75 hover:bg-sky-900"
                      readyGlowClass="shadow-[0_0_14px_rgba(56,189,248,0.42)]"
                      onPointerDown={() => engineRef.current?.triggerTouchAction('dash')}
                    >
                      <Wind className="w-5 h-5" />
                    </AbilityButton>

                    <AbilityButton
                      label="Arco de luz"
                      title="Arco de luz (L / F)"
                      keyCap="L"
                      size="md"
                      progress={hud.maxArrows > 0 ? hud.arrows / hud.maxArrows : 0}
                      ringColor="#f59e0b"
                      ready={hud.arrows > 0}
                      badge={hud.arrows}
                      baseClass="bg-amber-950/90 text-amber-200 border-amber-400/75 hover:bg-amber-900"
                      readyGlowClass="shadow-[0_0_14px_rgba(245,158,11,0.42)]"
                      onPointerDown={() => engineRef.current?.triggerTouchAction('bow')}
                    >
                      <BowIcon className="w-5 h-5" />
                    </AbilityButton>

                    <AbilityButton
                      label="Espada"
                      title="Espada (J / X)"
                      keyCap="J"
                      size="lg"
                      progress={1}
                      ringColor="#22d3ee"
                      ready={true}
                      baseClass="bg-cyan-950/95 text-cyan-200 border-cyan-300/80 hover:bg-cyan-900"
                      readyGlowClass="shadow-[0_0_16px_rgba(34,211,238,0.45)]"
                      onPointerDown={() => engineRef.current?.triggerTouchAction('atk')}
                    >
                      <Sword className="w-6 h-6" />
                    </AbilityButton>

                    <AbilityButton
                      label="Saltar"
                      title="Saltar (W / Espacio)"
                      keyCap="ESP"
                      size="lg"
                      progress={1}
                      ringColor="#34d399"
                      ready={true}
                      baseClass="bg-emerald-950/95 text-emerald-200 border-emerald-300/80 hover:bg-emerald-900"
                      readyGlowClass="shadow-[0_0_16px_rgba(52,211,153,0.45)]"
                      onPointerDown={(e) => {
                        e.preventDefault();
                        try {
                          e.currentTarget.setPointerCapture(e.pointerId);
                        } catch {
                          // Ignore
                        }
                        engineRef.current?.setTouchHold('jump', true);
                      }}
                      onPointerUp={(e) => {
                        try {
                          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                            e.currentTarget.releasePointerCapture(e.pointerId);
                          }
                        } catch {
                          // Ignore
                        }
                        engineRef.current?.setTouchHold('jump', false);
                      }}
                      onPointerCancel={() => engineRef.current?.setTouchHold('jump', false)}
                      onLostPointerCapture={() => engineRef.current?.setTouchHold('jump', false)}
                    >
                      <ArrowUp className="w-6 h-6" />
                    </AbilityButton>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Cinematic Story Cutscene Overlay (keeps center 3D scene open for animations) */}
          {hud.screen === 'play' && hud.storyActive && (
            <div className="absolute inset-0 z-20 flex flex-col justify-between p-3 sm:p-5 pointer-events-none">
              <div className="flex items-start justify-between gap-3">
                <div className="bg-[#070914]/94 border border-amber-400/45 rounded-lg px-3.5 py-2 flex flex-col gap-0.5 max-w-md shadow-xl">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                    <span className="font-display text-xs sm:text-sm font-bold text-amber-200">
                      {hud.storyChapterTitle}
                    </span>
                  </div>
                  {hud.storyOriginClue && (
                    <p className="text-[11px] text-slate-300/90 leading-snug pl-6">
                      {hud.storyOriginClue}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 pointer-events-auto">
                  <button
                    type="button"
                    onClick={() => engineRef.current?.toggleVoiceEnabled()}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                      hud.voiceEnabled && !saveStore.muted
                        ? 'bg-sky-950/90 border-sky-400/60 text-sky-200 hover:bg-sky-900'
                        : 'bg-slate-950/90 border-slate-700 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {hud.voiceEnabled && !saveStore.muted ? (
                      <Mic className="w-3.5 h-3.5 text-sky-300" />
                    ) : (
                      <MicOff className="w-3.5 h-3.5 text-slate-400" />
                    )}
                    <span>{hud.voiceEnabled && !saveStore.muted ? 'Voces ON' : 'Voces OFF'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => engineRef.current?.skipStory()}
                    className="px-3 py-1.5 rounded-lg bg-slate-950/90 hover:bg-slate-900 border border-slate-700 text-xs text-slate-300 hover:text-white cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Saltar historia
                  </button>
                </div>
              </div>

              <div
                onClick={() => {
                  if (revealedChars < hud.storyText.length) {
                    setRevealedChars(hud.storyText.length);
                  }
                }}
                className={`pointer-events-auto mx-auto w-full max-w-2xl bg-gradient-to-b from-[#0b1022]/96 to-[#060812]/96 border ${
                  activeSpeakerTheme.border
                } rounded-xl p-4 sm:p-5 shadow-[0_16px_42px_rgba(0,0,0,0.8)] flex flex-col gap-2.5`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`px-2.5 py-1 rounded border text-xs font-display font-bold flex items-center gap-1.5 ${
                        activeSpeakerTheme.badge
                      }`}
                    >
                      {renderSpeakerIcon(hud.storySpeaker)}
                      <span>{hud.storySpeaker}</span>
                    </span>
                    {hud.voiceEnabled && !saveStore.muted && (
                      hud.voiceLoading ? (
                        <span className="text-[11px] text-sky-300/90 flex items-center gap-1">
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>Interpretando voz…</span>
                        </span>
                      ) : hud.voiceError ? (
                        <span className="text-[11px] text-amber-300/90 flex items-center gap-1">
                          <span>{hud.voiceError}</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            engineRef.current?.replayStoryVoice();
                          }}
                          title="Volver a escuchar diálogo"
                          className="text-[11px] text-sky-300 hover:text-sky-200 flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>Repetir voz</span>
                        </button>
                      )
                    )}
                  </div>
                  <span className="text-[11px] font-mono-tabular text-slate-400">
                    {hud.storyStep} / {hud.storyTotalSteps}
                  </span>
                </div>

                <p className="text-sm sm:text-base text-slate-100 leading-relaxed min-h-[3.2rem]">
                  {hud.storyText.slice(0, revealedChars)}
                  {revealedChars < hud.storyText.length && (
                    <span
                      aria-hidden="true"
                      className={`inline-block w-1.5 h-4 ml-0.5 align-middle bg-current ${activeSpeakerTheme.accentText}`}
                    />
                  )}
                </p>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (revealedChars < hud.storyText.length) {
                        setRevealedChars(hud.storyText.length);
                        return;
                      }
                      engineRef.current?.advanceStoryBeat();
                    }}
                    className="px-4 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-md"
                  >
                    <span>
                      {revealedChars < hud.storyText.length
                        ? 'Mostrar completo'
                        : hud.storyStep >= hud.storyTotalSteps
                          ? hud.storyIsVictoryEpilogue
                            ? 'Ver resultado final'
                            : 'Comenzar combate'
                          : 'Continuar (Espacio)'}
                    </span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* PC Game Cover & Main Menu Overlay */}
          {hud.screen === 'title' && (
            <div className="absolute inset-0 z-20 overflow-hidden bg-gradient-to-br from-[#090b16] via-[#131026] to-[#070812]">
              <img
                src={epicGameCoverImg}
                alt="G2fango empuñando su espada celestial junto a Ada frente a El Vacío bajo el eclipse"
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover object-center select-none pointer-events-none"
              />
              {/* Measured cinematic contrast scrims preserving hero key art on the right */}
              <div className="absolute inset-0 bg-gradient-to-r from-[#05060e]/95 via-[#070916]/70 to-transparent" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#05060e]/92 via-transparent to-[#05060e]/40" />

              <div className="relative z-10 h-full flex flex-col justify-between p-5 sm:p-8 lg:p-10 max-w-[560px] overflow-y-auto">
                {/* Game Emblem & Unboxed Metadata */}
                <div>
                  <p className="text-xs sm:text-sm font-semibold text-amber-300 tracking-widest uppercase mb-1.5">
                    La batalla contra mis demonios
                  </p>
                  <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-white tracking-tight leading-none [text-wrap:balance] drop-shadow-[0_4px_18px_rgba(251,191,36,0.35)]">
                    G2FANGO
                  </h1>
                  <div className="w-16 h-0.5 bg-gradient-to-r from-amber-300 via-yellow-400 to-cyan-300 my-3" aria-hidden="true" />
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-200">
                    <span>Acción 3D</span>
                    <span aria-hidden="true" className="text-amber-400/80">·</span>
                    <span>15 Capítulos</span>
                    <span aria-hidden="true" className="text-amber-400/80">·</span>
                    <span>Climas Vivos</span>
                    <span aria-hidden="true" className="text-amber-400/80">·</span>
                    <span>Diálogos con Voz</span>
                  </div>
                  <div className="mt-3 inline-flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg bg-slate-950/75 border border-teal-400/45">
                    <img
                      src="/assets/aistudio/IMG_0592_80f3b036.jpeg"
                      alt="Protagonista 3D"
                      className="w-9 h-10 object-cover object-top rounded border border-teal-300/70 shrink-0"
                    />
                    <div className="leading-tight pr-1">
                      <p className="text-[11px] font-display font-bold text-teal-200">Protagonista 3D</p>
                      <p className="text-[10px] text-slate-300">Avatar inspirado en tu imagen</p>
                    </div>
                    <a
                      href="/models/protagonista_3d.glb"
                      download="protagonista_3d.glb"
                      className="ml-1 px-2 py-1 rounded bg-teal-500/20 hover:bg-teal-500/35 border border-teal-400/50 text-[10px] font-mono-tabular font-semibold text-teal-200 whitespace-nowrap transition-colors"
                    >
                      .GLB
                    </a>
                  </div>
                </div>

                {/* PC Menu Navigation Panels */}
                {titlePanel === 'main' && (
                  <div className="my-4 flex flex-col items-start gap-3">
                    <div className="text-xs text-slate-300 font-mono-tabular">
                      <span>{selectedLevelObj.name}</span>
                      {saveData.bestTimes[selectedStartLevel] !== undefined && (
                        <>
                          <span aria-hidden="true" className="mx-2 text-slate-500">·</span>
                          <span className="text-amber-300">
                            Récord {formatSeconds(saveData.bestTimes[selectedStartLevel])} · Rango{' '}
                            {saveData.bestRanks[selectedStartLevel] ?? 'A'}
                          </span>
                        </>
                      )}
                    </div>

                    <div className="flex flex-col items-start gap-2 w-full max-w-[295px]">
                      {saveData.activeRun && (
                        <button
                          type="button"
                          onClick={() => engineRef.current?.resumeSavedRun(saveData.activeRun!)}
                          className="w-full px-5 py-2.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-display font-bold text-sm sm:text-base tracking-wide transition-colors cursor-pointer flex items-center justify-between whitespace-nowrap shrink-0 shadow-lg"
                        >
                          <span className="flex items-center gap-2">
                            <Play className="w-4 h-4 fill-current" />
                            <span>
                              Continuar ({LEVELS[saveData.activeRun.levelIndex]?.shortName ?? 'Nivel'})
                            </span>
                          </span>
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => engineRef.current?.startNewGame(selectedStartLevel)}
                        className="w-full px-5 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-base sm:text-lg tracking-wide transition-colors cursor-pointer flex items-center justify-between whitespace-nowrap shrink-0 shadow-lg focus-visible:outline-2 focus-visible:outline-white"
                      >
                        <span className="flex items-center gap-2.5">
                          <Play className="w-4 h-4 fill-current" />
                          <span>
                            {selectedStartLevel === 0
                              ? 'Nueva campaña'
                              : `Jugar Nivel ${selectedStartLevel + 1}`}
                          </span>
                        </span>
                        <ChevronRight className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setShopOpen(true)}
                        className="w-full px-4 py-2 rounded-lg bg-[#090b16]/85 hover:bg-[#111528] border border-slate-700/80 hover:border-emerald-400/50 text-slate-100 text-sm font-medium transition-colors cursor-pointer flex items-center justify-between whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400"
                      >
                        <span className="flex items-center gap-2.5">
                          <ShoppingBag className="w-4 h-4 text-emerald-400" />
                          <span>Tienda de mejoras</span>
                        </span>
                        <span className="text-xs font-mono-tabular text-amber-300">
                          {saveData.essence} ✨
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setTitlePanel('chapters')}
                        className="w-full px-4 py-2 rounded-lg bg-[#090b16]/85 hover:bg-[#111528] border border-slate-700/80 hover:border-amber-400/50 text-slate-100 text-sm font-medium transition-colors cursor-pointer flex items-center justify-between whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400"
                      >
                        <span className="flex items-center gap-2.5">
                          <Layers className="w-4 h-4 text-amber-400" />
                          <span>Capítulos e Historia</span>
                        </span>
                        <span className="text-xs font-mono-tabular text-slate-400">
                          {saveData.unlockedLevel + 1}/{LEVELS.length}
                        </span>
                      </button>

                      <div className="grid grid-cols-2 gap-2 w-full">
                        <button
                          type="button"
                          onClick={() => setSaveSlotsOpen(true)}
                          className="px-3 py-2 rounded-lg bg-[#090b16]/85 hover:bg-[#111528] border border-slate-700/80 hover:border-amber-400/50 text-slate-100 text-xs font-medium transition-colors cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap"
                        >
                          <Save className="w-3.5 h-3.5 text-amber-400" />
                          <span>Ranuras (3)</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setTitlePanel('controls')}
                          className="px-3 py-2 rounded-lg bg-[#090b16]/85 hover:bg-[#111528] border border-slate-700/80 hover:border-sky-400/50 text-slate-100 text-xs font-medium transition-colors cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap"
                        >
                          <BookOpen className="w-3.5 h-3.5 text-sky-400" />
                          <span>Controles</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {titlePanel === 'chapters' && (
                  <div className="my-3 bg-[#080a14]/94 border border-slate-800 rounded-xl p-3.5 sm:p-4 flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-4 pb-2 border-b border-slate-800/90">
                      <span className="font-display text-sm font-bold text-white">
                        Capítulos y Códice del Origen
                      </span>
                      <button
                        type="button"
                        onClick={() => setTitlePanel('main')}
                        className="text-xs text-slate-300 hover:text-amber-300 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Volver</span>
                      </button>
                    </div>

                    <div className="flex flex-col gap-1.5 max-h-[195px] sm:max-h-[220px] overflow-y-auto pr-1">
                      {LEVELS.map((lvl, idx) => {
                        const unlocked = idx <= saveData.unlockedLevel;
                        const active = selectedStartLevel === idx;
                        const bestTime = saveData.bestTimes[idx];
                        const bestRank = saveData.bestRanks[idx];
                        const storyInfo = LEVEL_STORIES[idx];

                        return (
                          <button
                            key={lvl.id}
                            type="button"
                            disabled={!unlocked}
                            onClick={() => setSelectedStartLevel(idx)}
                            onDoubleClick={() => {
                              if (unlocked) engineRef.current?.startNewGame(idx);
                            }}
                            className={`w-full px-3 py-2 rounded-lg border text-left transition-colors flex items-center justify-between gap-3 ${
                              !unlocked
                                ? 'bg-slate-900/35 border-slate-800/50 text-slate-600 cursor-not-allowed'
                                : active
                                  ? 'bg-amber-400/15 border-amber-400 text-amber-100 cursor-pointer'
                                  : 'bg-slate-900/75 border-slate-800 text-slate-200 hover:border-slate-600 cursor-pointer'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-semibold truncate">{lvl.name}</div>
                              <div className="text-[11px] text-slate-400 truncate">
                                {unlocked && storyInfo ? storyInfo.originClue : lvl.subtitle}
                              </div>
                            </div>
                            <span className="text-[11px] font-mono-tabular whitespace-nowrap shrink-0 text-slate-400">
                              {!unlocked
                                ? 'Bloqueado'
                                : bestTime !== undefined
                                  ? `${formatSeconds(bestTime)} · ${bestRank ?? 'A'}`
                                  : 'Disponible'}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => engineRef.current?.startNewGame(selectedStartLevel)}
                      className="mt-1 w-full px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-sm transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Iniciar {selectedLevelObj.shortName}
                    </button>
                  </div>
                )}

                {titlePanel === 'controls' && (
                  <div className="my-3 bg-[#080a14]/92 border border-slate-800 rounded-xl p-3.5 sm:p-4 flex flex-col gap-2.5">
                    <div className="flex items-center justify-between gap-4 pb-2 border-b border-slate-800/90">
                      <span className="font-display text-sm font-bold text-white">
                        Controles de PC y habilidades
                      </span>
                      <button
                        type="button"
                        onClick={() => setTitlePanel('main')}
                        className="text-xs text-slate-300 hover:text-amber-300 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Volver</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-2 text-xs text-slate-300">
                      <div className="flex items-baseline justify-between gap-4">
                        <span className="text-slate-100 font-medium">Moverse y doble salto</span>
                        <span className="font-mono-tabular text-slate-400">A / D · W / Espacio (x2)</span>
                      </div>
                      <div className="flex items-baseline justify-between gap-4">
                        <span className="text-cyan-300 font-medium">Torbellino 3x de espada y rayo</span>
                        <span className="font-mono-tabular text-slate-400">J / X</span>
                      </div>
                      <div className="flex items-baseline justify-between gap-4">
                        <span className="text-amber-300 font-medium">Arco de luz a distancia</span>
                        <span className="font-mono-tabular text-slate-400">L / F</span>
                      </div>
                      <div className="flex items-baseline justify-between gap-4">
                        <span className="text-sky-300 font-medium">Esquive veloz</span>
                        <span className="font-mono-tabular text-slate-400">Shift / C</span>
                      </div>
                      <div className="flex items-baseline justify-between gap-4">
                        <span className="text-purple-300 font-medium">Golpe Meteoro (destruye proyectiles)</span>
                        <span className="font-mono-tabular text-slate-400">E / U</span>
                      </div>
                      <div className="flex items-baseline justify-between gap-4">
                        <span className="text-yellow-300 font-medium">Onda de humor (daña y aturde)</span>
                        <span className="font-mono-tabular text-slate-400">K / Z</span>
                      </div>
                      <div className="flex items-baseline justify-between gap-4">
                        <span className="text-amber-200 font-semibold">Segunda Fase (alas y poder astral)</span>
                        <span className="font-mono-tabular text-amber-300">Q / V</span>
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-400 pt-1 border-t border-slate-800/80">
                      Carga la barra de Poder golpeando enemigos o esquivando para activar la Segunda Fase. Guarda tu progreso en hasta 3 ranuras.
                    </p>
                  </div>
                )}

                {/* Bottom Keyboard Hint */}
                <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono-tabular text-slate-400">
                  <span>Enter Iniciar</span>
                  <span aria-hidden="true">·</span>
                  <span>P Pausa</span>
                  <span aria-hidden="true">·</span>
                  <span>Q Fase II</span>
                  {saveData.totalBestRun !== null && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-amber-300">Mejor campaña {formatSeconds(saveData.totalBestRun)}</span>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Pause Overlay */}
          {hud.screen === 'pause' && (
            <div className="absolute inset-0 z-20 bg-[#070812]/88 flex flex-col items-center justify-center p-6 text-center">
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-white mb-2">
                Pausa
              </h2>
              <p className="text-sm text-slate-400 mb-4">{currentLevel.name}</p>
              {saveNotice && (
                <div className="mb-3 px-3 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-xs font-semibold">
                  Progreso guardado en Ranura #{saveStore.activeSlotId}
                </div>
              )}
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => engineRef.current?.togglePause()}
                  className="px-5 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
                >
                  Continuar
                </button>
                <button
                  type="button"
                  onClick={() => handleManualSave()}
                  className="px-5 py-2.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/50 text-sky-200 font-semibold text-sm flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Save className="w-4 h-4" />
                  <span>Guardar progreso</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShopOpen(true)}
                  className="px-5 py-2.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-emerald-200 font-semibold text-sm flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Tienda ({saveData.essence} ✨)</span>
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.retryLevel(false)}
                  className="px-5 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
                >
                  Reiniciar nivel
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.returnToTitle()}
                  className="px-5 py-2.5 rounded-lg border border-slate-700 hover:bg-slate-800 text-slate-300 font-medium text-sm transition-colors cursor-pointer whitespace-nowrap"
                >
                  Menú principal
                </button>
              </div>
            </div>
          )}

          {/* Level Clear Overlay */}
          {hud.screen === 'level_clear' && hud.lastStats && (
            <div className="absolute inset-0 z-20 bg-[#070812]/92 flex flex-col items-center justify-center p-6 text-center">
              <p className="text-xs font-medium text-emerald-400 mb-1">Nivel superado</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-amber-400 mb-2">
                {currentLevel.name}
              </h2>
              <p className="text-sm text-slate-300 max-w-md mb-5">{currentLevel.clearMessage}</p>

              <div className="grid grid-cols-4 gap-4 sm:gap-6 px-5 py-3.5 rounded-lg bg-slate-900/90 border border-slate-800 mb-5 font-mono-tabular">
                <div>
                  <div className="text-[11px] text-slate-400">Tiempo</div>
                  <div className="text-base font-bold text-white">{formatSeconds(hud.lastStats.time)}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Daño</div>
                  <div className="text-base font-bold text-white">{hud.lastStats.damageTaken}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Combo máx.</div>
                  <div className="text-base font-bold text-white">x{hud.lastStats.maxCombo}</div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Rango</div>
                  <div className="text-base font-bold text-amber-400">{hud.lastStats.rank}</div>
                </div>
              </div>

              {saveNotice && (
                <div className="mb-3 px-3 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-xs font-semibold">
                  Progreso guardado en Ranura #{saveStore.activeSlotId}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => engineRef.current?.advanceNextLevel()}
                  className="px-6 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-base transition-colors cursor-pointer whitespace-nowrap"
                >
                  Siguiente nivel
                </button>
                <button
                  type="button"
                  onClick={() => handleManualSave()}
                  className="px-5 py-2.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/50 text-sky-200 font-semibold text-sm flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Save className="w-4 h-4" />
                  <span>Guardar progreso</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShopOpen(true)}
                  className="px-5 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-emerald-400/50 text-emerald-200 font-semibold text-sm flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ShoppingBag className="w-4 h-4 text-emerald-400" />
                  <span>Tienda de mejoras ({saveData.essence} ✨)</span>
                </button>
              </div>
            </div>
          )}

          {/* Game Over Overlay */}
          {hud.screen === 'over' && (
            <div className="absolute inset-0 z-20 bg-[#070812]/92 flex flex-col items-center justify-center p-6 text-center">
              <h2 className="font-display text-4xl sm:text-5xl font-bold text-rose-500 mb-2">
                GAME OVER
              </h2>
              <p className="text-xs text-slate-400 mb-1">Te derrotó:</p>
              <p className="font-display text-xl sm:text-2xl font-bold text-amber-400 mb-3">
                {currentLevel.hazardTitle}
              </p>
              <p className="text-sm text-slate-300 max-w-md mb-7">{currentLevel.defeatMessage}</p>

              <div className="flex flex-wrap items-center justify-center gap-3">
                {hud.checkpointActive && (
                  <button
                    type="button"
                    onClick={() => engineRef.current?.retryLevel(true)}
                    className="px-5 py-2.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Continuar desde Calma
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => engineRef.current?.retryLevel(false)}
                  className="px-5 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-sm flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Reintentar nivel</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShopOpen(true)}
                  className="px-5 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-emerald-400/50 text-emerald-200 font-semibold text-sm flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ShoppingBag className="w-4 h-4 text-emerald-400" />
                  <span>Tienda ({saveData.essence} ✨)</span>
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.returnToTitle()}
                  className="px-5 py-2.5 rounded-lg border border-slate-700 hover:bg-slate-800 text-slate-300 font-medium text-sm transition-colors cursor-pointer whitespace-nowrap"
                >
                  Menú principal
                </button>
              </div>
            </div>
          )}

          {/* Victory Overlay */}
          {hud.screen === 'win' && (
            <div className="absolute inset-0 z-20 bg-[#070812]/94 flex flex-col items-center justify-center p-6 text-center">
              <h2 className="font-display text-4xl sm:text-5xl font-bold text-amber-400 mb-3">
                ¡VICTORIA!
              </h2>
              <p className="text-base sm:text-xl font-semibold text-white mb-2">
                G2fango dejó de tener miedo a la soledad.
              </p>
              <p className="text-sm text-sky-300 max-w-lg mb-6">
                Alto, fuerte, estratégico, leal y con humor: nunca estuviste solo.
              </p>

              {hud.lastStats && (
                <div className="flex items-center gap-6 px-5 py-3 rounded-lg bg-slate-900/90 border border-slate-800 mb-6 font-mono-tabular text-sm">
                  <div>
                    <span className="text-slate-400 mr-2">Tiempo total:</span>
                    <span className="font-bold text-white">{formatSeconds(hud.time)}</span>
                  </div>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <div>
                    <span className="text-slate-400 mr-2">Rango Jefe:</span>
                    <span className="font-bold text-amber-400">{hud.lastStats.rank}</span>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => engineRef.current?.startNewGame(0)}
                  className="px-6 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-base transition-colors cursor-pointer whitespace-nowrap"
                >
                  Jugar de nuevo
                </button>
                <button
                  type="button"
                  onClick={() => setShopOpen(true)}
                  className="px-5 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-emerald-400/50 text-emerald-200 font-semibold text-sm flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ShoppingBag className="w-4 h-4 text-emerald-400" />
                  <span>Tienda ({saveData.essence} ✨)</span>
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.returnToTitle()}
                  className="px-5 py-2.5 rounded-lg border border-slate-700 hover:bg-slate-800 text-slate-300 font-medium text-sm transition-colors cursor-pointer whitespace-nowrap"
                >
                  Menú principal
                </button>
              </div>
            </div>
          )}

          {/* Upgrade Shop Modal */}
          {shopOpen && (
            <UpgradeShopModal
              essence={saveData.essence}
              upgrades={saveData.upgrades}
              onBuy={handleBuyUpgrade}
              onClose={() => setShopOpen(false)}
            />
          )}

          {/* Save Slots Modal */}
          {saveSlotsOpen && (
            <SaveSlotsModal
              activeSlotId={saveStore.activeSlotId}
              slots={saveStore.slots}
              canSaveCurrentRun={hud.screen === 'play' || hud.screen === 'pause' || hud.screen === 'level_clear'}
              onSelectSlot={handleSelectSlot}
              onSaveToSlot={handleManualSave}
              onResumeSlotRun={handleResumeSlotRun}
              onResetSlot={handleResetSlot}
              onClose={() => setSaveSlotsOpen(false)}
            />
          )}
        </div>
      </main>

      {/* Bottom Interactive Controls Deck */}
      <footer
        onContextMenu={(e) => e.preventDefault()}
        className="w-full max-w-[1160px] mx-auto px-3 sm:px-6 py-2.5 flex flex-wrap items-center justify-center gap-3.5 border-t border-slate-800/80 bg-[#090b16] touch-none select-none"
      >
        <VirtualJoystick
          size="sm"
          disabled={hud.screen !== 'play' || hud.storyActive}
          onChange={handleJoystickChange}
        />

        <AbilityButton
          label="Saltar"
          title="Saltar (W / Espacio)"
          keyCap="ESP"
          size="sm"
          progress={1}
          ringColor="#34d399"
          ready={true}
          baseClass="bg-emerald-950/90 text-emerald-200 border-emerald-400/60 hover:bg-emerald-900"
          readyGlowClass="shadow-[0_0_12px_rgba(52,211,153,0.3)]"
          onPointerDown={(e) => {
            e.preventDefault();
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // Ignore
            }
            engineRef.current?.setTouchHold('jump', true);
          }}
          onPointerUp={(e) => {
            try {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                e.currentTarget.releasePointerCapture(e.pointerId);
              }
            } catch {
              // Ignore
            }
            engineRef.current?.setTouchHold('jump', false);
          }}
          onPointerCancel={() => engineRef.current?.setTouchHold('jump', false)}
          onLostPointerCapture={() => engineRef.current?.setTouchHold('jump', false)}
        >
          <ArrowUp className="w-4 h-4" />
        </AbilityButton>

        <AbilityButton
          label="Espada"
          title="Espada (J / X)"
          keyCap="J"
          size="sm"
          progress={1}
          ringColor="#22d3ee"
          ready={true}
          baseClass="bg-cyan-950/90 text-cyan-200 border-cyan-400/60 hover:bg-cyan-900"
          readyGlowClass="shadow-[0_0_12px_rgba(34,211,238,0.3)]"
          onPointerDown={() => engineRef.current?.triggerTouchAction('atk')}
        >
          <Sword className="w-4 h-4" />
        </AbilityButton>

        <AbilityButton
          label="Arco de luz"
          title="Arco de luz (L / F)"
          keyCap="L"
          size="sm"
          progress={hud.maxArrows > 0 ? hud.arrows / hud.maxArrows : 0}
          ringColor="#f59e0b"
          ready={hud.screen !== 'play' || hud.arrows > 0}
          badge={hud.arrows}
          baseClass="bg-amber-950/90 text-amber-200 border-amber-400/60 hover:bg-amber-900"
          readyGlowClass="shadow-[0_0_12px_rgba(245,158,11,0.3)]"
          onPointerDown={() => engineRef.current?.triggerTouchAction('bow')}
        >
          <BowIcon className="w-4 h-4" />
        </AbilityButton>

        <AbilityButton
          label="Esquive"
          title="Esquive (Shift / C)"
          keyCap="SHF"
          size="sm"
          progress={hud.dashCdRatio}
          ringColor="#38bdf8"
          ready={hud.screen !== 'play' || hud.dashReady}
          baseClass="bg-sky-950/90 text-sky-200 border-sky-400/60 hover:bg-sky-900"
          readyGlowClass="shadow-[0_0_12px_rgba(56,189,248,0.3)]"
          onPointerDown={() => engineRef.current?.triggerTouchAction('dash')}
        >
          <Wind className="w-4 h-4" />
        </AbilityButton>

        <AbilityButton
          label="Golpe Meteoro"
          title="Golpe Meteoro (E / U)"
          keyCap="E"
          size="sm"
          progress={hud.slamReady}
          ringColor="#c084fc"
          ready={hud.screen !== 'play' || hud.slamReady >= 1}
          baseClass="bg-purple-950/90 text-purple-200 border-purple-400/60 hover:bg-purple-900"
          readyGlowClass="shadow-[0_0_12px_rgba(192,132,252,0.3)]"
          onPointerDown={() => engineRef.current?.triggerTouchAction('slam')}
        >
          <Flame className="w-4 h-4" />
        </AbilityButton>

        <AbilityButton
          label="Humor"
          title="Humor (K / Z)"
          keyCap="K"
          size="sm"
          progress={hud.humorReady}
          ringColor="#fde047"
          ready={hud.screen !== 'play' || hud.humorReady >= 1}
          baseClass="bg-yellow-950/90 text-yellow-200 border-yellow-400/60 hover:bg-yellow-900"
          readyGlowClass="shadow-[0_0_12px_rgba(250,204,21,0.3)]"
          onPointerDown={() => engineRef.current?.triggerTouchAction('hum')}
        >
          <Laugh className="w-4 h-4" />
        </AbilityButton>

        <AbilityButton
          label="Segunda Fase"
          title="Segunda Fase (Q / V)"
          keyCap="Q"
          size="sm"
          progress={hud.heroPhase2 ? hud.heroPhase2Ratio : hud.heroPower / 100}
          ringColor="#facc15"
          active={hud.heroPhase2}
          ready={hud.screen === 'play' && hud.heroPower >= 100}
          badge="II"
          baseClass="bg-amber-950/90 text-amber-200 border-amber-400/60 hover:bg-amber-900"
          readyGlowClass="shadow-[0_0_14px_rgba(251,191,36,0.45)]"
          onPointerDown={() => engineRef.current?.triggerTouchAction('phase2')}
        >
          <Zap className="w-4 h-4" />
        </AbilityButton>

        <button
          type="button"
          aria-label={hud.screen === 'pause' ? 'Continuar' : 'Pausa'}
          title={hud.screen === 'pause' ? 'Continuar (P)' : 'Pausa (P)'}
          onClick={() => engineRef.current?.togglePause()}
          disabled={!isPlayingOrPaused}
          className="w-10 h-10 rounded-full bg-slate-900 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed border border-slate-700 text-slate-200 flex items-center justify-center transition-colors active:scale-90 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
        >
          {hud.screen === 'pause' ? <Play className="w-4 h-4 text-amber-400" /> : <Pause className="w-4 h-4" />}
        </button>

        <button
          type="button"
          aria-label={saveStore.muted ? 'Activar sonido' : 'Silenciar sonido'}
          title={saveStore.muted ? 'Activar sonido (M)' : 'Silenciar sonido (M)'}
          onClick={toggleMute}
          className="w-10 h-10 rounded-full bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 flex items-center justify-center transition-colors active:scale-90 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
        >
          {saveStore.muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
        </button>
      </footer>
    </div>
  );
}
