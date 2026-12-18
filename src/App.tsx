import { useCallback, useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { MotionConfig, motion } from 'motion/react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Gavel,
  LayoutGrid,
  Lock,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { BottomControlBar } from './components/BottomControlBar';
import { BulletCursorOverlay } from './components/BulletCursorOverlay';
import { CHAR_HEAD_SCALE } from './components/CharacterSprite';
import { GlassShatterOverlay } from './components/GlassShatterOverlay';
import { LessonBookView } from './components/LessonBookView';
import { LogicBoardView } from './components/LogicBoardView';
import { OptionsView } from './components/OptionsView';
import { PracticeTrialView } from './components/PracticeTrialView';
import { StageBackdrop, type ExtendedStageId } from './components/StageBackdrop';
import { StoryModeView } from './components/StoryModeView';
import { UnifiedHeader } from './components/UnifiedHeader';
import { UniversalHelpModal, type HelpContextId } from './components/UniversalHelpModal';
import alexNormalImg from './assets/sprites/alex_normal.png';
import dimitriNormalImg from './assets/sprites/dimitri_normal.png';
import hanaNormalImg from './assets/sprites/hana_normal.png';
import lukasNormalImg from './assets/sprites/lukas_normal.png';
import marcoNormalImg from './assets/sprites/marco_normal.png';
import mylesNormalImg from './assets/sprites/myles_normal.png';
import roseNormalImg from './assets/sprites/rose_normal.png';
import soraNormalImg from './assets/sprites/sora_normal.png';
import { soundEngine } from './lib/audio';
import { preloadAllGameAssets } from './lib/preloadAssets';
import {
  auth,
  loadRemoteUserProgress,
  saveRemoteUserProgress,
  testConnection,
} from './lib/firebase';
import {
  DEFAULT_SAVE_STATE,
  loadLocalSave,
  persistLocalSave,
} from './lib/storage';
import type {
  AccessibilitySettings,
  AppSection,
  CharacterId,
  CompetencyId,
  LocalSaveState,
  LogicBoardSnapshot,
  StorySaveSlot,
} from './types/app';

const START_CAST_NORMAL = [
  { name: 'Rose', src: roseNormalImg },
  { name: 'Marco', src: marcoNormalImg },
  { name: 'Hana', src: hanaNormalImg },
  { name: 'Dimitri', src: dimitriNormalImg },
  { name: 'Sora', src: soraNormalImg },
  { name: 'Myles', src: mylesNormalImg },
  { name: 'Lukas', src: lukasNormalImg },
];

interface MenuItem {
  id: Exclude<AppSection, 'title' | 'hub'> | 'story';
  label: string;
  caption: string;
  previewStage: ExtendedStageId;
  phaseTag: string;
  locked?: boolean;
  icon: 'story' | 'book' | 'board' | 'trial' | 'options';
}

const MENU_ITEMS: MenuItem[] = [
  {
    id: 'story',
    label: 'Story Mode',
    caption: 'Begin a Story Mode chapter or inspect up to 3 local save slots stored in your browser.',
    previewStage: 'lockdown',
    phaseTag: 'STORY & SAVES',
    icon: 'story',
  },
  {
    id: 'lessons',
    label: 'Review Lessons',
    caption: 'Slide open your Logic Notebook, browse sticky-note modules, and check your mastery.',
    previewStage: 'archive',
    phaseTag: 'STUDY ARCHIVE',
    icon: 'book',
  },
  {
    id: 'board',
    label: 'Logic Board',
    caption: 'Pin propositions on your corkboard, wire Logic Strings, and inspect truth tables.',
    previewStage: 'server',
    phaseTag: 'INVESTIGATION',
    icon: 'board',
  },
  {
    id: 'practice',
    label: 'Practice Trials',
    caption: 'Enter Classic or Endless courtroom trials across every logic competency.',
    previewStage: 'tribunal',
    phaseTag: 'CLASS TRIAL',
    icon: 'trial',
  },
  {
    id: 'options',
    label: 'Options',
    caption: 'Configure Light/Dark theme, color accessibility filters, audio cues, and save files.',
    previewStage: 'forum',
    phaseTag: 'SYSTEM & SAVES',
    icon: 'options',
  },
];

function renderMenuIcon(icon: MenuItem['icon'], locked?: boolean) {
  const cls = 'h-4 w-4 icon-outline-fill shrink-0';
  if (locked) {
    return <Lock className={cls} />;
  }
  switch (icon) {
    case 'story':
      return <Sparkles className={cls} />;
    case 'book':
      return <BookOpen className={cls} />;
    case 'board':
      return <LayoutGrid className={cls} />;
    case 'trial':
      return <Gavel className={cls} />;
    case 'options':
      return <SlidersHorizontal className={cls} />;
  }
}

export default function App() {
  const [section, setSection] = useState<AppSection>('title');
  const [menuEntered, setMenuEntered] = useState(false);
  const [isShattering, setIsShattering] = useState(false);
  const [shatterOrigin, setShatterOrigin] = useState<{ x: number; y: number }>({
    x: 50,
    y: 58,
  });
  const [hoveredIdx, setHoveredIdx] = useState(1);
  const [isMenuExiting, setIsMenuExiting] = useState(false);
  const [rightCastIdx, setRightCastIdx] = useState(() =>
    Math.floor(Math.random() * START_CAST_NORMAL.length)
  );
  const [saveState, setSaveState] = useState<LocalSaveState>(() => loadLocalSave());
  const [assetsReady, setAssetsReady] = useState(false);
  const [disclaimerDone, setDisclaimerDone] = useState(false);
  const [preloadProgress, setPreloadProgress] = useState({ loaded: 0, total: 1 });
  const [user, setUser] = useState<User | null>(null);
  const [trialCompetency, setTrialCompetency] = useState<CompetencyId>('mixed');
  const [helpOpen, setHelpOpen] = useState(false);

  const shatterTimersRef = useRef<number[]>([]);
  const menuExitTimerRef = useRef<number | null>(null);

  const clearShatterTimers = useCallback(() => {
    shatterTimersRef.current.forEach((id) => window.clearTimeout(id));
    shatterTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearShatterTimers();
      if (menuExitTimerRef.current !== null) {
        window.clearTimeout(menuExitTimerRef.current);
      }
    };
  }, [clearShatterTimers]);

  const triggerTitleShot = useCallback(
    (clientX?: number, clientY?: number) => {
      if (isShattering || menuEntered) return;

      const xPct =
        typeof clientX === 'number' && window.innerWidth > 0
          ? Math.max(4, Math.min(96, (clientX / window.innerWidth) * 100))
          : 50;
      const yPct =
        typeof clientY === 'number' && window.innerHeight > 0
          ? Math.max(4, Math.min(96, (clientY / window.innerHeight) * 100))
          : 58;

      setShatterOrigin({ x: xPct, y: yPct });
      soundEngine.playGunshotShatter();
      setIsShattering(true);

      const swapDelay = saveState.accessibility.reducedMotion ? 80 : 320;
      const finishDelay = saveState.accessibility.reducedMotion ? 220 : 720;

      const t1 = window.setTimeout(() => {
        setMenuEntered(true);
      }, swapDelay);
      const t2 = window.setTimeout(() => {
        setIsShattering(false);
      }, finishDelay);

      shatterTimersRef.current = [t1, t2];
    },
    [isShattering, menuEntered, saveState.accessibility.reducedMotion]
  );

  // Universal select SFX (sword unsheathe) for all menu selections, with slide-out before Review Lessons
  const launchMenuItem = useCallback(
    (item: MenuItem) => {
      if (item.locked) {
        soundEngine.playBack();
        return;
      }
      soundEngine.playSelect();
      setTrialCompetency('mixed');
      if (item.id === 'lessons' && !saveState.accessibility.reducedMotion) {
        setIsMenuExiting(true);
        if (menuExitTimerRef.current !== null) {
          window.clearTimeout(menuExitTimerRef.current);
        }
        menuExitTimerRef.current = window.setTimeout(() => {
          setIsMenuExiting(false);
          setSection('lessons');
        }, 260);
      } else {
        setSection(item.id);
      }
    },
    [saveState.accessibility.reducedMotion]
  );

  // Preload all sprites, stage images, and web fonts before revealing startup disclaimer
  useEffect(() => {
    let active = true;
    preloadAllGameAssets((prog) => {
      if (active) setPreloadProgress(prog);
    }).then(() => {
      if (active) setAssetsReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // ~5s black startup disclaimer (slow fade in -> hold -> fade out to black) before Title Screen
  useEffect(() => {
    if (!assetsReady || disclaimerDone) return;
    const timer = window.setTimeout(() => {
      setDisclaimerDone(true);
    }, 5100);
    return () => window.clearTimeout(timer);
  }, [assetsReady, disclaimerDone]);

  // Global Universal F1 Help mechanism + capture Escape while Help is open
  useEffect(() => {
    const onCaptureKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F1') {
        e.preventDefault();
        e.stopPropagation();
        soundEngine.playSelect();
        setHelpOpen((prev) => !prev);
        return;
      }
      if (helpOpen && e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        soundEngine.playBack();
        setHelpOpen(false);
      }
    };
    const onOpenHelpEvent = () => {
      soundEngine.playSelect();
      setHelpOpen(true);
    };
    window.addEventListener('keydown', onCaptureKeyDown, true);
    window.addEventListener('open-universal-help', onOpenHelpEvent);
    return () => {
      window.removeEventListener('keydown', onCaptureKeyDown, true);
      window.removeEventListener('open-universal-help', onOpenHelpEvent);
    };
  }, [helpOpen]);

  // Press any key on Title Screen to shoot & shatter into the game menu
  useEffect(() => {
    if (!assetsReady || !disclaimerDone || section !== 'title' || menuEntered || helpOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.key === 'Tab' || e.key === 'F1') return;
      triggerTitleShot();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [assetsReady, disclaimerDone, section, menuEntered, helpOpen, triggerTitleShot]);

  // Arrow-key + Enter + Escape navigation on the game main menu
  useEffect(() => {
    if (section !== 'title' || !menuEntered || helpOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        soundEngine.playMenuHover();
        setHoveredIdx((i) => (i + 1) % MENU_ITEMS.length);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        soundEngine.playMenuHover();
        setHoveredIdx((i) => (i - 1 + MENU_ITEMS.length) % MENU_ITEMS.length);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const item = MENU_ITEMS[hoveredIdx];
        if (item) {
          launchMenuItem(item);
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        soundEngine.playBack();
        setMenuEntered(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [section, menuEntered, helpOpen, hoveredIdx, launchMenuItem]);

  // Apply Accessibility & Theme classes on <html>
  useEffect(() => {
    const root = document.documentElement;
    const { accessibility } = saveState;
    if (accessibility.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.classList.toggle('a11y-large-text', accessibility.largeText);
    root.classList.toggle('a11y-high-contrast', accessibility.highContrast);
    root.classList.toggle('a11y-reduced-motion', accessibility.reducedMotion);
    root.classList.remove('cvd-protanopia', 'cvd-deuteranopia', 'cvd-tritanopia');
    if (accessibility.cvd !== 'none') {
      root.classList.add(`cvd-${accessibility.cvd}`);
    }
    soundEngine.configure(accessibility.sfxEnabled, accessibility.sfxVolume);
  }, [saveState.accessibility]);

  useEffect(() => {
    persistLocalSave(saveState);
  }, [saveState]);

  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        try {
          const remote = await loadRemoteUserProgress(nextUser.uid);
          if (remote) {
            setSaveState((prev) => ({
              ...prev,
              completedModules: Array.from(
                new Set([...prev.completedModules, ...remote.completedModules])
              ).slice(0, 6),
              classicBestPercent: Math.max(
                prev.classicBestPercent,
                remote.classicBestPercent
              ),
              endlessHighScore: Math.max(
                prev.endlessHighScore,
                remote.endlessHighScore
              ),
              totalAnswered: Math.max(prev.totalAnswered, remote.totalAnswered),
            }));
          }
        } catch {
          // Non-fatal if user progress document doesn't exist yet
        }
      }
    });
    return unsub;
  }, []);

  const syncProgressToRemote = (next: LocalSaveState) => {
    if (!user) return;
    saveRemoteUserProgress({
      uid: user.uid,
      completedModules: next.completedModules,
      classicBestPercent: next.classicBestPercent,
      endlessHighScore: next.endlessHighScore,
      totalAnswered: next.totalAnswered,
    }).catch(() => undefined);
  };

  const handleRecordWarmup = (itemId: string, selectedIndex: number) => {
    setSaveState((prev) => {
      if (prev.moduleWarmupAnswers[itemId] !== undefined) {
        return prev;
      }
      return {
        ...prev,
        moduleWarmupAnswers: {
          ...prev.moduleWarmupAnswers,
          [itemId]: selectedIndex,
        },
      };
    });
  };

  const handleAdvanceModuleSet = (
    moduleId: string,
    nextSetIndex: number,
    nextQuestionIds: string[]
  ) => {
    setSaveState((prev) => {
      const updatedAnswers = { ...prev.moduleWarmupAnswers };
      for (const qid of nextQuestionIds) {
        delete updatedAnswers[qid];
      }
      return {
        ...prev,
        moduleWarmupAnswers: updatedAnswers,
        moduleSetIndices: {
          ...(prev.moduleSetIndices ?? {}),
          [moduleId]: nextSetIndex,
        },
      };
    });
  };

  const handleCompleteModule = (moduleId: string) => {
    setSaveState((prev) => {
      if (prev.completedModules.includes(moduleId)) return prev;
      const next: LocalSaveState = {
        ...prev,
        completedModules: [...prev.completedModules, moduleId].slice(0, 6),
      };
      syncProgressToRemote(next);
      return next;
    });
  };

  const handleSaveBoard = (board: LogicBoardSnapshot) => {
    setSaveState((prev) => ({ ...prev, customBoard: board }));
  };

  const handleRecordTrialResult = (
    mode: 'classic' | 'endless',
    competency: CompetencyId,
    score: number,
    total: number
  ) => {
    setSaveState((prev) => {
      const percent = total > 0 ? Math.round((score / total) * 100) : 0;
      const prevTopicPercent = prev.topicBestPercents?.[competency] ?? 0;
      const prevTopicEndless = prev.topicEndlessHighScores?.[competency] ?? 0;
      const next: LocalSaveState = {
        ...prev,
        classicBestPercent:
          mode === 'classic'
            ? Math.max(prev.classicBestPercent, percent)
            : prev.classicBestPercent,
        endlessHighScore:
          mode === 'endless'
            ? Math.max(prev.endlessHighScore, score)
            : prev.endlessHighScore,
        topicBestPercents:
          mode === 'classic'
            ? {
                ...(prev.topicBestPercents ?? {}),
                [competency]: Math.max(prevTopicPercent, percent),
              }
            : prev.topicBestPercents,
        topicEndlessHighScores:
          mode === 'endless'
            ? {
                ...(prev.topicEndlessHighScores ?? {}),
                [competency]: Math.max(prevTopicEndless, score),
              }
            : prev.topicEndlessHighScores,
        totalAnswered: prev.totalAnswered + total,
      };
      syncProgressToRemote(next);
      return next;
    });
  };

  const handleRecordTrialFailure = () => {
    setSaveState((prev) => ({
      ...prev,
      trialFailures: (prev.trialFailures ?? 0) + 1,
    }));
  };

  const handleUpdateAccessibility = (patch: Partial<AccessibilitySettings>) => {
    setSaveState((prev) => ({
      ...prev,
      accessibility: { ...prev.accessibility, ...patch },
    }));
  };

  const handleResetProgress = () => {
    setSaveState((prev) => ({
      ...DEFAULT_SAVE_STATE,
      accessibility: prev.accessibility,
    }));
  };

  const handleSaveStorySlot = (slot: StorySaveSlot) => {
    const key = String(slot.slotIndex) as '1' | '2' | '3';
    setSaveState((prev) => ({
      ...prev,
      storySaveSlots: {
        ...(prev.storySaveSlots ?? {}),
        [key]: slot,
      },
    }));
  };

  const handleDeleteStorySlot = (slotKey: '1' | '2' | '3') => {
    setSaveState((prev) => {
      const nextSlots = { ...(prev.storySaveSlots ?? {}) };
      delete nextSlots[slotKey];
      return { ...prev, storySaveSlots: nextSlots };
    });
  };

  const returnToMainMenu = () => {
    soundEngine.playBack();
    setIsMenuExiting(false);
    setMenuEntered(true);
    setSection('title');
  };

  const returnToTitleScreen = (silent = false) => {
    clearShatterTimers();
    if (!silent) {
      soundEngine.playBack();
    }
    setIsShattering(false);
    setIsMenuExiting(false);
    setMenuEntered(false);
    setRightCastIdx((i) => (i + 1) % START_CAST_NORMAL.length);
    setSection('title');
  };

  const activeRightCast = START_CAST_NORMAL[rightCastIdx] ?? START_CAST_NORMAL[0];
  const activeMenuItem = MENU_ITEMS[hoveredIdx] ?? MENU_ITEMS[0];
  const preloadPercent =
    preloadProgress.total > 0
      ? Math.round((preloadProgress.loaded / preloadProgress.total) * 100)
      : 100;

  const currentHelpContext: HelpContextId =
    section === 'story'
      ? 'story'
      : section === 'lessons'
        ? 'lessons'
        : section === 'board'
          ? 'board'
          : section === 'practice'
            ? 'trial_active'
            : section === 'options'
              ? 'options'
              : menuEntered
                ? 'menu'
                : 'title';

  return (
    <MotionConfig
      reducedMotion={saveState.accessibility.reducedMotion ? 'always' : 'user'}
    >
      <div
        id="app-root-canvas"
        className="min-h-screen bg-slate-100 text-slate-900 dark:bg-slate-950 dark:text-slate-100"
      >
        {/* Custom Bullet Cursor + Fire Click Burst */}
        <BulletCursorOverlay reducedMotion={saveState.accessibility.reducedMotion} />

        {/* Hidden SVG CVD Color Matrices */}
        <svg className="sr-only" aria-hidden="true">
          <defs>
            <filter id="cvd-protanopia-filter">
              <feColorMatrix
                type="matrix"
                values="0.567,0.433,0,0,0 0.558,0.442,0,0,0 0,0.242,0.758,0,0 0,0,0,1,0"
              />
            </filter>
            <filter id="cvd-deuteranopia-filter">
              <feColorMatrix
                type="matrix"
                values="0.625,0.375,0,0,0 0.7,0.3,0,0,0 0,0.3,0.7,0,0 0,0,0,1,0"
              />
            </filter>
            <filter id="cvd-tritanopia-filter">
              <feColorMatrix
                type="matrix"
                values="0.95,0.05,0,0,0 0,0.433,0.567,0,0 0,0.475,0.525,0,0 0,0,0,1,0"
              />
            </filter>
          </defs>
        </svg>

        {/* Gunshot & Shattering Glass Overlay anchored to mouse click coordinates */}
        {isShattering && (
          <GlassShatterOverlay
            impactX={shatterOrigin.x}
            impactY={shatterOrigin.y}
            reducedMotion={saveState.accessibility.reducedMotion}
          />
        )}

        {/* INITIAL ASSET PRELOADER SPLASH */}
        {!assetsReady && (
          <main className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-slate-100 px-6 text-slate-900 dark:bg-slate-950 dark:text-white">
            <div className="thh-grid-overlay pointer-events-none absolute inset-0" />
            <div className="relative z-10 w-full max-w-md space-y-5 text-center">
              <div className="font-display text-3xl font-extrabold italic tracking-tight uppercase sm:text-4xl">
                LOCKDOWN
              </div>
              <div className="aa-notched-sm border border-amber-500/60 bg-white/90 px-4 py-1.5 font-serif-title text-xs font-bold tracking-[0.24em] text-orange-700 uppercase dark:bg-slate-900/90 dark:text-amber-300">
                LOGIC GATES
              </div>
              <div className="mt-4 space-y-2">
                <div className="h-3 w-full overflow-hidden rounded-full border border-slate-300 bg-slate-200 dark:border-slate-700 dark:bg-slate-900">
                  <div
                    className="h-full bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 transition-[width] duration-150"
                    style={{ width: `${preloadPercent}%` }}
                  />
                </div>
                <div className="flex items-center justify-between font-mono text-xs text-slate-600 dark:text-slate-400">
                  <span>Loading Sprites &amp; Stage Assets...</span>
                  <span className="tabular-nums font-bold">
                    {preloadProgress.loaded}/{preloadProgress.total} ({preloadPercent}%)
                  </span>
                </div>
              </div>
            </div>
          </main>
        )}

        {/* STARTUP ~5s DISCLAIMER SCREEN (Slow Fade In from Black -> Hold -> Fade Out to Black) */}
        {assetsReady && !disclaimerDone && (
          <main className="fixed inset-0 z-50 flex min-h-screen w-full items-center justify-center overflow-hidden bg-black px-6 text-slate-100 select-none">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 1, 0] }}
              transition={{
                duration: 5.0,
                times: [0, 0.2, 0.8, 1],
                ease: 'easeInOut',
              }}
              className="mx-auto max-w-2xl space-y-6 text-center"
            >
              <div className="space-y-1.5">
                <div className="font-mono text-xs font-bold tracking-[0.35em] text-amber-400 uppercase">
                  Notice &amp; Disclaimer
                </div>
                <div className="mx-auto h-px w-32 bg-gradient-to-r from-transparent via-amber-400/70 to-transparent" />
              </div>

              <div className="space-y-4 text-xs leading-relaxed text-slate-300 sm:text-sm">
                <p>
                  This instructional material is created as an academic requirement of PC 213, University of Cebu - Lapu-Lapu and Mandaue (A.Y. 2026–2027). It is a non-profit, General Mathematics academic work used strictly for educational purposes under the Fair Use provisions of Republic Act No. 8293 (Sections 184 and 185).
                </p>
                <p className="text-slate-200">
                  All characters, names, organizations, institutions, events, and scenarios depicted in this game are works of fiction. Any resemblance to actual persons, living or dead, institutions, or real-world events is purely coincidental.
                </p>
              </div>
            </motion.div>
          </main>
        )}

        {/* SCREEN 1: CLEAN ANIMATED "PRESS ANY KEY" TITLE SCREEN */}
        {assetsReady && disclaimerDone && (section === 'title' || section === 'hub') && !menuEntered && (
          <main
            onClick={(e: ReactMouseEvent<HTMLElement>) => {
              triggerTitleShot(e.clientX, e.clientY);
            }}
            className="relative flex min-h-screen w-full cursor-pointer items-center justify-center overflow-hidden bg-slate-100 text-slate-900 dark:bg-slate-950 dark:text-white"
          >
            <StageBackdrop stage="lockdown" />

            {/* Flanking Normal-Variant Character Sprites: Alex (Left) & One Random Cast Member (Right) */}
            <motion.img
              src={alexNormalImg}
              alt="Alex normal stance"
              style={{ transformOrigin: 'bottom center' }}
              initial={{ x: -80, opacity: 0.9 }}
              animate={
                isShattering
                  ? { x: -24, y: 8, scale: 1.04 }
                  : { x: 0, y: 0, scale: 1, opacity: 1 }
              }
              transition={{ type: 'spring', stiffness: 190, damping: 22 }}
              className="pointer-events-none fixed bottom-[-10px] left-[-4%] z-[7] h-[56vh] w-auto select-none object-contain object-bottom opacity-95 drop-shadow-[0_14px_30px_rgba(0,0,0,0.65)] sm:left-0 sm:h-[64vh] lg:left-[3%] lg:h-[70vh]"
            />

            <motion.img
              key={activeRightCast.name}
              src={activeRightCast.src}
              alt={`${activeRightCast.name} normal stance`}
              style={{ transformOrigin: 'bottom center' }}
              initial={{
                x: 64,
                scale: CHAR_HEAD_SCALE[activeRightCast.name as Exclude<CharacterId, 'AXIOM'>] ?? 1,
              }}
              animate={
                isShattering
                  ? {
                      x: 24,
                      y: 8,
                      scale:
                        (CHAR_HEAD_SCALE[activeRightCast.name as Exclude<CharacterId, 'AXIOM'>] ?? 1) *
                        1.04,
                    }
                  : {
                      x: 0,
                      y: 0,
                      scale: CHAR_HEAD_SCALE[activeRightCast.name as Exclude<CharacterId, 'AXIOM'>] ?? 1,
                    }
              }
              transition={{ type: 'spring', stiffness: 200, damping: 22 }}
              className="pointer-events-none fixed right-[-5%] bottom-[-10px] z-[7] h-[56vh] w-auto select-none object-contain object-bottom opacity-95 drop-shadow-[0_14px_30px_rgba(0,0,0,0.65)] sm:right-0 sm:h-[64vh] lg:right-[3%] lg:h-[70vh]"
            />

            {/* Faint Grid + Lighter Yellow-to-Orange Gradient Layered ABOVE Both Characters and Background */}
            <div
              aria-hidden="true"
              className="thh-grid-overlay pointer-events-none absolute inset-0 z-[6]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-[6] bg-gradient-to-br from-yellow-300/14 via-amber-400/10 to-orange-600/22 dark:from-yellow-500/10 dark:via-amber-600/14 dark:to-orange-950/48"
            />

            <motion.div
              animate={
                isShattering
                  ? { x: [0, -7, 7, -4, 0], y: [0, 5, -5, 3, 0], scale: 1.03 }
                  : { x: 0, y: 0, scale: 1 }
              }
              transition={{ duration: 0.24 }}
              className="relative z-10 mx-auto flex w-full max-w-2xl flex-col items-center px-6 py-12 text-center"
            >
              <div className="relative inline-flex flex-col items-center">
                {/* Crosshair Target Emblem */}
                <motion.svg
                  initial={{ y: -24, scale: 1.5, rotate: -45 }}
                  animate={{ y: 0, scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 220, damping: 18 }}
                  viewBox="0 0 48 48"
                  aria-hidden="true"
                  className="mb-2 h-10 w-10 text-orange-700 drop-shadow-[0_0_12px_rgba(251,191,36,0.7)] dark:text-amber-300"
                >
                  <circle cx="24" cy="24" r="14" fill="none" stroke="currentColor" strokeWidth="2.5" />
                  <circle cx="24" cy="24" r="5" fill="currentColor" />
                  <line x1="24" y1="2" x2="24" y2="14" stroke="currentColor" strokeWidth="2.5" />
                  <line x1="24" y1="34" x2="24" y2="46" stroke="currentColor" strokeWidth="2.5" />
                  <line x1="2" y1="24" x2="14" y2="24" stroke="currentColor" strokeWidth="2.5" />
                  <line x1="34" y1="24" x2="46" y2="24" stroke="currentColor" strokeWidth="2.5" />
                </motion.svg>

                {/* Kinetic Slanted LOCKDOWN Display Lockup */}
                <motion.h1
                  initial={{ x: -56, skewX: -12 }}
                  animate={{ x: 0, skewX: -6 }}
                  transition={{ type: 'spring', stiffness: 240, damping: 20 }}
                  className="font-display text-5xl font-extrabold italic tracking-tight text-white sm:text-7xl"
                  style={{
                    textShadow:
                      '0 4px 0 #090D16, 4px 6px 0 #C2410C, 0 16px 32px rgba(0, 0, 0, 0.72)',
                  }}
                >
                  LOCKDOWN
                </motion.h1>

                {/* Beveled Gold-Trimmed Subtitle Plaque */}
                <motion.div
                  initial={{ x: 48, scaleX: 0.85 }}
                  animate={{ x: 0, scaleX: 1 }}
                  transition={{ type: 'spring', stiffness: 240, damping: 22, delay: 0.08 }}
                  className="aa-notched-sm sheen-sweep relative mt-3 overflow-hidden border-2 border-amber-500 bg-white/95 px-9 py-2 backdrop-blur-sm dark:border-amber-300/90 dark:bg-slate-950/90"
                >
                  <span className="relative z-10 font-serif-title text-base font-bold tracking-[0.26em] text-orange-700 uppercase dark:text-amber-200 sm:text-xl">
                    LOGIC GATES
                  </span>
                </motion.div>
              </div>

              {/* Centered Revolver Cylinder + Outer Reticle + Centered "Press Any Key" */}
              <motion.div
                initial={{ y: 36, scale: 0.88 }}
                animate={{ y: 0, scale: 1 }}
                transition={{ type: 'spring', stiffness: 210, damping: 20, delay: 0.12 }}
                className="relative mt-10 flex h-52 w-full max-w-md items-center justify-center"
              >
                <svg
                  viewBox="0 0 200 200"
                  aria-hidden="true"
                  className="reticle-spin-slow pointer-events-none absolute inset-0 m-auto h-52 w-52 text-slate-900/75 dark:text-white/80"
                >
                  <circle
                    cx="100"
                    cy="100"
                    r="88"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeDasharray="60 18 22 18"
                  />
                  <circle
                    cx="100"
                    cy="100"
                    r="74"
                    fill="none"
                    stroke="#F59E0B"
                    strokeWidth="1.5"
                    strokeDasharray="10 10"
                  />
                </svg>

                <svg
                  viewBox="0 0 140 140"
                  aria-hidden="true"
                  className="cylinder-spin-slow pointer-events-none absolute inset-0 m-auto h-36 w-36 drop-shadow-[0_10px_28px_rgba(234,88,12,0.65)]"
                >
                  <circle cx="70" cy="70" r="60" fill="#EA580C" stroke="#FEF08A" strokeWidth="3" />
                  <circle cx="70" cy="70" r="10" fill="#090D16" />
                  {[0, 60, 120, 180, 240, 300].map((deg) => {
                    const rad = (deg * Math.PI) / 180;
                    const cx = 70 + Math.cos(rad) * 35;
                    const cy = 70 + Math.sin(rad) * 35;
                    return (
                      <circle
                        key={deg}
                        cx={cx}
                        cy={cy}
                        r="13"
                        fill="#090D16"
                        stroke="#FDE68A"
                        strokeWidth="1.5"
                      />
                    );
                  })}
                </svg>

                <motion.button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    triggerTitleShot(e.clientX, e.clientY);
                  }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.96 }}
                  className="aa-notched-sm soft-breathe-glow sheen-sweep relative z-10 overflow-hidden border-2 border-yellow-200 bg-gradient-to-r from-yellow-400 via-amber-500 to-orange-600 px-8 py-3 shadow-[0_10px_30px_rgba(0,0,0,0.75)]"
                >
                  <span className="relative z-10 font-display text-sm font-extrabold tracking-[0.2em] text-slate-950 uppercase sm:text-base whitespace-nowrap">
                    Press Any Key
                  </span>
                </motion.button>
              </motion.div>
            </motion.div>
          </main>
        )}

        {/* SCREEN 2: ANIMATED ASYMMETRIC MAIN MENU (SINGLE UNIFIED BACKGROUND + BIG SPINNING RETICLE) */}
        {assetsReady && disclaimerDone && (section === 'title' || section === 'hub') && menuEntered && (
          <main className="relative flex min-h-screen w-full flex-col justify-between overflow-hidden bg-amber-50 text-slate-900 dark:bg-[#0D0704] dark:text-white">
            <StageBackdrop stage="lockdown" />
            <div className="thh-grid-overlay pointer-events-none absolute inset-0 z-[1]" />

            {/* Large Centered Spinning Bullet Reticle & Revolver Cylinder Backdrop */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-[2] flex items-center justify-center overflow-hidden"
            >
              <svg
                viewBox="0 0 240 240"
                className="reticle-spin-slow h-[460px] w-[460px] text-orange-700/20 dark:text-amber-300/18 lg:h-[620px] lg:w-[620px]"
              >
                <circle
                  cx="120"
                  cy="120"
                  r="108"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeDasharray="72 20 28 20"
                />
                <circle
                  cx="120"
                  cy="120"
                  r="90"
                  fill="none"
                  stroke="#F59E0B"
                  strokeOpacity="0.45"
                  strokeWidth="1.5"
                  strokeDasharray="12 10"
                />
                <line x1="120" y1="2" x2="120" y2="28" stroke="currentColor" strokeWidth="2" />
                <line x1="120" y1="212" x2="120" y2="238" stroke="currentColor" strokeWidth="2" />
                <line x1="2" y1="120" x2="28" y2="120" stroke="currentColor" strokeWidth="2" />
                <line x1="212" y1="120" x2="238" y2="120" stroke="currentColor" strokeWidth="2" />
              </svg>

              <svg
                viewBox="0 0 160 160"
                className="cylinder-spin-slow absolute h-[320px] w-[320px] opacity-22 dark:opacity-20 lg:h-[430px] lg:w-[430px]"
              >
                <circle cx="80" cy="80" r="68" fill="#EA580C" stroke="#FDE047" strokeWidth="2.5" />
                <circle cx="80" cy="80" r="12" fill="#090D16" />
                {[0, 60, 120, 180, 240, 300].map((deg) => {
                  const rad = (deg * Math.PI) / 180;
                  const cx = 80 + Math.cos(rad) * 40;
                  const cy = 80 + Math.sin(rad) * 40;
                  return (
                    <circle
                      key={deg}
                      cx={cx}
                      cy={cy}
                      r="14.5"
                      fill="#090D16"
                      stroke="#FDE68A"
                      strokeWidth="1.5"
                    />
                  );
                })}
              </svg>
            </div>

            {/* Left Structural Crosshair Rail */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 bottom-12 left-7 z-[5] hidden w-px bg-gradient-to-b from-yellow-300 via-amber-400 to-orange-500 opacity-70 sm:block"
            />

            {/* Top Slanted MAIN MENU Banner + Back to Title + Progress Summary */}
            <motion.div
              animate={isMenuExiting ? { y: -72, opacity: 0 } : { y: 0, opacity: 1 }}
              transition={{ duration: 0.22 }}
              className="relative z-20"
            >
              <UnifiedHeader
                title="Main Menu"
                backLabel="Back to Title"
                onBack={() => returnToTitleScreen(false)}
                completedModulesCount={saveState.completedModules.length}
                bestPercent={saveState.classicBestPercent}
              />
            </motion.div>

            {/* Asymmetric 2-Zone Split: Left Menu Strips + Right Curved Preview Card */}
            <div className="relative z-10 grid flex-1 grid-cols-1 items-center gap-6 py-6 lg:grid-cols-12">
              <motion.nav
                aria-label="Game Main Menu"
                animate={isMenuExiting ? { x: -160, opacity: 0 } : { x: 0, opacity: 1 }}
                transition={{ duration: 0.24, ease: 'easeIn' }}
                className="flex flex-col justify-center gap-3 pr-4 lg:col-span-6 lg:pr-8"
              >
                <div className="flex justify-center pl-6 lg:justify-start lg:pl-32">
                  <motion.button
                    type="button"
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.92 }}
                    aria-label="Previous menu option"
                    onClick={() => {
                      soundEngine.playMenuHover();
                      setHoveredIdx((i) => (i - 1 + MENU_ITEMS.length) % MENU_ITEMS.length);
                    }}
                    className="p-1 text-slate-800 transition-colors hover:text-orange-700 dark:text-amber-200 dark:hover:text-amber-300"
                  >
                    <ChevronUp className="h-5 w-5" />
                  </motion.button>
                </div>

                <div className="flex flex-col gap-2.5">
                  {MENU_ITEMS.map((item, idx) => {
                    const active = hoveredIdx === idx;
                    const locked = Boolean(item.locked);
                    return (
                      <motion.button
                        key={item.label}
                        type="button"
                        initial={{ x: -90 }}
                        animate={{ x: active ? 6 : 0 }}
                        transition={{
                          type: 'spring',
                          stiffness: 300,
                          damping: 25,
                          delay: idx * 0.04,
                        }}
                        whileTap={{ scale: 0.985 }}
                        onMouseEnter={() => {
                          soundEngine.playMenuHover();
                          setHoveredIdx(idx);
                        }}
                        onFocus={() => setHoveredIdx(idx)}
                        onClick={() => launchMenuItem(item)}
                        className={`group relative flex items-center justify-between gap-4 py-3.5 pr-6 pl-12 text-left transition-colors duration-150 sm:pl-14 ${
                          locked
                            ? active
                              ? 'aa-notched-sm border-y-2 border-amber-400/70 bg-slate-800/90 text-slate-200 shadow-lg dark:bg-slate-900/95'
                              : 'rounded-r-md border-y border-slate-400/35 bg-slate-200/75 text-slate-600 dark:border-slate-700/60 dark:bg-slate-900/65 dark:text-slate-400'
                            : active
                              ? 'aa-notched-sm border-y-2 border-yellow-200 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 text-slate-950 shadow-[0_8px_28px_rgba(249,115,22,0.45)]'
                              : 'rounded-r-md border-y border-amber-500/35 bg-white/90 text-slate-900 hover:border-orange-500 hover:bg-amber-50/95 dark:border-amber-400/25 dark:bg-[#160D07]/88 dark:text-slate-100 dark:hover:border-orange-400/70 dark:hover:bg-[#23150B]/95'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`absolute left-[21px] hidden h-3.5 w-3.5 rounded-full border-2 transition-all duration-150 sm:block ${
                            locked
                              ? 'border-slate-500 bg-slate-400 dark:bg-slate-700'
                              : active
                                ? 'scale-110 border-slate-950 bg-orange-600 ring-2 ring-white'
                                : 'border-amber-500/70 bg-white group-hover:border-orange-600 dark:border-amber-400/50 dark:bg-slate-950 dark:group-hover:border-amber-300'
                          }`}
                        />

                        <div className="flex items-center gap-3">
                          <span className={`font-mono text-xs font-bold ${active && !locked ? 'text-slate-950/80' : 'opacity-70'}`}>
                            0{idx + 1}
                          </span>
                          <span className={`font-display text-base font-bold tracking-wide uppercase whitespace-nowrap sm:text-lg ${active && !locked ? 'text-slate-950' : ''}`}>
                            {item.label}
                          </span>
                          {locked && (
                            <span className="rounded border border-amber-400/50 bg-amber-500/20 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-amber-800 dark:text-amber-300 whitespace-nowrap">
                              Under Development
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          <span
                            className={`hidden font-mono text-[11px] font-semibold sm:inline ${
                              locked
                                ? 'text-slate-500 dark:text-slate-400'
                                : active
                                  ? 'text-slate-950/85'
                                  : 'text-slate-500 dark:text-amber-200/70'
                            }`}
                          >
                            {item.phaseTag}
                          </span>
                          <span className={active && !locked ? 'text-slate-950' : ''}>
                            {renderMenuIcon(item.icon, locked)}
                          </span>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>

                <div className="flex justify-center pl-6 lg:justify-start lg:pl-32">
                  <motion.button
                    type="button"
                    whileHover={{ y: 2 }}
                    whileTap={{ scale: 0.92 }}
                    aria-label="Next menu option"
                    onClick={() => {
                      soundEngine.playMenuHover();
                      setHoveredIdx((i) => (i + 1) % MENU_ITEMS.length);
                    }}
                    className="p-1 text-slate-800 transition-colors hover:text-orange-700 dark:text-amber-200 dark:hover:text-amber-300"
                  >
                    <ChevronDown className="h-5 w-5" />
                  </motion.button>
                </div>
              </motion.nav>

              {/* Right Zone: Curved Mode Showcase Card */}
              <div className="hidden px-4 lg:col-span-6 lg:flex lg:justify-end lg:pr-0">
                <motion.div
                  initial={{ x: 80 }}
                  animate={isMenuExiting ? { x: 180, opacity: 0 } : { x: 0, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 220, damping: 24 }}
                  className="relative flex h-[430px] w-full max-w-xl items-center overflow-hidden rounded-l-[140px] border-y-2 border-l-4 border-orange-500/85 bg-gradient-to-br from-yellow-50/94 via-amber-50/90 to-orange-100/92 p-10 shadow-[0_0_48px_rgba(249,115,22,0.28)] backdrop-blur-md dark:border-amber-400/85 dark:from-[#1B1108]/92 dark:via-[#140B06]/90 dark:to-[#281308]/92 dark:shadow-[0_0_48px_rgba(245,158,11,0.24)]"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-20 -right-16 h-64 w-64 rounded-full bg-gradient-to-br from-yellow-300/35 via-amber-400/25 to-orange-500/30 blur-2xl dark:from-yellow-400/18 dark:via-amber-500/20 dark:to-orange-600/28"
                  />

                  <motion.div
                    key={activeMenuItem.label}
                    initial={{ x: 24 }}
                    animate={{ x: 0 }}
                    transition={{ type: 'spring', stiffness: 280, damping: 26 }}
                    className="relative z-10 max-w-md space-y-3 pl-8"
                  >
                    <div className="inline-flex items-center gap-1.5 bg-gradient-to-r from-yellow-400 via-amber-500 to-orange-500 px-3 py-0.5 font-mono text-xs font-extrabold tracking-widest text-slate-950 uppercase">
                      {activeMenuItem.locked && <Lock className="h-3 w-3" />}
                      {activeMenuItem.phaseTag}
                    </div>
                    <h2 className="font-display text-3xl font-extrabold tracking-tight text-slate-950 dark:text-white">
                      {activeMenuItem.label}
                    </h2>
                    <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                      {activeMenuItem.caption}
                    </p>
                    <div className="pt-2 font-mono text-xs font-bold text-orange-700 dark:text-amber-300">
                      Endless Best: {saveState.endlessHighScore} · Answered: {saveState.totalAnswered} · Fails: {saveState.trialFailures ?? 0}
                    </div>
                  </motion.div>
                </motion.div>
              </div>
            </div>

            {/* Bottom Control Bar */}
            <BottomControlBar
              leftCaption={activeMenuItem.caption}
              exiting={isMenuExiting}
              controls={[
                { keys: '↑/↓', action: 'Select' },
                { keys: 'Enter', action: 'Confirm' },
                { keys: 'F1', action: 'Help' },
                { keys: 'Esc', action: 'Title' },
              ]}
            />
          </main>
        )}

        {section === 'story' && (
          <motion.div
            initial={{ x: 48 }}
            animate={{ x: 0 }}
            transition={{ type: 'spring', stiffness: 240, damping: 24 }}
          >
            <StoryModeView
              user={user}
              storySaveSlots={saveState.storySaveSlots ?? {}}
              accessibility={saveState.accessibility}
              completedModules={saveState.completedModules}
              classicBestPercent={saveState.classicBestPercent}
              savedWarmupAnswers={saveState.moduleWarmupAnswers}
              moduleSetIndices={saveState.moduleSetIndices ?? {}}
              onRecordWarmup={handleRecordWarmup}
              onAdvanceModuleSet={handleAdvanceModuleSet}
              onCompleteModule={handleCompleteModule}
              onRecordTrialResult={handleRecordTrialResult}
              onRecordFailure={handleRecordTrialFailure}
              onSaveSlot={handleSaveStorySlot}
              onUpdateAccessibility={handleUpdateAccessibility}
              onDeleteSlot={handleDeleteStorySlot}
              onReturnToTitle={() => returnToTitleScreen(true)}
              onBackToMenu={returnToMainMenu}
            />
          </motion.div>
        )}

        {section === 'lessons' && (
          <LessonBookView
            completedModules={saveState.completedModules}
            bestPercent={saveState.classicBestPercent}
            savedWarmupAnswers={saveState.moduleWarmupAnswers}
            moduleSetIndices={saveState.moduleSetIndices ?? {}}
            onRecordWarmup={handleRecordWarmup}
            onAdvanceModuleSet={handleAdvanceModuleSet}
            onCompleteModule={handleCompleteModule}
            onBackToMenu={returnToMainMenu}
            onStartPracticeForCompetency={(comp) => {
              soundEngine.playSelect();
              setTrialCompetency(comp);
              setSection('practice');
            }}
          />
        )}

        {section === 'board' && (
          <motion.div
            initial={{ x: 48 }}
            animate={{ x: 0 }}
            transition={{ type: 'spring', stiffness: 240, damping: 24 }}
          >
            <LogicBoardView
              savedBoard={saveState.customBoard}
              completedModulesCount={saveState.completedModules.length}
              bestPercent={saveState.classicBestPercent}
              onSaveBoard={handleSaveBoard}
              onBackToMenu={returnToMainMenu}
            />
          </motion.div>
        )}

        {section === 'practice' && (
          <motion.div
            initial={{ x: 48 }}
            animate={{ x: 0 }}
            transition={{ type: 'spring', stiffness: 240, damping: 24 }}
          >
            <PracticeTrialView
              user={user}
              initialCompetency={trialCompetency}
              completedModulesCount={saveState.completedModules.length}
              classicBestPercent={saveState.classicBestPercent}
              endlessHighScore={saveState.endlessHighScore}
              topicBestPercents={saveState.topicBestPercents ?? {}}
              topicEndlessHighScores={saveState.topicEndlessHighScores ?? {}}
              reducedMotion={saveState.accessibility.reducedMotion}
              textSpeed={saveState.accessibility.textSpeed ?? 'normal'}
              onRecordTrialResult={handleRecordTrialResult}
              onRecordFailure={handleRecordTrialFailure}
              onReturnToTitle={() => returnToTitleScreen(true)}
              onBackToMenu={returnToMainMenu}
            />
          </motion.div>
        )}

        {section === 'options' && (
          <motion.div
            initial={{ x: 48 }}
            animate={{ x: 0 }}
            transition={{ type: 'spring', stiffness: 240, damping: 24 }}
          >
            <OptionsView
              user={user}
              saveState={saveState}
              onUpdateAccessibility={handleUpdateAccessibility}
              onImportSave={(next) => setSaveState(next)}
              onResetProgress={handleResetProgress}
              onBackToMenu={returnToMainMenu}
            />
          </motion.div>
        )}

        {/* Universal F1 Game Help Overlay */}
        <UniversalHelpModal
          open={helpOpen}
          currentContext={currentHelpContext}
          onClose={() => setHelpOpen(false)}
        />
      </div>
    </MotionConfig>
  );
}
