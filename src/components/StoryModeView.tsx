import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { User } from 'firebase/auth';
import {
  AlertTriangle,
  BookOpen,
  Check,
  ChevronsRight,
  FastForward,
  FileText,
  FolderOpen,
  Gauge,
  HardDrive,
  LogOut,
  Menu as MenuIcon,
  Moon,
  Pause,
  Play,
  Save,
  ScrollText,
  SlidersHorizontal,
  Sun,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  CHAPTER_0_LINES,
  CHAPTER_0_NAME,
  CHAPTER_0_NUMBER,
  CHAPTER_0_TITLE,
  type ChapterId,
  type ChapterLine,
  type ChapterSfx,
} from '../data/chapter0Script';
import {
  CHAPTER_1_LINES,
  CHAPTER_1_NAME,
  CHAPTER_1_NUMBER,
  CHAPTER_1_TITLE,
} from '../data/chapter1Script';
import {
  CHAPTER_1_PART4_LINES,
  CHAPTER_1_PART4_NAME,
  CHAPTER_1_PART4_NUMBER,
  CHAPTER_1_PART4_TITLE,
} from '../data/chapter1Part4Script';
import {
  CHAPTER_2_LINES,
  CHAPTER_2_NAME,
  CHAPTER_2_NUMBER,
  CHAPTER_2_TITLE,
} from '../data/chapter2Script';
import { soundEngine } from '../lib/audio';
import type {
  AccessibilitySettings,
  CharacterId,
  CompetencyId,
  CvdMode,
  ExtendedStageId,
  StoryDifficulty,
  StorySaveSlot,
  TextSpeed,
} from '../types/app';
import { ChapterTrialView } from './ChapterTrialView';
import { CharacterSprite } from './CharacterSprite';
import { LessonBookView } from './LessonBookView';
import { StageBackdrop } from './StageBackdrop';
import { UnifiedHeader } from './UnifiedHeader';

interface StoryModeViewProps {
  user: User | null;
  storySaveSlots: Partial<Record<'1' | '2' | '3', StorySaveSlot>>;
  accessibility: AccessibilitySettings;
  completedModules: string[];
  classicBestPercent: number;
  savedWarmupAnswers: Record<string, number>;
  moduleSetIndices: Record<string, number>;
  onRecordWarmup: (itemId: string, selectedIndex: number) => void;
  onAdvanceModuleSet: (
    moduleId: string,
    nextSetIndex: number,
    nextQuestionIds: string[]
  ) => void;
  onCompleteModule: (moduleId: string) => void;
  onSaveSlot: (slot: StorySaveSlot) => void;
  onUpdateAccessibility: (patch: Partial<AccessibilitySettings>) => void;
  onDeleteSlot: (slotKey: '1' | '2' | '3') => void;
  onRecordTrialResult: (
    mode: 'classic' | 'endless',
    competency: CompetencyId,
    score: number,
    total: number
  ) => void;
  onRecordFailure: () => void;
  onReturnToTitle: () => void;
  onBackToMenu: () => void;
}

type StoryScreenPhase = 'menu' | 'boot' | 'title_card' | 'chapter' | 'ending' | 'trial';
type StoryMenuChoice = 'new_game' | 'load_game';
type InStorySubModal = 'none' | 'root' | 'log' | 'save' | 'options' | 'exit_confirm';
type EndingFlowStep =
  | 'ch0_save'
  | 'ch1_save'
  | 'ch1_review_prompt'
  | 'ch1p4_save'
  | 'ch2_save'
  | 'ch2_review_prompt'
  | 'ch2_complete';

const SLOT_KEYS: ('1' | '2' | '3')[] = ['1', '2', '3'];

const CRT_BOOT_STEPS: { atMs: number; line: string }[] = [
  { atMs: 250, line: 'C:\\> VERIFYING BIOS ROM............ OK (640K EXTENDED)' },
  { atMs: 1100, line: 'C:\\> MOUNTING LINKLETTER_FORUM_NET... CONNECTED' },
  { atMs: 2050, line: 'C:\\> LOADING AXIOM_KERNEL.SYS [REV 4.02]... DONE' },
  { atMs: 3100, line: 'C:\\> VERIFYING DELEGATE ROSTER (08/08)... VERIFIED' },
  { atMs: 4200, line: 'C:\\> ARMING PERIMETER SHUTTERS....... STANDBY' },
  { atMs: 5300, line: 'C:\\> CALIBRATING LOGIC ENGINE......... READY' },
  { atMs: 6400, line: 'C:\\> EXEC CHAPTER_0.EXE --WORLD=HELLO' },
];

function getChapterMeta(chapterId: ChapterId) {
  if (chapterId === 'chapter_2') {
    return {
      number: CHAPTER_2_NUMBER,
      name: CHAPTER_2_NAME,
      title: CHAPTER_2_TITLE,
      lines: CHAPTER_2_LINES,
    };
  }
  if (chapterId === 'chapter_1_part4') {
    return {
      number: CHAPTER_1_PART4_NUMBER,
      name: CHAPTER_1_PART4_NAME,
      title: CHAPTER_1_PART4_TITLE,
      lines: CHAPTER_1_PART4_LINES,
    };
  }
  if (chapterId === 'chapter_1') {
    return {
      number: CHAPTER_1_NUMBER,
      name: CHAPTER_1_NAME,
      title: CHAPTER_1_TITLE,
      lines: CHAPTER_1_LINES,
    };
  }
  return {
    number: CHAPTER_0_NUMBER,
    name: CHAPTER_0_NAME,
    title: CHAPTER_0_TITLE,
    lines: CHAPTER_0_LINES,
  };
}

function getStageLabel(stage: ExtendedStageId, lockdownBlue?: boolean): string {
  switch (stage) {
    case 'corridor':
      return 'University Corridor';
    case 'forum':
      return 'Smart Forum Hall';
    case 'archive':
      return 'Study & Archive Alcove';
    case 'server':
      return 'Server & Terminal Wing';
    case 'lockdown':
    case 'lockdown_hall':
      return lockdownBlue ? 'Lockdown Hallway' : 'Main Hallway';
    case 'tribunal':
      return 'Logic Tribunal Hall';
    default:
      return 'Linkletter University';
  }
}

function getSpeakerBlipPitch(speaker: string): number {
  switch (speaker) {
    case 'AXIOM':
      return 240;
    case 'Dimitri':
      return 300;
    case 'Marco':
      return 360;
    case 'Lukas':
      return 390;
    case 'Alex':
    case 'ALEX':
      return 380;
    case 'Hana':
      return 480;
    case 'Rose':
    case 'Rose (PA)':
      return 470;
    case 'Sora':
      return 440;
    case 'Myles':
      return 455;
    default:
      return 350;
  }
}

function triggerLineSfx(sfx?: ChapterSfx) {
  switch (sfx) {
    case 'footsteps':
      soundEngine.playFootsteps();
      break;
    case 'heavy_doors':
      soundEngine.playHeavyDoors();
      break;
    case 'intercom':
      soundEngine.playIntercomClick();
      break;
    case 'shutter_slam':
      soundEngine.playShutterSlam();
      break;
    case 'crt_rise':
      soundEngine.playCrtBoot();
      break;
    case 'bracelet_snap':
      soundEngine.playBraceletSnap();
      break;
    case 'evil_laugh':
      soundEngine.playEvilLaugh();
      break;
    case 'power_surge':
      soundEngine.playPowerSurge();
      break;
    case 'magnetic_unlock':
      soundEngine.playMagneticUnlock();
      break;
    case 'gavel_chime':
      soundEngine.playGavelChime();
      break;
    case 'bracelet_chime':
      soundEngine.playBraceletChime();
      break;
    case 'paper_crumple':
      soundEngine.playPaperCrumple();
      break;
  }
}

export function StoryModeView({
  user,
  storySaveSlots,
  accessibility,
  completedModules,
  classicBestPercent,
  savedWarmupAnswers,
  moduleSetIndices,
  onRecordWarmup,
  onAdvanceModuleSet,
  onCompleteModule,
  onSaveSlot,
  onUpdateAccessibility,
  onDeleteSlot,
  onRecordTrialResult,
  onRecordFailure,
  onReturnToTitle,
  onBackToMenu,
}: StoryModeViewProps) {
  const { textSpeed = 'normal', reducedMotion } = accessibility;

  const [phase, setPhase] = useState<StoryScreenPhase>('menu');
  const [activeChapterId, setActiveChapterId] = useState<ChapterId>('chapter_0');
  const [hoveredChoice, setHoveredChoice] = useState<StoryMenuChoice>('new_game');
  const [storyDifficulty, setStoryDifficulty] = useState<StoryDifficulty>('normal');

  // Pre-play Modals
  const [devNoticeModalOpen, setDevNoticeModalOpen] = useState(false);
  const [loadModalOpen, setLoadModalOpen] = useState(false);
  const [confirmDeleteSlot, setConfirmDeleteSlot] = useState<'1' | '2' | '3' | null>(null);

  // Global Black Transition Overlay (slow fade to black + ~1s black pause for New Game & Exit)
  const [blackFadeOverlay, setBlackFadeOverlay] = useState<
    'none' | 'fading_in' | 'holding' | 'fading_out'
  >('none');

  // Ominous Chapter Title Card states
  const [titleCardStage, setTitleCardStage] = useState<
    'fade_in' | 'ready' | 'flashing' | 'fade_out'
  >('fade_in');

  // In-game Menu Modal: root (LOG, SAVE, OPTIONS, EXIT)
  const [storyMenu, setStoryMenu] = useState<InStorySubModal>('none');
  const [savedToastSlot, setSavedToastSlot] = useState<'1' | '2' | '3' | null>(null);
  const [isSkipping, setIsSkipping] = useState(false);

  // CRT Boot state (~10s unskippable)
  const [visibleBootLines, setVisibleBootLines] = useState<number>(0);
  const [showBootBanner, setShowBootBanner] = useState(false);
  const [crtShuttingOff, setCrtShuttingOff] = useState(false);
  const [crtBlackHold, setCrtBlackHold] = useState(false);

  // Chapter VN Reader state
  const [lineIndex, setLineIndex] = useState(0);
  const [revealState, setRevealState] = useState<{ lineId: string; count: number }>({
    lineId: '',
    count: 0,
  });
  const [chapterFadeIn, setChapterFadeIn] = useState(false);
  const [screenShakeKey, setScreenShakeKey] = useState(0);
  const [whiteFlashActive, setWhiteFlashActive] = useState(false);
  const [shutterAlarmActive, setShutterAlarmActive] = useState(false);
  const [powerOutageActive, setPowerOutageActive] = useState(false);

  // Location Transfer Transition (~3s fade to black -> ~3s pause -> reveal showcase)
  const [locationTransferPhase, setLocationTransferPhase] = useState<
    'none' | 'out' | 'black_pause' | 'showcase' | 'in'
  >('none');

  // Character entrance tracking & DRV3 Sideways Pan
  const [primaryCharAnimKey, setPrimaryCharAnimKey] = useState(0);
  const [secondaryCharAnimKey, setSecondaryCharAnimKey] = useState(0);
  const [stagePanX, setStagePanX] = useState(0);

  // Mid-chapter Lesson Gates & Post-Chapter Review Book overlays
  const [storyLessonOverlay, setStoryLessonOverlay] = useState<
    'none' | 'lesson_gate' | 'pre_trial_review'
  >('none');
  const [activeLessonModuleId, setActiveLessonModuleId] = useState<'module_1' | 'module_2'>(
    'module_1'
  );
  const [activeTrialChapter, setActiveTrialChapter] = useState<1 | 2>(1);
  const [focusedDialogueChoiceIdx, setFocusedDialogueChoiceIdx] = useState(0);

  // Post-Chapter Ending Flow
  const [endingFlow, setEndingFlow] = useState<EndingFlowStep>('ch0_save');

  const bootTimersRef = useRef<number[]>([]);
  const fxTimersRef = useRef<number[]>([]);
  const blackFadeTimersRef = useRef<number[]>([]);
  const titleCardTimersRef = useRef<number[]>([]);
  const transferTimersRef = useRef<number[]>([]);
  const lastTriggeredLineIdRef = useRef<string | null>(null);
  const prevPrimaryCharRef = useRef<CharacterId | undefined>(undefined);
  const prevSecondaryCharRef = useRef<CharacterId | undefined>(undefined);
  const panDirRef = useRef<number>(1);
  const logEndRef = useRef<HTMLDivElement | null>(null);

  const chapterMeta = useMemo(() => getChapterMeta(activeChapterId), [activeChapterId]);
  const chapterLines = chapterMeta.lines;
  const currentLine: ChapterLine | undefined = chapterLines[lineIndex] ?? chapterLines[0];
  const revealedChars =
    currentLine && revealState.lineId === currentLine.id ? revealState.count : 0;

  const clearBootTimers = useCallback(() => {
    bootTimersRef.current.forEach((id) => window.clearTimeout(id));
    bootTimersRef.current = [];
  }, []);

  const clearFxTimers = useCallback(() => {
    fxTimersRef.current.forEach((id) => window.clearTimeout(id));
    fxTimersRef.current = [];
  }, []);

  const clearBlackFadeTimers = useCallback(() => {
    blackFadeTimersRef.current.forEach((id) => window.clearTimeout(id));
    blackFadeTimersRef.current = [];
  }, []);

  const clearTitleCardTimers = useCallback(() => {
    titleCardTimersRef.current.forEach((id) => window.clearTimeout(id));
    titleCardTimersRef.current = [];
  }, []);

  const clearTransferTimers = useCallback(() => {
    transferTimersRef.current.forEach((id) => window.clearTimeout(id));
    transferTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearBootTimers();
      clearFxTimers();
      clearBlackFadeTimers();
      clearTitleCardTimers();
      clearTransferTimers();
    };
  }, [clearBootTimers, clearFxTimers, clearBlackFadeTimers, clearTitleCardTimers, clearTransferTimers]);

  // Launch Ominous Chapter Title Card for Chapter 0 or Chapter 1
  const openChapterTitleCard = useCallback(
    (targetChapter: ChapterId) => {
      clearTitleCardTimers();
      setActiveChapterId(targetChapter);
      setTitleCardStage('fade_in');
      setPhase('title_card');

      const readyDelay = reducedMotion ? 350 : 1250;
      const t = window.setTimeout(() => {
        setTitleCardStage('ready');
      }, readyDelay);
      titleCardTimersRef.current = [t];
    },
    [clearTitleCardTimers, reducedMotion]
  );

  // Proceed from Ominous Chapter Title Card -> White Text Flash -> Fade Black -> Chapter Line 0
  const triggerTitleCardProceed = useCallback(() => {
    if (phase !== 'title_card') return;
    if (titleCardStage !== 'fade_in' && titleCardStage !== 'ready') return;
    clearTitleCardTimers();
    soundEngine.playTitleFlash();
    setTitleCardStage('flashing');

    const t1 = window.setTimeout(() => {
      setTitleCardStage('fade_out');
    }, reducedMotion ? 160 : 420);

    const t2 = window.setTimeout(() => {
      lastTriggeredLineIdRef.current = null;
      prevPrimaryCharRef.current = undefined;
      prevSecondaryCharRef.current = undefined;
      setLineIndex(0);
      setRevealState({ lineId: '', count: 0 });
      setChapterFadeIn(true);
      setPhase('chapter');
      const tClear = window.setTimeout(() => setChapterFadeIn(false), 650);
      fxTimersRef.current.push(tClear);
    }, reducedMotion ? 450 : 1450);

    titleCardTimersRef.current = [t1, t2];
  }, [clearTitleCardTimers, phase, titleCardStage, reducedMotion]);

  // Start CRT Boot sequence (after slow fade-to-black + ~1s pause)
  const runCrtBootSequence = useCallback(() => {
    clearBootTimers();
    setVisibleBootLines(0);
    setShowBootBanner(false);
    setCrtShuttingOff(false);
    setCrtBlackHold(false);
    setPhase('boot');
    soundEngine.playCrtBoot();

    const timers: number[] = [];

    CRT_BOOT_STEPS.forEach((step, idx) => {
      const id = window.setTimeout(() => {
        setVisibleBootLines(idx + 1);
        soundEngine.playCrtLineBeep(760 + idx * 55);
      }, step.atMs);
      timers.push(id);
    });

    timers.push(
      window.setTimeout(() => {
        setShowBootBanner(true);
        soundEngine.playCrtLineBeep(1180);
      }, 7250)
    );

    timers.push(
      window.setTimeout(() => {
        setCrtShuttingOff(true);
        soundEngine.playCrtOff();
      }, 8900)
    );

    timers.push(
      window.setTimeout(() => {
        setCrtBlackHold(true);
      }, 9450)
    );

    timers.push(
      window.setTimeout(() => {
        openChapterTitleCard('chapter_0');
      }, 10150)
    );

    bootTimersRef.current = timers;
  }, [clearBootTimers, openChapterTitleCard]);

  // Universal ~3s fade to black + ~3s black pause + fade to next scene
  const runBlackPauseTransition = useCallback(
    (onBlackReached: () => void) => {
      clearBlackFadeTimers();
      setBlackFadeOverlay('fading_in');

      const fadeDur = reducedMotion ? 160 : 3000;
      const pauseDur = reducedMotion ? 160 : 3000;
      const fadeOutDur = reducedMotion ? 160 : 850;

      const tHold = window.setTimeout(() => {
        setBlackFadeOverlay('holding');
      }, fadeDur);

      const tExec = window.setTimeout(() => {
        onBlackReached();
        setBlackFadeOverlay('fading_out');
      }, fadeDur + pauseDur);

      const tClear = window.setTimeout(() => {
        setBlackFadeOverlay('none');
      }, fadeDur + pauseDur + fadeOutDur);

      blackFadeTimersRef.current = [tHold, tExec, tClear];
    },
    [clearBlackFadeTimers, reducedMotion]
  );

  const beginNewGameAfterDevModal = useCallback(() => {
    soundEngine.playSelect();
    setDevNoticeModalOpen(false);
    setLoadModalOpen(false);
    setStoryMenu('none');
    setIsSkipping(false);
    runBlackPauseTransition(() => {
      runCrtBootSequence();
    });
  }, [runBlackPauseTransition, runCrtBootSequence]);

  const exitStoryToMenuWithFade = useCallback(() => {
    soundEngine.playBack();
    setStoryMenu('none');
    setIsSkipping(false);
    runBlackPauseTransition(() => {
      setStoryLessonOverlay('none');
      setPhase('menu');
    });
  }, [runBlackPauseTransition]);

  const resumeSavedSlot = useCallback((slot: StorySaveSlot) => {
    soundEngine.playSelect();
    setLoadModalOpen(false);
    setStoryMenu('none');
    setIsSkipping(false);
    setStoryLessonOverlay('none');
    if (slot.difficulty) {
      setStoryDifficulty(slot.difficulty);
    }
    const targetChapter: ChapterId =
      slot.chapterId === 'chapter_1' ||
      slot.chapterId === 'chapter_1_part4' ||
      slot.chapterId === 'chapter_2'
        ? slot.chapterId
        : 'chapter_0';
    const meta = getChapterMeta(targetChapter);
    lastTriggeredLineIdRef.current = null;
    prevPrimaryCharRef.current = undefined;
    prevSecondaryCharRef.current = undefined;
    setFocusedDialogueChoiceIdx(0);
    setActiveChapterId(targetChapter);
    const clampedIdx = Math.max(0, Math.min(meta.lines.length - 1, slot.lineIndex));
    setLineIndex(clampedIdx);
    setRevealState({ lineId: '', count: 0 });
    setChapterFadeIn(true);
    setPhase('chapter');
    const tClear = window.setTimeout(() => setChapterFadeIn(false), 650);
    fxTimersRef.current.push(tClear);
  }, []);

  const saveCurrentProgressToSlot = useCallback(
    (slotKey: '1' | '2' | '3', lineOverride?: ChapterLine, indexOverride?: number) => {
      const targetLine = lineOverride ?? currentLine ?? chapterLines[chapterLines.length - 1];
      const idxToSave = typeof indexOverride === 'number' ? indexOverride : lineIndex;
      const now = new Date();
      const updatedAt = now.toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
      const slot: StorySaveSlot = {
        slotIndex: Number(slotKey) as 1 | 2 | 3,
        chapterId: activeChapterId,
        chapterTitle: chapterMeta.title,
        sceneLabel: getStageLabel(targetLine.stage, targetLine.lockdownBlue),
        lineIndex: idxToSave,
        difficulty: storyDifficulty,
        stage: targetLine.stage,
        lockdownBlue: targetLine.lockdownBlue,
        character: targetLine.character,
        emotion: targetLine.emotion,
        excerpt: targetLine.text.slice(0, 72),
        updatedAt,
      };
      soundEngine.playConfirm();
      onSaveSlot(slot);
      setSavedToastSlot(slotKey);
      const t = window.setTimeout(() => setSavedToastSlot(null), 1600);
      fxTimersRef.current.push(t);
    },
    [
      activeChapterId,
      chapterLines,
      chapterMeta.title,
      currentLine,
      lineIndex,
      onSaveSlot,
      storyDifficulty,
    ]
  );

  // Trigger SFX, screen FX, character entrance detection, DRV3 sideways pan, and typewriter
  useEffect(() => {
    if (
      phase !== 'chapter' ||
      !currentLine ||
      locationTransferPhase !== 'none' ||
      storyLessonOverlay !== 'none'
    ) {
      return;
    }

    if (lastTriggeredLineIdRef.current !== currentLine.id) {
      lastTriggeredLineIdRef.current = currentLine.id;
      if (!isSkipping) {
        triggerLineSfx(currentLine.sfx);
      }

      if (currentLine.fx === 'lockdown_slam') {
        setScreenShakeKey((k) => k + 1);
        setShutterAlarmActive(true);
        const tAlarm = window.setTimeout(() => setShutterAlarmActive(false), 1400);
        fxTimersRef.current.push(tAlarm);
      }
      if (currentLine.fx === 'white_flash') {
        setWhiteFlashActive(true);
        const tFlash = window.setTimeout(() => setWhiteFlashActive(false), 450);
        fxTimersRef.current.push(tFlash);
      }
      if (currentLine.fx === 'power_outage') {
        setPowerOutageActive(true);
        const tOutage = window.setTimeout(() => setPowerOutageActive(false), 1550);
        fxTimersRef.current.push(tOutage);
      }

      // Character introduction animation ONLY when a new character enters (not on mood swaps!)
      const nextPrimary = !currentLine.hideSprite ? currentLine.character : undefined;
      const prevPrimary = prevPrimaryCharRef.current;

      if (nextPrimary && nextPrimary !== prevPrimary) {
        setPrimaryCharAnimKey((k) => k + 1);
        // Subtle DRV3 sideways camera pan when conversation shifts between characters
        if (!reducedMotion && prevPrimary && currentLine.isConversation) {
          panDirRef.current = panDirRef.current * -1;
          setStagePanX(panDirRef.current * 18);
        }
      } else {
        setStagePanX(0);
      }
      prevPrimaryCharRef.current = nextPrimary;

      const nextSecondary = !currentLine.hideSprite
        ? currentLine.secondaryCharacter
        : undefined;
      if (nextSecondary && nextSecondary !== prevSecondaryCharRef.current) {
        setSecondaryCharAnimKey((k) => k + 1);
      }
      prevSecondaryCharRef.current = nextSecondary;
    }

    const activeId = currentLine.id;
    const total = currentLine.text.length;
    if (isSkipping || textSpeed === 'instant' || reducedMotion) {
      setRevealState({ lineId: activeId, count: total });
      return;
    }

    setRevealState({ lineId: activeId, count: 0 });
    const stepSize = textSpeed === 'fast' ? 5 : textSpeed === 'slow' ? 1 : 2;
    const intervalMs = textSpeed === 'fast' ? 14 : textSpeed === 'slow' ? 34 : 20;
    const pitch =
      currentLine.speaker === 'Narration'
        ? 380
        : getSpeakerBlipPitch(currentLine.speaker);

    let tickCount = 0;
    const interval = window.setInterval(() => {
      tickCount += 1;
      setRevealState((prev) => {
        const cur = prev.lineId === activeId ? prev.count : 0;
        if (cur >= total) {
          window.clearInterval(interval);
          return prev;
        }
        if (tickCount % 3 === 1) {
          soundEngine.playDialogueBlip(pitch);
        }
        return { lineId: activeId, count: Math.min(total, cur + stepSize) };
      });
    }, intervalMs);

    return () => window.clearInterval(interval);
  }, [
    phase,
    currentLine,
    textSpeed,
    reducedMotion,
    isSkipping,
    locationTransferPhase,
    storyLessonOverlay,
  ]);

  const finishCurrentChapter = useCallback(() => {
    setIsSkipping(false);
    const nextStep: EndingFlowStep =
      activeChapterId === 'chapter_0'
        ? 'ch0_save'
        : activeChapterId === 'chapter_1'
          ? 'ch1_save'
          : activeChapterId === 'chapter_1_part4'
            ? 'ch1p4_save'
            : 'ch2_save';
    runBlackPauseTransition(() => {
      setEndingFlow(nextStep);
      setPhase('ending');
    });
  }, [activeChapterId, runBlackPauseTransition]);

  const advanceToLine = useCallback(
    (nextIdx: number, skipTransferAnim = false) => {
      const prevLine = chapterLines[lineIndex];
      const nextLine = chapterLines[nextIdx];
      if (!nextLine) {
        finishCurrentChapter();
        return;
      }

      setFocusedDialogueChoiceIdx(0);

      if (
        !skipTransferAnim &&
        !reducedMotion &&
        prevLine &&
        (prevLine.stage !== nextLine.stage || Boolean(nextLine.switchScene))
      ) {
        // Universal ~3s fade to black -> ~3s pause -> reveal showcase -> dialogue
        clearTransferTimers();
        setLocationTransferPhase('out');
        const tHold = window.setTimeout(() => {
          setLocationTransferPhase('black_pause');
        }, 3000);
        const tSwap = window.setTimeout(() => {
          setLineIndex(nextIdx);
          setRevealState({ lineId: nextLine.id, count: nextLine.text.length });
          setLocationTransferPhase('showcase');
        }, 6000);
        const tReveal = window.setTimeout(() => {
          setLocationTransferPhase('in');
        }, 7200);
        const tDone = window.setTimeout(() => {
          setLocationTransferPhase('none');
          setRevealState({ lineId: nextLine.id, count: 0 });
        }, 7950);
        transferTimersRef.current = [tHold, tSwap, tReveal, tDone];
      } else {
        setLineIndex(nextIdx);
      }
    },
    [chapterLines, clearTransferTimers, finishCurrentChapter, lineIndex, reducedMotion]
  );

  const handleSelectDialogueChoice = useCallback(
    (targetLineId: string) => {
      const targetIdx = chapterLines.findIndex((line) => line.id === targetLineId);
      if (targetIdx === -1) return;
      soundEngine.playSelect();
      setIsSkipping(false);
      advanceToLine(targetIdx, false);
    },
    [advanceToLine, chapterLines]
  );

  // Fast-Forward Skip loop while isSkipping is enabled (stops on openLessonId / choice / end of chapter)
  useEffect(() => {
    if (
      phase !== 'chapter' ||
      !isSkipping ||
      storyMenu !== 'none' ||
      locationTransferPhase !== 'none' ||
      storyLessonOverlay !== 'none'
    ) {
      return;
    }

    const id = window.setTimeout(() => {
      if (currentLine?.openLessonId) {
        setIsSkipping(false);
        setActiveLessonModuleId(currentLine.openLessonId);
        setStoryLessonOverlay('lesson_gate');
        return;
      }
      if (currentLine?.isChoicePrompt && currentLine.choices?.length) {
        setIsSkipping(false);
        return;
      }
      if (currentLine?.jumpToLineId) {
        const jumpIdx = chapterLines.findIndex((line) => line.id === currentLine.jumpToLineId);
        if (jumpIdx !== -1) {
          advanceToLine(jumpIdx, true);
          return;
        }
      }
      if (lineIndex >= chapterLines.length - 1) {
        finishCurrentChapter();
      } else {
        advanceToLine(lineIndex + 1, true);
      }
    }, 110);

    return () => window.clearTimeout(id);
  }, [
    phase,
    isSkipping,
    storyMenu,
    locationTransferPhase,
    storyLessonOverlay,
    currentLine,
    lineIndex,
    chapterLines,
    finishCurrentChapter,
    advanceToLine,
  ]);

  // Auto-scroll Log to latest seen entry when opened
  useEffect(() => {
    if (storyMenu === 'log') {
      logEndRef.current?.scrollIntoView({ behavior: 'auto' });
    }
  }, [storyMenu]);

  const handleAdvanceChapter = useCallback(() => {
    if (
      phase !== 'chapter' ||
      !currentLine ||
      storyMenu !== 'none' ||
      locationTransferPhase !== 'none' ||
      storyLessonOverlay !== 'none'
    ) {
      return;
    }
    if (isSkipping) {
      setIsSkipping(false);
      return;
    }
    if (revealedChars < currentLine.text.length) {
      setRevealState({ lineId: currentLine.id, count: currentLine.text.length });
      return;
    }

    if (currentLine.openLessonId) {
      soundEngine.playSelect();
      setActiveLessonModuleId(currentLine.openLessonId);
      setStoryLessonOverlay('lesson_gate');
      return;
    }

    if (currentLine.isChoicePrompt && currentLine.choices?.length) {
      return;
    }

    soundEngine.playTick();
    if (currentLine.jumpToLineId) {
      const jumpIdx = chapterLines.findIndex((line) => line.id === currentLine.jumpToLineId);
      if (jumpIdx !== -1) {
        advanceToLine(jumpIdx, false);
        return;
      }
    }

    if (lineIndex >= chapterLines.length - 1) {
      finishCurrentChapter();
      return;
    }
    advanceToLine(lineIndex + 1, false);
  }, [
    phase,
    currentLine,
    storyMenu,
    locationTransferPhase,
    storyLessonOverlay,
    isSkipping,
    revealedChars,
    lineIndex,
    chapterLines,
    finishCurrentChapter,
    advanceToLine,
  ]);

  const backlogLines = useMemo(
    () => chapterLines.slice(0, lineIndex + 1),
    [chapterLines, lineIndex]
  );

  // Keyboard navigation across Story Mode phases
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, textarea, select')) return;

      if (
        phase === 'boot' ||
        blackFadeOverlay === 'fading_in' ||
        blackFadeOverlay === 'holding' ||
        locationTransferPhase !== 'none'
      ) {
        if (e.key !== 'F1') {
          e.preventDefault();
        }
        return;
      }

      if (storyLessonOverlay !== 'none') {
        if (storyMenu !== 'none' && e.key === 'Escape') {
          e.preventDefault();
          soundEngine.playBack();
          if (storyMenu === 'root') {
            setStoryMenu('none');
          } else {
            setStoryMenu('root');
          }
        }
        return; // LessonBookView handles its own keyboard navigation & opens Story Menu on Esc
      }

      if (phase === 'title_card') {
        const modifierOnly =
          e.key === 'Shift' ||
          e.key === 'Control' ||
          e.key === 'Alt' ||
          e.key === 'Meta' ||
          e.key === 'CapsLock';
        if (e.key !== 'F1' && e.key !== 'Tab' && !modifierOnly) {
          e.preventDefault();
          triggerTitleCardProceed();
        }
        return;
      }

      if (phase === 'ending') {
        if ((e.key === 'Enter' || e.key === ' ') && !target?.closest('button')) {
          e.preventDefault();
          soundEngine.playSelect();
          if (endingFlow === 'ch0_save') {
            runBlackPauseTransition(() => {
              openChapterTitleCard('chapter_1');
            });
          } else if (endingFlow === 'ch1_save') {
            runBlackPauseTransition(() => {
              setActiveLessonModuleId('module_1');
              setActiveTrialChapter(1);
              setEndingFlow('ch1_review_prompt');
            });
          } else if (endingFlow === 'ch1p4_save') {
            runBlackPauseTransition(() => {
              openChapterTitleCard('chapter_2');
            });
          } else if (endingFlow === 'ch2_save') {
            runBlackPauseTransition(() => {
              setActiveLessonModuleId('module_2');
              setActiveTrialChapter(2);
              setEndingFlow('ch2_review_prompt');
            });
          }
        }
        return;
      }

      if (confirmDeleteSlot) {
        if (e.key === 'Escape') {
          e.preventDefault();
          soundEngine.playBack();
          setConfirmDeleteSlot(null);
        }
        return;
      }

      if (devNoticeModalOpen) {
        if (e.key === 'Escape') {
          e.preventDefault();
          soundEngine.playBack();
          setDevNoticeModalOpen(false);
        }
        return;
      }

      if (loadModalOpen) {
        if (e.key === 'Escape') {
          e.preventDefault();
          soundEngine.playBack();
          setLoadModalOpen(false);
        }
        return;
      }

      if (phase === 'menu') {
        if (
          e.key === 'ArrowUp' ||
          e.key === 'ArrowDown' ||
          e.key === 'ArrowLeft' ||
          e.key === 'ArrowRight'
        ) {
          e.preventDefault();
          soundEngine.playMenuHover();
          setHoveredChoice((c) => (c === 'new_game' ? 'load_game' : 'new_game'));
        } else if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (hoveredChoice === 'new_game') {
            soundEngine.playSelect();
            setDevNoticeModalOpen(true);
          } else {
            soundEngine.playSelect();
            setLoadModalOpen(true);
          }
        } else if (e.key === 'Escape') {
          e.preventDefault();
          onBackToMenu();
        }
        return;
      }

      if (phase === 'chapter') {
        if (storyMenu !== 'none') {
          if (e.key === 'Escape') {
            e.preventDefault();
            soundEngine.playBack();
            if (storyMenu === 'root') {
              setStoryMenu('none');
            } else {
              setStoryMenu('root');
            }
          }
          return;
        }

        if (e.key === 'Escape') {
          e.preventDefault();
          setIsSkipping(false);
          soundEngine.playSelect();
          setStoryMenu('root');
        } else if (
          currentLine?.isChoicePrompt &&
          currentLine.choices &&
          currentLine.choices.length > 0 &&
          revealedChars >= currentLine.text.length
        ) {
          if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
            e.preventDefault();
            soundEngine.playMenuHover();
            setFocusedDialogueChoiceIdx((idx) => (idx === 0 ? 1 : 0));
          } else if (e.key === '1' && currentLine.choices[0]) {
            e.preventDefault();
            handleSelectDialogueChoice(currentLine.choices[0].targetLineId);
          } else if (e.key === '2' && currentLine.choices[1]) {
            e.preventDefault();
            handleSelectDialogueChoice(currentLine.choices[1].targetLineId);
          } else if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            const chosen = currentLine.choices[focusedDialogueChoiceIdx] ?? currentLine.choices[0];
            if (chosen) {
              handleSelectDialogueChoice(chosen.targetLineId);
            }
          }
        } else if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') {
          e.preventDefault();
          handleAdvanceChapter();
        } else if (e.key.toLowerCase() === 's') {
          e.preventDefault();
          soundEngine.playSelect();
          setIsSkipping((prev) => !prev);
        }
        return;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    phase,
    blackFadeOverlay,
    locationTransferPhase,
    storyLessonOverlay,
    confirmDeleteSlot,
    devNoticeModalOpen,
    loadModalOpen,
    storyMenu,
    hoveredChoice,
    endingFlow,
    currentLine,
    revealedChars,
    focusedDialogueChoiceIdx,
    openChapterTitleCard,
    runBlackPauseTransition,
    triggerTitleCardProceed,
    handleAdvanceChapter,
    handleSelectDialogueChoice,
    onBackToMenu,
  ]);

  // Helper: Black Fade Curtain (~3s fade to black -> ~3s pause -> fade to next scene)
  const renderBlackFadeOverlay = () => {
    if (blackFadeOverlay === 'none') return null;
    const opacityTarget =
      blackFadeOverlay === 'fading_out' ? 0 : 1;
    return (
      <motion.div
        initial={{ opacity: blackFadeOverlay === 'fading_in' ? 0 : 1 }}
        animate={{ opacity: opacityTarget }}
        transition={{
          duration: reducedMotion
            ? 0.16
            : blackFadeOverlay === 'fading_in'
              ? 3.0
              : blackFadeOverlay === 'fading_out'
                ? 0.85
                : 0.1,
          ease: 'easeInOut',
        }}
        aria-hidden="true"
        className={`${
          blackFadeOverlay === 'fading_out' ? 'pointer-events-none' : 'pointer-events-auto'
        } fixed inset-0 z-[90] bg-black`}
      />
    );
  };

  // Helper: Story Mode Modal Menu (Log, Save, Options, Exit) shared across chapter & Lesson Review
  const renderStoryMenuModals = () => (
    <AnimatePresence>
      {storyMenu === 'root' && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/82 p-4 backdrop-blur-sm">
          <motion.div
            initial={{ scale: 0.94, y: 16 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="aa-notched-plate w-full max-w-sm border-2 border-amber-400/80 bg-[#FAF6ED] p-6 text-slate-900 shadow-2xl dark:bg-[#140C08] dark:text-slate-100"
          >
            <div className="flex items-center justify-between border-b border-amber-500/35 pb-3">
              <div>
                <div className="font-mono text-[10px] font-black tracking-widest text-orange-700 uppercase dark:text-amber-300">
                  {chapterMeta.number} · {chapterMeta.name}
                </div>
                <h2 className="font-display text-xl font-extrabold uppercase">
                  Story Menu
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close Story Menu"
                onClick={() => {
                  soundEngine.playBack();
                  setStoryMenu('none');
                }}
                className="p-1 text-slate-500 hover:text-orange-600 dark:text-slate-400 dark:hover:text-amber-300"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 flex flex-col gap-3">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playSelect();
                  setStoryMenu('log');
                }}
                className="aa-notched-sm flex items-center justify-between border-2 border-amber-500/60 bg-white px-5 py-3.5 font-display text-sm font-extrabold uppercase text-slate-900 shadow-sm transition-colors hover:border-orange-500 hover:bg-amber-50 dark:border-amber-400/50 dark:bg-slate-950 dark:text-slate-100 dark:hover:border-amber-300"
              >
                <span className="flex items-center gap-3">
                  <ScrollText className="h-4 w-4 text-orange-600 dark:text-amber-300" />
                  Log
                </span>
                <span className="font-mono text-[11px] font-semibold opacity-65">
                  Backlog
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playSelect();
                  setStoryMenu('save');
                }}
                className="aa-notched-sm flex items-center justify-between border-2 border-amber-500/60 bg-white px-5 py-3.5 font-display text-sm font-extrabold uppercase text-slate-900 shadow-sm transition-colors hover:border-orange-500 hover:bg-amber-50 dark:border-amber-400/50 dark:bg-slate-950 dark:text-slate-100 dark:hover:border-amber-300"
              >
                <span className="flex items-center gap-3">
                  <Save className="h-4 w-4 text-orange-600 dark:text-amber-300" />
                  Save
                </span>
                <span className="font-mono text-[11px] font-semibold opacity-65">
                  Save Slots
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playSelect();
                  setStoryMenu('options');
                }}
                className="aa-notched-sm flex items-center justify-between border-2 border-amber-500/60 bg-white px-5 py-3.5 font-display text-sm font-extrabold uppercase text-slate-900 shadow-sm transition-colors hover:border-orange-500 hover:bg-amber-50 dark:border-amber-400/50 dark:bg-slate-950 dark:text-slate-100 dark:hover:border-amber-300"
              >
                <span className="flex items-center gap-3">
                  <SlidersHorizontal className="h-4 w-4 text-orange-600 dark:text-amber-300" />
                  Options
                </span>
                <span className="font-mono text-[11px] font-semibold opacity-65">
                  Display &amp; Audio
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playSelect();
                  setStoryMenu('exit_confirm');
                }}
                className="aa-notched-sm flex items-center justify-between border-2 border-rose-500/65 bg-rose-50/90 px-5 py-3.5 font-display text-sm font-extrabold uppercase text-rose-700 shadow-sm transition-colors hover:bg-rose-100 dark:border-rose-500/60 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/70"
              >
                <span className="flex items-center gap-3">
                  <LogOut className="h-4 w-4" />
                  Exit
                </span>
                <span className="font-mono text-[11px] font-semibold opacity-75">
                  Quit Story
                </span>
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* IN-STORY SAVE SLOTS MODAL */}
      {storyMenu === 'save' && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm">
          <motion.div
            initial={{ scale: 0.94, y: 16 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="aa-notched-plate max-h-[88vh] w-full max-w-4xl overflow-y-auto border-2 border-amber-400/80 bg-[#FAF6ED] p-6 text-slate-900 shadow-2xl dark:bg-[#140C08] dark:text-slate-100"
          >
            <div className="flex items-center justify-between border-b border-amber-500/35 pb-3">
              <div className="flex items-center gap-2.5">
                <Save className="h-5 w-5 text-orange-700 dark:text-amber-300" />
                <h2 className="font-display text-xl font-extrabold uppercase">
                  Save Game
                </h2>
              </div>
              <button
                type="button"
                aria-label="Back to Story Menu"
                onClick={() => {
                  soundEngine.playBack();
                  setStoryMenu('root');
                }}
                className="p-1 text-slate-500 hover:text-orange-600 dark:text-slate-400 dark:hover:text-amber-300"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
              {SLOT_KEYS.map((slotKey) => {
                const slot = storySaveSlots[slotKey];
                const justSaved = savedToastSlot === slotKey;
                return (
                  <div
                    key={slotKey}
                    className="aa-notched-sm flex flex-col overflow-hidden border-2 border-amber-500/45 bg-white/95 shadow-lg dark:border-amber-400/35 dark:bg-slate-950/95"
                  >
                    <div className="relative h-36 w-full overflow-hidden border-b border-amber-500/30 bg-slate-900">
                      {slot ? (
                        <>
                          <StageBackdrop stage={slot.stage ?? 'forum'} />
                          {slot.lockdownBlue && (
                            <div className="pointer-events-none absolute inset-0 z-[2] bg-sky-900/55" />
                          )}
                          <div className="thh-grid-overlay pointer-events-none absolute inset-0 z-[3]" />
                          {slot.character && (
                            <div className="relative z-10 flex h-full w-full items-end justify-center pt-2">
                              <CharacterSprite
                                character={slot.character}
                                emotion={slot.emotion ?? 'normal'}
                                size="sm"
                              />
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="flex h-full flex-col items-center justify-center gap-1.5 text-slate-500">
                          <HardDrive className="h-6 w-6 opacity-45" />
                          <span className="font-mono text-xs font-bold">EMPTY</span>
                        </div>
                      )}
                      <div className="absolute top-2 left-2 z-20 bg-slate-950/85 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                        SLOT 0{slotKey}
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-4">
                      {slot ? (
                        <div>
                          <h3 className="font-display text-sm font-extrabold uppercase text-orange-700 dark:text-amber-300">
                            {slot.chapterTitle}
                          </h3>
                          <p className="mt-0.5 text-xs font-bold text-slate-800 dark:text-slate-100">
                            {slot.sceneLabel}
                          </p>
                          <p className="mt-1 font-mono text-[10px] text-slate-500 dark:text-slate-400">
                            {slot.updatedAt}
                          </p>
                        </div>
                      ) : (
                        <div className="py-2 text-center font-display text-sm font-bold text-slate-700 dark:text-slate-300">
                          Empty Slot
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => saveCurrentProgressToSlot(slotKey)}
                        className={`aa-notched-sm mt-4 inline-flex w-full items-center justify-center gap-1.5 border px-3 py-2 font-display text-xs font-extrabold uppercase shadow ${
                          justSaved
                            ? 'border-emerald-300 bg-emerald-500 text-slate-950'
                            : 'border-yellow-200 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 text-slate-950 hover:brightness-105'
                        }`}
                      >
                        {justSaved ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            Saved!
                          </>
                        ) : (
                          <>
                            <Save className="h-3.5 w-3.5" />
                            {slot ? 'Overwrite Slot' : 'Save Here'}
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        </div>
      )}

      {/* DIALOGUE LOG BACKLOG MODAL */}
      {storyMenu === 'log' && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm">
          <motion.div
            initial={{ scale: 0.95, y: 16 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="aa-notched-plate flex max-h-[84vh] w-full max-w-2xl flex-col overflow-hidden border-2 border-amber-400/80 bg-[#FAF6ED] text-slate-900 shadow-2xl dark:bg-[#140C08] dark:text-slate-100"
          >
            <div className="flex items-center justify-between border-b border-amber-500/35 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 px-6 py-3.5 text-slate-950">
              <div className="flex items-center gap-2.5">
                <ScrollText className="h-5 w-5" />
                <h2 className="font-display text-lg font-black uppercase">
                  Dialogue Log
                </h2>
              </div>
              <button
                type="button"
                aria-label="Back to Story Menu"
                onClick={() => {
                  soundEngine.playBack();
                  setStoryMenu('root');
                }}
                className="rounded p-1 text-slate-900 hover:bg-black/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto p-5">
              {backlogLines.map((entry) => {
                const narr = entry.speaker === 'Narration';
                return (
                  <div
                    key={entry.id}
                    className="rounded-lg border border-amber-500/25 bg-white/85 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/75"
                  >
                    <div
                      className={`mb-1 font-display text-xs font-black tracking-wider uppercase ${
                        entry.speaker === 'AXIOM'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-orange-700 dark:text-amber-300'
                      }`}
                    >
                      {narr || entry.speaker === 'Alex' || entry.speaker === 'ALEX'
                        ? 'ALEX'
                        : entry.speaker}
                    </div>
                    <p
                      className={`text-sm leading-relaxed ${
                        narr
                          ? 'italic text-slate-700 dark:text-slate-300'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {entry.text}
                    </p>
                  </div>
                );
              })}
              <div ref={logEndRef} />
            </div>

            <div className="flex justify-end border-t border-amber-500/25 bg-white/75 px-6 py-3 dark:bg-slate-950/75">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playBack();
                  setStoryMenu('root');
                }}
                className="aa-notched-sm border border-amber-500 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 px-5 py-2 font-display text-xs font-extrabold uppercase text-slate-950"
              >
                Back
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* IN-STORY OPTIONS MODAL */}
      {storyMenu === 'options' && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm">
          <motion.div
            initial={{ scale: 0.95, y: 16 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="aa-notched-plate max-h-[86vh] w-full max-w-lg overflow-y-auto border-2 border-amber-400/80 bg-[#FAF6ED] p-6 text-slate-900 shadow-2xl dark:bg-[#140C08] dark:text-slate-100"
          >
            <div className="flex items-center justify-between border-b border-amber-500/35 pb-3">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-5 w-5 text-orange-600 dark:text-amber-300" />
                <h2 className="font-display text-lg font-extrabold uppercase">
                  Story Options
                </h2>
              </div>
              <button
                type="button"
                aria-label="Back to Story Menu"
                onClick={() => {
                  soundEngine.playBack();
                  setStoryMenu('root');
                }}
                className="p-1 text-slate-500 hover:text-orange-600 dark:text-slate-400 dark:hover:text-amber-300"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 divide-y divide-slate-200/80 dark:divide-slate-800">
              <div className="flex items-center justify-between gap-4 py-3">
                <span className="text-sm font-semibold">Theme</span>
                <div className="flex rounded-lg bg-slate-200/80 p-1 dark:bg-slate-800">
                  {(['dark', 'light'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        soundEngine.playSelect();
                        onUpdateAccessibility({ theme: mode });
                      }}
                      className={`inline-flex items-center gap-1 rounded-md px-3 py-1 text-xs font-semibold capitalize ${
                        accessibility.theme === mode
                          ? 'bg-gradient-to-r from-yellow-400 via-amber-500 to-orange-500 text-slate-950 shadow-sm'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {mode === 'dark' ? <Moon className="h-3 w-3" /> : <Sun className="h-3 w-3" />}
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Gauge className="h-4 w-4 text-orange-600 dark:text-amber-300" />
                  <span>Text Speed</span>
                </div>
                <div className="flex rounded-lg bg-slate-200/80 p-1 dark:bg-slate-800">
                  {(
                    [
                      { id: 'slow', label: 'Slow' },
                      { id: 'normal', label: 'Normal' },
                      { id: 'fast', label: 'Fast' },
                      { id: 'instant', label: 'Instant' },
                    ] as { id: TextSpeed; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playSelect();
                        onUpdateAccessibility({ textSpeed: opt.id });
                      }}
                      className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                        textSpeed === opt.id
                          ? 'bg-gradient-to-r from-yellow-400 via-amber-500 to-orange-500 text-slate-950 shadow-sm'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 py-3">
                <label htmlFor="story-cvd-select" className="text-sm font-semibold">
                  Color Filter
                </label>
                <select
                  id="story-cvd-select"
                  value={accessibility.cvd}
                  onChange={(e) => {
                    soundEngine.playSelect();
                    onUpdateAccessibility({ cvd: e.target.value as CvdMode });
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  <option value="none">Standard</option>
                  <option value="protanopia">Protanopia</option>
                  <option value="deuteranopia">Deuteranopia</option>
                  <option value="tritanopia">Tritanopia</option>
                </select>
              </div>

              <div className="space-y-3 py-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    {accessibility.sfxEnabled ? (
                      <Volume2 className="h-4 w-4 text-amber-500" />
                    ) : (
                      <VolumeX className="h-4 w-4 text-slate-400" />
                    )}
                    <span>Sound Effects</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playSelect();
                      onUpdateAccessibility({ sfxEnabled: !accessibility.sfxEnabled });
                    }}
                    className={`rounded-full px-3.5 py-1 font-mono text-xs font-bold uppercase ${
                      accessibility.sfxEnabled
                        ? 'bg-gradient-to-r from-yellow-400 via-amber-500 to-orange-500 text-slate-950'
                        : 'bg-slate-300 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {accessibility.sfxEnabled ? 'On' : 'Off'}
                  </button>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={accessibility.sfxVolume}
                    onChange={(e) =>
                      onUpdateAccessibility({ sfxVolume: Number(e.target.value) })
                    }
                    aria-label="Volume"
                    className="flex-1 accent-orange-600 dark:accent-amber-400"
                  />
                  <span className="w-10 text-right font-mono text-xs font-bold tabular-nums">
                    {Math.round(accessibility.sfxVolume * 100)}%
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playBack();
                  setStoryMenu('root');
                }}
                className="aa-notched-sm border border-amber-500 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 px-5 py-2 font-display text-xs font-extrabold uppercase text-slate-950"
              >
                Done
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* EXIT CONFIRMATION MODAL (Slow fade to black + ~1s pause before Menu) */}
      {storyMenu === 'exit_confirm' && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm">
          <motion.div
            initial={{ scale: 0.94, y: 16 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="aa-notched-plate w-full max-w-md border-2 border-rose-500/70 bg-[#FAF6ED] p-6 text-slate-900 shadow-2xl dark:bg-[#140B0E] dark:text-slate-100"
          >
            <h2 className="font-display text-lg font-extrabold uppercase text-rose-700 dark:text-amber-300">
              Leave Story Mode?
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Return to the Story Mode menu? Unsaved progress in the current chapter will be lost.
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playBack();
                  setStoryMenu('root');
                }}
                className="aa-notched-sm border border-slate-300 px-4 py-2 font-display text-xs font-bold uppercase dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={exitStoryToMenuWithFade}
                className="aa-notched-sm bg-rose-700 px-5 py-2 font-display text-xs font-extrabold uppercase text-white hover:bg-rose-600"
              >
                Exit Story
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  // ---------------- LESSON BOOK OVERLAYS INSIDE STORY MODE (LESSON GATE OR PRE-TRIAL REVIEW) ----------------
  if (storyLessonOverlay === 'lesson_gate') {
    return (
      <>
        <LessonBookView
          storyMode
          completedModules={completedModules}
          bestPercent={classicBestPercent}
          savedWarmupAnswers={savedWarmupAnswers}
          moduleSetIndices={moduleSetIndices}
          restrictedModuleId={activeLessonModuleId}
          externalModalOpen={storyMenu !== 'none'}
          onOpenStoryMenu={() => setStoryMenu('root')}
          onRecordWarmup={onRecordWarmup}
          onAdvanceModuleSet={onAdvanceModuleSet}
          onCompleteModule={onCompleteModule}
          onBackToMenu={() => {
            setStoryLessonOverlay('none');
            advanceToLine(lineIndex + 1, false);
          }}
          onStoryReturn={() => {
            setStoryLessonOverlay('none');
            advanceToLine(lineIndex + 1, false);
          }}
          onStartPracticeForCompetency={() => undefined}
        />
        {renderStoryMenuModals()}
        {renderBlackFadeOverlay()}
      </>
    );
  }

  if (storyLessonOverlay === 'pre_trial_review') {
    const trialTargetChapter: 1 | 2 = activeLessonModuleId === 'module_2' ? 2 : 1;
    return (
      <>
        <LessonBookView
          storyMode
          restrictedModuleId={activeLessonModuleId}
          completedModules={completedModules}
          bestPercent={classicBestPercent}
          savedWarmupAnswers={savedWarmupAnswers}
          moduleSetIndices={moduleSetIndices}
          storyReviewPromptOnExit
          externalModalOpen={storyMenu !== 'none'}
          onOpenStoryMenu={() => setStoryMenu('root')}
          onRecordWarmup={onRecordWarmup}
          onAdvanceModuleSet={onAdvanceModuleSet}
          onCompleteModule={onCompleteModule}
          onBackToMenu={() => {
            runBlackPauseTransition(() => {
              setStoryLessonOverlay('none');
              setActiveTrialChapter(trialTargetChapter);
              setPhase('trial');
            });
          }}
          onStoryReturn={() => {
            runBlackPauseTransition(() => {
              setStoryLessonOverlay('none');
              setActiveTrialChapter(trialTargetChapter);
              setPhase('trial');
            });
          }}
          onStartPracticeForCompetency={() => undefined}
        />
        {renderStoryMenuModals()}
        {renderBlackFadeOverlay()}
      </>
    );
  }

  // ---------------- LOGIC TRIBUNALS & PANIC ATTACK (CHAPTER 1 & CHAPTER 2) ----------------
  if (phase === 'trial') {
    return (
      <>
        <ChapterTrialView
          chapterNumber={activeTrialChapter}
          user={user}
          difficulty={storyDifficulty}
          reducedMotion={reducedMotion}
          textSpeed={textSpeed}
          storySaveSlots={storySaveSlots}
          onSaveSlot={onSaveSlot}
          onRecordTrialResult={onRecordTrialResult}
          onRecordFailure={onRecordFailure}
          onExitToStoryMenu={() =>
            runBlackPauseTransition(() => {
              setPhase('menu');
            })
          }
          onProceedPostTrial={() =>
            runBlackPauseTransition(() => {
              if (activeTrialChapter === 1) {
                lastTriggeredLineIdRef.current = null;
                prevPrimaryCharRef.current = undefined;
                prevSecondaryCharRef.current = undefined;
                setFocusedDialogueChoiceIdx(0);
                setActiveChapterId('chapter_1_part4');
                setLineIndex(0);
                setRevealState({ lineId: '', count: 0 });
                setChapterFadeIn(true);
                setPhase('chapter');
                const tClear = window.setTimeout(() => setChapterFadeIn(false), 650);
                fxTimersRef.current.push(tClear);
              } else {
                setEndingFlow('ch2_complete');
                setPhase('ending');
              }
            })
          }
          onReturnToMainMenu={() =>
            runBlackPauseTransition(() => {
              onBackToMenu();
            })
          }
          onReturnToTitle={() =>
            runBlackPauseTransition(() => {
              onReturnToTitle();
            })
          }
        />
        {renderBlackFadeOverlay()}
      </>
    );
  }

  // ---------------- CRT TERMINAL BOOT SCREEN (~10s UNSKIPPABLE) ----------------
  if (phase === 'boot') {
    return (
      <main className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-black p-4 font-mono text-emerald-400 select-none sm:p-8">
        {renderBlackFadeOverlay()}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 opacity-30"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, transparent 0px, transparent 2px, rgba(0,0,0,0.65) 2px, rgba(0,0,0,0.65) 4px)',
          }}
        />

        {!crtBlackHold && (
          <motion.div
            animate={
              crtShuttingOff
                ? {
                    scaleY: [1, 0.014, 0.003],
                    scaleX: [1, 1.04, 0],
                    opacity: [1, 1, 0],
                  }
                : { scaleY: 1, scaleX: 1, opacity: 1 }
            }
            transition={{ duration: crtShuttingOff ? 0.52 : 0.2, ease: 'easeInOut' }}
            className="relative z-10 flex h-full max-h-[640px] w-full max-w-4xl flex-col justify-between border-2 border-emerald-500/45 bg-[#040B06] p-6 shadow-[0_0_55px_rgba(16,185,129,0.2)] sm:p-10"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-emerald-500/30 pb-2 text-xs tracking-widest text-emerald-300/80 uppercase">
                <span>AXIOM-DOS TERMINAL v4.02</span>
                <span>FLICH REGION :: LINKLETTER UNIV</span>
              </div>

              <div className="space-y-2 pt-2 text-xs leading-relaxed sm:text-sm md:text-base">
                {CRT_BOOT_STEPS.slice(0, visibleBootLines).map((step, i) => (
                  <div
                    key={i}
                    className="tracking-wide text-emerald-300 drop-shadow-[0_0_8px_rgba(16,185,129,0.5)]"
                  >
                    {step.line}
                  </div>
                ))}
                {visibleBootLines < CRT_BOOT_STEPS.length && (
                  <div className="inline-block h-4 w-2.5 animate-pulse bg-emerald-400" />
                )}
              </div>
            </div>

            {showBootBanner && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="my-auto border-y-2 border-amber-400/75 bg-amber-500/10 py-6 text-center"
              >
                <div className="font-display text-3xl font-black italic tracking-tight text-amber-300 uppercase drop-shadow-[0_0_18px_rgba(251,191,36,0.65)] sm:text-5xl">
                  LOCKDOWN: Logic Bullets
                </div>
                <div className="mt-2 font-mono text-sm font-extrabold tracking-[0.35em] text-emerald-300 uppercase sm:text-base">
                  STORY INITIATE
                </div>
              </motion.div>
            )}

            <div className="flex items-center justify-between border-t border-emerald-500/25 pt-2 text-[11px] text-emerald-400/70">
              <span>BOOT SEQUENCE LOCKED — PLEASE WAIT</span>
              <span>C:\LOCKDOWN\CHAPTER_0</span>
            </div>
          </motion.div>
        )}

        {crtShuttingOff && !crtBlackHold && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.9, 0] }}
            transition={{ duration: 0.45 }}
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-1/2 z-30 h-1 -translate-y-1/2 bg-white shadow-[0_0_24px_#fff]"
          />
        )}
      </main>
    );
  }

  // ---------------- OMINOUS CHAPTER TITLE CARD (SLOW FADE IN -> PAUSE -> WHITE TITLE FLASH -> FADE BLACK) ----------------
  if (phase === 'title_card') {
    const isFlashing = titleCardStage === 'flashing';
    const isFadingOut = titleCardStage === 'fade_out';
    return (
      <main
        onClick={triggerTitleCardProceed}
        className="fixed inset-0 z-50 flex cursor-pointer items-center justify-center overflow-hidden bg-black px-6 text-center text-white select-none"
      >
        {renderBlackFadeOverlay()}

        <motion.div
          key={activeChapterId}
          initial={{ opacity: 0 }}
          animate={
            isFadingOut
              ? { opacity: 0, scale: 1.02 }
              : isFlashing
                ? { opacity: 1, scale: 1.05 }
                : { opacity: 1, scale: 1 }
          }
          transition={{
            duration: isFadingOut ? 0.8 : isFlashing ? 0.14 : 1.25,
            ease: 'easeInOut',
          }}
          className="relative z-10 mx-auto max-w-3xl space-y-5"
        >
          <div
            className={`font-mono text-sm font-black tracking-[0.42em] uppercase transition-all duration-150 sm:text-base ${
              isFlashing
                ? 'text-white drop-shadow-[0_0_32px_rgba(255,255,255,1)] brightness-200'
                : 'text-amber-400/90'
            }`}
          >
            {chapterMeta.number}
          </div>

          <div
            className={`mx-auto h-px w-48 transition-all duration-150 ${
              isFlashing
                ? 'w-72 bg-white shadow-[0_0_20px_#fff]'
                : 'bg-gradient-to-r from-transparent via-amber-400/75 to-transparent'
            }`}
          />

          <h1
            className={`font-display text-3xl font-extrabold tracking-tight uppercase transition-all duration-150 sm:text-5xl md:text-6xl ${
              isFlashing
                ? 'text-white drop-shadow-[0_0_48px_rgba(255,255,255,1)] brightness-200'
                : 'text-slate-100 drop-shadow-[0_6px_28px_rgba(0,0,0,0.9)]'
            }`}
          >
            {chapterMeta.name}
          </h1>

          <div className="pt-8">
            <motion.p
              initial={{ opacity: 0 }}
              animate={
                titleCardStage === 'ready'
                  ? { opacity: [0.35, 0.95, 0.35] }
                  : { opacity: 0 }
              }
              transition={
                titleCardStage === 'ready'
                  ? { repeat: Infinity, duration: 1.6, ease: 'easeInOut' }
                  : { duration: 0.25 }
              }
              className="font-mono text-xs tracking-[0.25em] text-slate-300 uppercase"
            >
              Press Any Key to Continue
            </motion.p>
          </div>
        </motion.div>
      </main>
    );
  }

  // ---------------- CHAPTER ENDING FLOW (SAVE PROMPTS -> REVIEW / TRIAL / NEXT CHAPTER) ----------------
  if (phase === 'ending') {
    const isSavePrompt =
      endingFlow === 'ch0_save' ||
      endingFlow === 'ch1_save' ||
      endingFlow === 'ch1p4_save' ||
      endingFlow === 'ch2_save';
    const isReviewPrompt =
      endingFlow === 'ch1_review_prompt' || endingFlow === 'ch2_review_prompt';
    const isCh2Review = endingFlow === 'ch2_review_prompt';
    const isCh2Complete = endingFlow === 'ch2_complete';

    const saveBadge =
      endingFlow === 'ch0_save'
        ? 'End of Chapter 0'
        : endingFlow === 'ch1_save'
          ? 'Chapter 1 — Part 2 Complete'
          : endingFlow === 'ch1p4_save'
            ? 'Chapter 1 — Part 4 Complete'
            : 'Chapter 2 — Part 2 Complete';

    const saveSubtitle =
      endingFlow === 'ch0_save'
        ? 'Save your clear checkpoint before continuing into Chapter 1.'
        : endingFlow === 'ch1_save'
          ? 'Save your Story Mode progress before preparing for the First Logic Tribunal.'
          : endingFlow === 'ch1p4_save'
            ? 'Save your progress before continuing into Chapter 2: Fly Me To The Sun... Not!'
            : 'Save your Story Mode progress before preparing for the Second Logic Tribunal.';

    const saveContinueLabel =
      endingFlow === 'ch0_save'
        ? 'Continue to Chapter 1'
        : endingFlow === 'ch1p4_save'
          ? 'Continue to Chapter 2'
          : 'Continue';

    return (
      <main className="fixed inset-0 z-50 flex items-center justify-center bg-black p-4">
        {renderBlackFadeOverlay()}
        <motion.div
          key={endingFlow}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="aa-notched-plate w-full max-w-lg border-2 border-amber-400/75 bg-[#140C08] p-7 text-center text-slate-100 shadow-[0_0_60px_rgba(245,158,11,0.28)] sm:p-8"
        >
          {isSavePrompt && (
            <>
              <div className="inline-flex items-center gap-2 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 px-3 py-1 font-mono text-xs font-black tracking-widest text-slate-950 uppercase">
                <Save className="h-3.5 w-3.5" />
                {saveBadge}
              </div>
              <h2 className="mt-4 font-display text-2xl font-extrabold uppercase text-amber-300 sm:text-3xl">
                Save Progress?
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                {saveSubtitle}
              </p>

              <div className="mt-5 grid grid-cols-3 gap-2.5">
                {SLOT_KEYS.map((slotKey) => {
                  const existing = storySaveSlots[slotKey];
                  const justSaved = savedToastSlot === slotKey;
                  return (
                    <button
                      key={slotKey}
                      type="button"
                      onClick={() => {
                        saveCurrentProgressToSlot(
                          slotKey,
                          chapterLines[chapterLines.length - 1],
                          chapterLines.length - 1
                        );
                      }}
                      className={`aa-notched-sm border p-3 text-left transition-colors ${
                        justSaved
                          ? 'border-emerald-400 bg-emerald-950/60 text-emerald-200'
                          : 'border-amber-400/45 bg-slate-950/85 hover:border-amber-300'
                      }`}
                    >
                      <div className="flex items-center justify-between font-mono text-[10px] font-bold text-amber-300">
                        <span>SLOT 0{slotKey}</span>
                        {justSaved && <Check className="h-3.5 w-3.5 text-emerald-400" />}
                      </div>
                      <div className="mt-1 truncate text-xs font-semibold text-slate-200">
                        {existing ? existing.chapterTitle : 'Empty'}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="mt-6 flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playSelect();
                    if (endingFlow === 'ch0_save') {
                      runBlackPauseTransition(() => {
                        openChapterTitleCard('chapter_1');
                      });
                    } else if (endingFlow === 'ch1_save') {
                      runBlackPauseTransition(() => {
                        setActiveLessonModuleId('module_1');
                        setActiveTrialChapter(1);
                        setEndingFlow('ch1_review_prompt');
                      });
                    } else if (endingFlow === 'ch1p4_save') {
                      runBlackPauseTransition(() => {
                        openChapterTitleCard('chapter_2');
                      });
                    } else {
                      runBlackPauseTransition(() => {
                        setActiveLessonModuleId('module_2');
                        setActiveTrialChapter(2);
                        setEndingFlow('ch2_review_prompt');
                      });
                    }
                  }}
                  className="aa-notched-sm border border-yellow-200 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 px-6 py-2.5 font-display text-xs font-extrabold uppercase text-slate-950 shadow hover:brightness-105"
                >
                  {saveContinueLabel}
                </button>
              </div>
            </>
          )}

          {isReviewPrompt && (
            <>
              <div className="inline-flex items-center gap-2 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 px-3 py-1 font-mono text-xs font-black tracking-widest text-slate-950 uppercase">
                <BookOpen className="h-3.5 w-3.5" />
                Tribunal Preparation
              </div>
              <h2 className="mt-4 font-display text-2xl font-extrabold uppercase text-amber-300">
                {isCh2Review ? 'Review Lesson 2 First?' : 'Review Lesson 1 First?'}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-200">
                {isCh2Review
                  ? "Review Lesson 2 (Compound Propositions & Logical Connectives) in your notebook before entering Chapter 2's Second Logic Tribunal?"
                  : "Review Lesson 1 (Propositions & Truth Values) in your notebook before entering Chapter 1's Logic Tribunal?"}
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playSelect();
                    const moduleToOpen = isCh2Review ? 'module_2' : 'module_1';
                    runBlackPauseTransition(() => {
                      setActiveLessonModuleId(moduleToOpen);
                      setActiveTrialChapter(isCh2Review ? 2 : 1);
                      setStoryLessonOverlay('pre_trial_review');
                    });
                  }}
                  className="aa-notched-sm border border-yellow-200 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 px-6 py-2.5 font-display text-xs font-extrabold uppercase text-slate-950 shadow hover:brightness-105"
                >
                  {isCh2Review ? 'Yes, Open Lesson 2' : 'Yes, Open Lesson 1'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playSelect();
                    runBlackPauseTransition(() => {
                      setActiveTrialChapter(isCh2Review ? 2 : 1);
                      setPhase('trial');
                    });
                  }}
                  className="aa-notched-sm border border-slate-600 bg-slate-900 px-5 py-2.5 font-display text-xs font-bold uppercase text-slate-200 hover:border-amber-300"
                >
                  No, Proceed to Trial
                </button>
              </div>
            </>
          )}

          {isCh2Complete && (
            <>
              <div className="inline-flex items-center gap-2 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 px-3 py-1 font-mono text-xs font-black tracking-widest text-slate-950 uppercase">
                Chapter 2 Complete
              </div>
              <h2 className="mt-4 font-display text-2xl font-extrabold uppercase text-amber-300 sm:text-3xl">
                Second Logic Tribunal Cleared
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                You navigated the compound proposition tribunal and shattered Marco&apos;s PANIC ATTACK breakdown. Both Rose and Marco are now under containment while the true mastermind remains inside the hall—upcoming chapters are still in development.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playSelect();
                    runBlackPauseTransition(() => {
                      setPhase('menu');
                    });
                  }}
                  className="aa-notched-sm border border-yellow-200 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 px-6 py-2.5 font-display text-xs font-extrabold uppercase text-slate-950 shadow hover:brightness-105"
                >
                  Story Mode Menu
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playBack();
                    runBlackPauseTransition(() => {
                      onBackToMenu();
                    });
                  }}
                  className="aa-notched-sm border border-slate-600 bg-slate-900 px-5 py-2.5 font-display text-xs font-bold uppercase text-slate-200 hover:border-amber-300"
                >
                  Main Menu
                </button>
              </div>
            </>
          )}
        </motion.div>
      </main>
    );
  }

  // ---------------- CHAPTER VN READER (DRV3 DUAL-SPRITE + 2-CHAR FIGHTS + PAN + TRANSFER) ----------------
  if (phase === 'chapter' && currentLine) {
    const visibleText = currentLine.text.slice(0, revealedChars);
    const isTyping = revealedChars < currentLine.text.length;
    const isNarration = currentLine.speaker === 'Narration';
    const isAlexSpeaking =
      currentLine.speaker === 'Alex' || currentLine.speaker === 'ALEX';
    const isTransferring = locationTransferPhase !== 'none';

    const showCenterSprite =
      !isTransferring && !currentLine.hideSprite && Boolean(currentLine.character);
    const hasSecondarySprite =
      showCenterSprite && Boolean(currentLine.secondaryCharacter);

    const showAlexRightBox =
      !isTransferring &&
      Boolean(currentLine.isConversation) &&
      !currentLine.hideSprite &&
      Boolean(currentLine.character) &&
      currentLine.character !== 'Alex';

    const primaryIsDimmed =
      hasSecondarySprite &&
      currentLine.speaker !== currentLine.character &&
      currentLine.speaker === currentLine.secondaryCharacter;

    const secondaryIsDimmed =
      hasSecondarySprite &&
      currentLine.speaker !== currentLine.secondaryCharacter &&
      currentLine.speaker === currentLine.character;

    return (
      <motion.main
        key={screenShakeKey}
        animate={
          screenShakeKey > 0
            ? {
                x: [0, -16, 16, -10, 10, -5, 5, 0],
                y: [0, 7, -7, 4, -4, 0],
              }
            : currentLine.fx === 'heartbeat' && !reducedMotion
              ? { scale: [1, 1.008, 1] }
              : { x: 0, y: 0, scale: 1 }
        }
        transition={
          screenShakeKey > 0
            ? { duration: 0.48, ease: 'easeOut' }
            : currentLine.fx === 'heartbeat'
              ? { repeat: Infinity, duration: 1.15, ease: 'easeInOut' }
              : { duration: 0.25 }
        }
        className="relative flex h-screen w-full flex-col justify-between overflow-hidden bg-amber-50 text-slate-900 select-none dark:bg-[#0D0704] dark:text-slate-100"
      >
        {renderBlackFadeOverlay()}

        {/* Backdrop Wrapper with DRV3 Horizontal Panning when Speakers Alternate */}
        <motion.div
          aria-hidden="true"
          animate={{ x: reducedMotion ? 0 : stagePanX }}
          transition={{ type: 'spring', stiffness: 130, damping: 20 }}
          className="pointer-events-none absolute -inset-x-6 inset-y-0"
        >
          <StageBackdrop
            stage={currentLine.stage}
            subtleZoom={
              !reducedMotion &&
              (currentLine.fx === 'camera_zoom' ||
                currentLine.fx === 'tension_pulse' ||
                currentLine.fx === 'heartbeat')
            }
          />
        </motion.div>

        {/* Atmospheric Color Wash: Warm Yellow-Orange OR Stark Lockdown Blue */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 z-[2] transition-colors duration-700 ${
            currentLine.lockdownBlue
              ? 'bg-gradient-to-br from-sky-950/60 via-blue-950/48 to-slate-950/78'
              : 'bg-gradient-to-br from-yellow-300/14 via-amber-400/10 to-orange-500/18 dark:from-yellow-500/10 dark:via-amber-600/14 dark:to-orange-950/48'
          }`}
        />
        <div className="thh-grid-overlay pointer-events-none absolute inset-0 z-[3]" />

        {/* Suspense FX: Power Outage Flicker (Page 8 Ch 1) */}
        <AnimatePresence>
          {powerOutageActive && !reducedMotion && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 0.75, 0.15, 0.96, 0.96, 0] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.5, times: [0, 0.12, 0.24, 0.36, 0.78, 1] }}
              aria-hidden="true"
              className="pointer-events-none fixed inset-0 z-40 bg-black"
            />
          )}
        </AnimatePresence>

        {/* Suspense FX: Intercom Acoustic Ripple */}
        {currentLine.fx === 'intercom_pulse' && !reducedMotion && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-10 z-[5] flex justify-center"
          >
            <motion.div
              initial={{ scale: 0.4, opacity: 0.85 }}
              animate={{ scale: 2.6, opacity: 0 }}
              transition={{ repeat: Infinity, duration: 1.4, ease: 'easeOut' }}
              className="h-28 w-28 rounded-full border-2 border-emerald-400/80 shadow-[0_0_24px_rgba(16,185,129,0.5)]"
            />
          </div>
        )}

        {/* Suspense FX: CRT Green Phosphor Glow & Scanlines */}
        {currentLine.fx === 'crt_glow' && (
          <>
            <motion.div
              aria-hidden="true"
              animate={reducedMotion ? { opacity: 0.25 } : { opacity: [0.16, 0.34, 0.2] }}
              transition={{ repeat: Infinity, duration: 1.8, ease: 'easeInOut' }}
              className="pointer-events-none absolute inset-0 z-[4] bg-[radial-gradient(circle_at_45%_42%,rgba(16,185,129,0.28),transparent_62%)]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-[4] opacity-15"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(0deg, transparent 0px, transparent 3px, rgba(16,185,129,0.45) 3px, rgba(16,185,129,0.45) 4px)',
              }}
            />
          </>
        )}

        {/* Suspense FX: Shutter Slam Hazard Strobe */}
        <AnimatePresence>
          {shutterAlarmActive && !reducedMotion && (
            <motion.div
              initial={{ opacity: 0.85 }}
              animate={{ opacity: [0.85, 0.2, 0.65, 0] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.35 }}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-[6] border-y-8 border-sky-400/75 bg-sky-500/18"
            />
          )}
        </AnimatePresence>

        {/* Suspense FX: Tension Pulse & Heartbeat Dark Crimson Vignette */}
        {(currentLine.fx === 'tension_pulse' || currentLine.fx === 'heartbeat') && (
          <motion.div
            aria-hidden="true"
            animate={
              reducedMotion
                ? { opacity: 0.45 }
                : currentLine.fx === 'heartbeat'
                  ? { opacity: [0.3, 0.78, 0.32] }
                  : { opacity: [0.22, 0.5, 0.22] }
            }
            transition={{
              repeat: Infinity,
              duration: currentLine.fx === 'heartbeat' ? 1.05 : 2.1,
              ease: 'easeInOut',
            }}
            className={`pointer-events-none absolute inset-0 z-[5] ${
              currentLine.fx === 'heartbeat'
                ? 'bg-[radial-gradient(circle_at_50%_45%,transparent_38%,rgba(185,28,28,0.62)_100%)]'
                : 'bg-[radial-gradient(circle_at_50%_45%,transparent_44%,rgba(15,23,42,0.72)_100%)]'
            }`}
          />
        )}

        {/* White Bracelet-Snap Flash */}
        <AnimatePresence>
          {whiteFlashActive && (
            <motion.div
              initial={{ opacity: 0.94 }}
              animate={{ opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.44 }}
              aria-hidden="true"
              className="pointer-events-none fixed inset-0 z-40 bg-white"
            />
          )}
        </AnimatePresence>

        {/* Location Transfer Curtain (~3s fade to black -> ~3s pause -> reveal room showcase) */}
        <AnimatePresence>
          {locationTransferPhase === 'out' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 1 }}
              transition={{ duration: 3.0, ease: 'easeInOut' }}
              aria-hidden="true"
              className="pointer-events-auto fixed inset-0 z-50 bg-black"
            />
          )}
          {locationTransferPhase === 'black_pause' && (
            <div
              aria-hidden="true"
              className="pointer-events-auto fixed inset-0 z-50 bg-black"
            />
          )}
          {locationTransferPhase === 'showcase' && (
            <motion.div
              initial={{ opacity: 1 }}
              animate={{ opacity: 0 }}
              transition={{ duration: 0.85, ease: 'easeOut' }}
              aria-hidden="true"
              className="pointer-events-none fixed inset-0 z-50 bg-black"
            />
          )}
        </AnimatePresence>

        {/* Smooth Fade-In From Black After CRT Boot or Title Card */}
        <AnimatePresence>
          {chapterFadeIn && (
            <motion.div
              initial={{ opacity: 1 }}
              animate={{ opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.6 }}
              aria-hidden="true"
              className="pointer-events-none fixed inset-0 z-50 bg-black"
            />
          )}
        </AnimatePresence>

        {/* TOP HUD: Left CHAPTER X + Title ONLY (no location) | Right Skip Button */}
        <header className="relative z-20 flex shrink-0 w-full items-start justify-between gap-3 px-4 pt-3 sm:px-7 sm:pt-4">
          <div className="relative flex items-center">
            <div
              className={`-skew-x-12 border-2 px-4 py-2 shadow-xl ${
                currentLine.lockdownBlue
                  ? 'border-sky-300/85 bg-slate-950/92 text-white'
                  : 'border-amber-400 bg-white/95 text-slate-950 dark:border-amber-300 dark:bg-slate-950/92 dark:text-white'
              }`}
            >
              <div className="skew-x-12 flex items-center gap-2.5">
                <span className="bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 px-2 py-0.5 font-mono text-[11px] font-black tracking-wider text-slate-950 uppercase">
                  {chapterMeta.number}
                </span>
                <span className="font-display text-sm font-extrabold tracking-wide uppercase sm:text-base">
                  {chapterMeta.name}
                </span>
              </div>
            </div>
          </div>

          {/* Top-Right Skip Control */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                soundEngine.playSelect();
                setIsSkipping((s) => !s);
              }}
              aria-pressed={isSkipping}
              className={`-skew-x-12 border-2 px-4 py-1.5 font-display text-xs font-extrabold uppercase shadow-lg transition-colors ${
                isSkipping
                  ? 'border-yellow-200 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 text-slate-950'
                  : currentLine.lockdownBlue
                    ? 'border-sky-400/60 bg-slate-950/88 text-sky-100 hover:border-amber-300 hover:text-amber-300'
                    : 'border-amber-500/60 bg-white/92 text-slate-900 hover:border-orange-500 dark:border-amber-400/50 dark:bg-slate-950/88 dark:text-amber-200 dark:hover:border-amber-300'
              }`}
            >
              <span className="skew-x-12 inline-flex items-center gap-1.5">
                {isSkipping ? (
                  <>
                    <Pause className="h-3.5 w-3.5" />
                    Skipping
                  </>
                ) : (
                  <>
                    <FastForward className="h-3.5 w-3.5" />
                    Skip
                  </>
                )}
              </span>
            </button>
          </div>
        </header>

        {/* CENTER STAGE: Waist-Up VN Sprites Anchored Behind Footer & Cropped Cleanly */}
        <div
          onClick={handleAdvanceChapter}
          className={`relative z-10 mx-auto flex min-h-0 w-full max-w-6xl flex-1 cursor-pointer justify-center px-4 sm:px-6 ${
            currentLine.character === 'AXIOM' ? 'items-center pb-4' : 'items-end'
          }`}
        >
          {/* Torn Notebook Evidence Visual Overlay (Chapter 1 Page 7) */}
          <AnimatePresence>
            {currentLine.showNotebookProp && !isTransferring && (
              <motion.div
                initial={{ opacity: 0, y: 20, rotate: -2 }}
                animate={{ opacity: 1, y: 0, rotate: -2 }}
                exit={{ opacity: 0, y: 12 }}
                transition={{ duration: 0.35 }}
                className="pointer-events-none relative z-20 my-auto w-full max-w-sm border-2 border-amber-500/75 bg-[#FAF4E4] p-5 text-slate-900 shadow-[0_18px_45px_rgba(0,0,0,0.75)]"
              >
                <div className="flex items-center justify-between border-b border-rose-400/45 pb-2">
                  <div className="flex items-center gap-2 font-mono text-[11px] font-bold tracking-wider text-rose-700 uppercase">
                    <FileText className="h-4 w-4" />
                    Torn Spiral Sheet — Pg. 1
                  </div>
                  <span className="font-mono text-[10px] text-slate-500">21:42</span>
                </div>
                <div className="mt-3 space-y-2 font-mono text-xs leading-relaxed text-slate-800">
                  <div className="border-b border-sky-300/60 pb-1">
                    p: Answer key accessed before lockout
                  </div>
                  <div className="border-b border-sky-300/60 pb-1">
                    q: Terminal log stamped at main podium
                  </div>
                  <div className="border-b border-sky-300/60 pb-1 text-rose-700 line-through">
                    If p → q, then relay...
                  </div>
                  <div className="pt-1 font-bold text-orange-700">
                    &rarr; CHECK MODULE 01 BEFORE CONTINUING
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Center Sprite(s): Entrance animates ONLY when character changes, not on mood swaps */}
          {showCenterSprite && currentLine.character && (
            <div className="pointer-events-none flex items-end justify-center gap-2 sm:gap-6">
              <motion.div
                key={`primary-${currentLine.character}-${primaryCharAnimKey}`}
                initial={{ opacity: 0, x: hasSecondarySprite ? -36 : 0, y: 16 }}
                animate={{
                  opacity: primaryIsDimmed ? 0.72 : 1,
                  x: 0,
                  y: 0,
                  scale: primaryIsDimmed ? 0.96 : 1,
                }}
                transition={{ duration: 0.28, ease: 'easeOut' }}
                className={`flex items-end justify-center ${
                  currentLine.character === 'AXIOM' ? '' : '-mb-20 sm:-mb-24 md:-mb-28'
                } ${
                  showAlexRightBox && !hasSecondarySprite
                    ? 'sm:-translate-x-10 md:-translate-x-14'
                    : ''
                } ${hasSecondarySprite ? 'max-w-[46vw] sm:max-w-none' : ''}`}
              >
                <CharacterSprite
                  character={currentLine.character}
                  emotion={currentLine.emotion ?? 'normal'}
                  size="xl"
                />
              </motion.div>

              {hasSecondarySprite && currentLine.secondaryCharacter && (
                <motion.div
                  key={`secondary-${currentLine.secondaryCharacter}-${secondaryCharAnimKey}`}
                  initial={{ opacity: 0, x: 36, y: 16 }}
                  animate={{
                    opacity: secondaryIsDimmed ? 0.72 : 1,
                    x: 0,
                    y: 0,
                    scale: secondaryIsDimmed ? 0.96 : 1,
                  }}
                  transition={{ duration: 0.28, ease: 'easeOut' }}
                  className={`-mb-20 sm:-mb-24 md:-mb-28 flex max-w-[46vw] items-end justify-center sm:max-w-none ${
                    showAlexRightBox ? 'md:-translate-x-16' : ''
                  }`}
                >
                  <CharacterSprite
                    character={currentLine.secondaryCharacter}
                    emotion={currentLine.secondaryEmotion ?? 'normal'}
                    size="xl"
                  />
                </motion.div>
              )}
            </div>
          )}

          {/* Right Inset Tilted Portrait Box for Alex (ONLY when conversing, never during solo monologue) */}
          <AnimatePresence>
            {showAlexRightBox && (
              <motion.div
                key="alex-right-frame"
                initial={{ opacity: 0, x: 36 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 36 }}
                transition={{ duration: 0.22, ease: 'easeOut' }}
                className="pointer-events-none absolute right-2 bottom-[-12px] z-20 sm:right-6 md:right-8"
              >
                <div
                  className={`relative h-[190px] w-[142px] -rotate-2 overflow-hidden border-[3px] shadow-[0_14px_34px_rgba(0,0,0,0.75)] transition-transform duration-200 sm:h-[260px] sm:w-[196px] md:h-[300px] md:w-[224px] ${
                    isAlexSpeaking
                      ? 'scale-[1.03] border-amber-300 ring-2 ring-orange-500/70'
                      : currentLine.lockdownBlue
                        ? 'border-sky-300/80 opacity-95'
                        : 'border-amber-400/85 opacity-95'
                  }`}
                >
                  <div
                    aria-hidden="true"
                    className={`absolute inset-0 ${
                      currentLine.lockdownBlue
                        ? 'bg-gradient-to-b from-slate-900 via-sky-950 to-slate-950'
                        : 'bg-gradient-to-b from-slate-900 via-amber-950/60 to-slate-950'
                    }`}
                  />
                  <div
                    aria-hidden="true"
                    className="thh-grid-overlay pointer-events-none absolute inset-0 opacity-45"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-0 top-0 z-10 h-1.5 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500"
                  />

                  <div className="relative z-10 flex h-full w-full items-start justify-center overflow-hidden pt-2 sm:pt-3">
                    <div className="origin-top scale-[1.32] sm:scale-[1.4]">
                      <CharacterSprite
                        character="Alex"
                        emotion={currentLine.alexEmotion ?? 'normal'}
                        size="lg"
                      />
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* BRANCHING ROUTE CHOICE OVERLAY (Chapter 2 Free Time Route Select) */}
        <AnimatePresence>
          {currentLine.isChoicePrompt &&
            currentLine.choices &&
            currentLine.choices.length > 0 &&
            !isTransferring &&
            revealedChars >= currentLine.text.length && (
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                transition={{ duration: 0.25 }}
                className="relative z-30 mx-auto mb-2 w-full max-w-xl px-4"
              >
                <div className="mb-1.5 text-center font-mono text-[11px] font-black tracking-[0.26em] text-amber-300 uppercase drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
                  Choose Your Partner
                </div>
                <div className="flex flex-col gap-2.5">
                  {currentLine.choices.map((choice, cIdx) => {
                    const isFocused = focusedDialogueChoiceIdx === cIdx;
                    return (
                      <button
                        key={choice.targetLineId}
                        type="button"
                        onMouseEnter={() => {
                          soundEngine.playMenuHover();
                          setFocusedDialogueChoiceIdx(cIdx);
                        }}
                        onClick={() => handleSelectDialogueChoice(choice.targetLineId)}
                        className={`aa-notched-sm flex w-full items-center justify-between gap-4 border-2 px-5 py-3 text-left transition-all ${
                          isFocused
                            ? 'border-yellow-200 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 text-slate-950 shadow-[0_8px_28px_rgba(245,158,11,0.45)]'
                            : 'border-amber-400/75 bg-slate-950/92 text-slate-100 hover:border-amber-300'
                        }`}
                      >
                        <div>
                          <div className="font-display text-sm font-black uppercase sm:text-base">
                            {choice.label}
                          </div>
                          {choice.subtitle && (
                            <div
                              className={`text-xs ${
                                isFocused ? 'text-slate-900 font-semibold' : 'text-slate-300'
                              }`}
                            >
                              {choice.subtitle}
                            </div>
                          )}
                        </div>
                        <ChevronsRight className="h-5 w-5 shrink-0" />
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}
        </AnimatePresence>

        {/* BOTTOM DIALOGUE BOX (Hidden briefly during location showcase pause) */}
        <footer
          className={`relative z-30 shrink-0 w-full px-3 pt-1 pb-2.5 transition-opacity duration-300 sm:px-6 sm:pb-3.5 ${
            locationTransferPhase === 'showcase' ||
            locationTransferPhase === 'out' ||
            locationTransferPhase === 'black_pause'
              ? 'pointer-events-none opacity-0'
              : 'opacity-100'
          }`}
        >
          <div className="mx-auto max-w-5xl">
            <div className="flex items-end justify-between pl-2 sm:pl-4">
              <div
                className={`-skew-x-12 border-2 border-b-0 px-5 py-1 shadow-md ${
                  currentLine.speaker === 'AXIOM'
                    ? 'border-emerald-300 bg-emerald-500 text-slate-950'
                    : isAlexSpeaking || isNarration
                      ? 'border-yellow-200 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 text-slate-950'
                      : 'border-amber-300 bg-slate-900 text-amber-300 dark:bg-slate-950'
                }`}
              >
                <span className="skew-x-12 inline-block font-display text-sm font-black tracking-wide uppercase sm:text-base">
                  {isNarration || isAlexSpeaking ? 'ALEX' : currentLine.speaker}
                </span>
              </div>
            </div>

            <div
              onClick={handleAdvanceChapter}
              role="button"
              tabIndex={0}
              aria-label="Advance dialogue"
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleAdvanceChapter();
                }
              }}
              className="relative cursor-pointer overflow-hidden border-2 border-amber-500/80 bg-white/94 px-5 py-4 shadow-[0_-8px_32px_rgba(0,0,0,0.38)] backdrop-blur-md dark:border-amber-400/75 dark:bg-[#0B0E14]/90 sm:px-7 sm:py-5"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 bottom-0 left-0 w-2 bg-gradient-to-b from-yellow-300 via-amber-400 to-orange-500"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 right-0 bottom-0 w-2 bg-gradient-to-b from-yellow-300 via-amber-400 to-orange-500"
              />

              <p
                className={`min-h-[3.5rem] pr-9 pl-2 text-base font-medium leading-relaxed sm:min-h-[3.9rem] sm:text-lg md:text-xl ${
                  isNarration
                    ? 'italic text-slate-700 dark:text-slate-200'
                    : 'text-slate-900 dark:text-slate-50'
                }`}
              >
                {visibleText}
              </p>

              {!isTyping && (
                <motion.div
                  aria-hidden="true"
                  animate={reducedMotion ? { opacity: 1 } : { x: [0, 4, 0], opacity: [0.75, 1, 0.75] }}
                  transition={{ repeat: Infinity, duration: 0.95, ease: 'easeInOut' }}
                  className="pointer-events-none absolute right-5 bottom-3 text-orange-600 dark:text-amber-300"
                >
                  <ChevronsRight className="h-5 w-5 stroke-[2.75]" />
                </motion.div>
              )}
            </div>

            <div className="mt-2 flex items-center justify-end pr-1">
              <button
                type="button"
                onClick={() => {
                  setIsSkipping(false);
                  soundEngine.playSelect();
                  setStoryMenu('root');
                }}
                className="-skew-x-12 inline-flex items-center gap-2 border-2 border-amber-500/70 bg-white/92 px-4 py-1.5 font-display text-xs font-extrabold tracking-wider text-slate-900 uppercase shadow-md transition-colors hover:border-orange-500 hover:bg-amber-50 dark:border-amber-400/70 dark:bg-slate-950/92 dark:text-amber-300 dark:hover:border-yellow-300"
              >
                <span className="skew-x-12 inline-flex items-center gap-1.5">
                  <MenuIcon className="h-3.5 w-3.5" />
                  Menu
                </span>
              </button>
            </div>
          </div>
        </footer>

        {renderStoryMenuModals()}
      </motion.main>
    );
  }

  // ---------------- PRE-PLAY STORY MODE MENU (ONLY CHOICES, NO TEXT SHOWCASE BOX) ----------------
  return (
    <main className="relative flex min-h-screen w-full flex-col justify-between overflow-hidden bg-amber-50 text-slate-900 dark:bg-[#0D0704] dark:text-white">
      {renderBlackFadeOverlay()}
      <StageBackdrop stage="lockdown" />
      <div className="thh-grid-overlay pointer-events-none absolute inset-0 z-[1]" />

      {/* Centered Spinning Bullet Reticle & Revolver Cylinder Backdrop */}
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
        className="pointer-events-none absolute top-0 bottom-0 left-7 z-[5] hidden w-px bg-gradient-to-b from-yellow-300 via-amber-400 to-orange-500 opacity-70 sm:block"
      />

      <div className="relative z-20">
        <UnifiedHeader
          title="Story Mode"
          backLabel="Main Menu"
          onBack={onBackToMenu}
        />
      </div>

      {/* Choices Only — New Game & Load Game */}
      <div className="relative z-10 flex flex-1 items-center py-6">
        <nav
          aria-label="Story Mode Menu"
          className="flex w-full max-w-xl flex-col justify-center gap-3.5 pr-4 lg:pr-8"
        >
          {(
            [
              {
                id: 'new_game' as const,
                num: '01',
                label: 'New Game',
                tag: 'CHAPTER 0 – CHAPTER 2',
              },
              {
                id: 'load_game' as const,
                num: '02',
                label: 'Load Game',
                tag: 'SAVED SLOTS',
              },
            ] as const
          ).map((item, idx) => {
            const active = hoveredChoice === item.id;
            return (
              <motion.button
                key={item.id}
                type="button"
                initial={{ x: -80 }}
                animate={{ x: active ? 6 : 0 }}
                transition={{
                  type: 'spring',
                  stiffness: 300,
                  damping: 25,
                  delay: idx * 0.05,
                }}
                whileTap={{ scale: 0.985 }}
                onMouseEnter={() => {
                  soundEngine.playMenuHover();
                  setHoveredChoice(item.id);
                }}
                onFocus={() => setHoveredChoice(item.id)}
                onClick={() => {
                  if (item.id === 'new_game') {
                    soundEngine.playSelect();
                    setDevNoticeModalOpen(true);
                  } else {
                    soundEngine.playSelect();
                    setLoadModalOpen(true);
                  }
                }}
                className={`group relative flex items-center justify-between gap-4 py-4.5 pr-6 pl-12 text-left transition-colors duration-150 sm:pl-14 ${
                  active
                    ? 'aa-notched-sm border-y-2 border-yellow-200 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 text-slate-950 shadow-[0_8px_28px_rgba(249,115,22,0.45)]'
                    : 'rounded-r-md border-y border-amber-500/35 bg-white/90 text-slate-900 hover:border-orange-500 hover:bg-amber-50/95 dark:border-amber-400/25 dark:bg-[#160D07]/88 dark:text-slate-100 dark:hover:border-orange-400/70 dark:hover:bg-[#23150B]/95'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`absolute left-[21px] hidden h-3.5 w-3.5 rounded-full border-2 transition-all duration-150 sm:block ${
                    active
                      ? 'scale-110 border-slate-950 bg-orange-600 ring-2 ring-white'
                      : 'border-amber-500/70 bg-white group-hover:border-orange-600 dark:border-amber-400/50 dark:bg-slate-950 dark:group-hover:border-amber-300'
                  }`}
                />

                <div className="flex items-center gap-3">
                  <span
                    className={`font-mono text-xs font-bold ${
                      active ? 'text-slate-950/80' : 'opacity-70'
                    }`}
                  >
                    {item.num}
                  </span>
                  <span
                    className={`font-display text-base font-bold tracking-wide uppercase whitespace-nowrap sm:text-xl ${
                      active ? 'text-slate-950' : ''
                    }`}
                  >
                    {item.label}
                  </span>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span
                    className={`hidden font-mono text-[11px] font-semibold sm:inline ${
                      active ? 'text-slate-950/85' : 'text-slate-500 dark:text-amber-200/70'
                    }`}
                  >
                    {item.tag}
                  </span>
                  {item.id === 'new_game' ? (
                    <Play className={`h-4 w-4 shrink-0 ${active ? 'text-slate-950' : ''}`} />
                  ) : (
                    <FolderOpen className={`h-4 w-4 shrink-0 ${active ? 'text-slate-950' : ''}`} />
                  )}
                </div>
              </motion.button>
            );
          })}
        </nav>
      </div>

      {/* NEW GAME UNDER DEVELOPMENT + DIFFICULTY SELECTION MODAL */}
      {devNoticeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/82 p-4 backdrop-blur-sm">
          <motion.div
            initial={{ scale: 0.94, y: 16 }}
            animate={{ scale: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 24 }}
            className="aa-notched-plate w-full max-w-lg border-2 border-amber-400/80 bg-[#FAF6ED] p-6 text-slate-900 shadow-2xl dark:bg-[#140C08] dark:text-slate-100"
          >
            <div className="flex items-center gap-2.5 text-orange-700 dark:text-amber-300">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <h2 className="font-display text-lg font-extrabold uppercase">
                Story Mode Under Development
              </h2>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              Story Mode is still in active development. You can play through Chapter 0, Chapter 1 (including Part 4), and Chapter 2—featuring both Logic Tribunals and PANIC ATTACK.
            </p>

            {/* Difficulty Selection */}
            <div className="mt-4 border-t border-amber-500/30 pt-4">
              <div className="mb-2.5">
                <span className="font-mono text-xs font-extrabold tracking-widest text-orange-700 uppercase dark:text-amber-300">
                  Select Difficulty
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {(
                  [
                    { id: 'easy' as StoryDifficulty, label: 'Easy' },
                    { id: 'normal' as StoryDifficulty, label: 'Normal' },
                    { id: 'hard' as StoryDifficulty, label: 'Hard' },
                  ] as const
                ).map((opt) => {
                  const selected = storyDifficulty === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playSelect();
                        setStoryDifficulty(opt.id);
                      }}
                      className={`aa-notched-sm border-2 px-3 py-3 text-center transition-all ${
                        selected
                          ? 'border-yellow-200 bg-gradient-to-br from-yellow-300 via-amber-400 to-orange-500 text-slate-950 shadow-md'
                          : 'border-amber-500/35 bg-white/90 text-slate-800 hover:border-orange-500 dark:border-slate-700 dark:bg-slate-950/80 dark:text-slate-200 dark:hover:border-amber-400'
                      }`}
                    >
                      <div className="font-display text-sm font-black uppercase">
                        {opt.label}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playBack();
                  setDevNoticeModalOpen(false);
                }}
                className="aa-notched-sm border border-slate-300 px-4 py-2 font-display text-xs font-bold uppercase dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={beginNewGameAfterDevModal}
                className="aa-notched-sm border border-yellow-200 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 px-5 py-2 font-display text-xs font-extrabold uppercase text-slate-950 shadow hover:brightness-105"
              >
                Start New Game
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* LOAD GAME MODAL DIALOG (Redundant copy removed) */}
      {loadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/82 p-4 backdrop-blur-sm">
          <motion.div
            initial={{ scale: 0.94, y: 18 }}
            animate={{ scale: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 24 }}
            className="aa-notched-plate max-h-[88vh] w-full max-w-4xl overflow-y-auto border-2 border-amber-400/75 bg-[#FAF6ED] p-6 text-slate-900 shadow-2xl dark:bg-[#140C08] dark:text-slate-100"
          >
            <div className="flex items-center justify-between border-b border-amber-500/35 pb-3">
              <div className="flex items-center gap-2.5">
                <HardDrive className="h-5 w-5 text-orange-700 dark:text-amber-300" />
                <h2 className="font-display text-xl font-extrabold uppercase">
                  Load Game
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close Load Game Dialog"
                onClick={() => {
                  soundEngine.playBack();
                  setLoadModalOpen(false);
                }}
                className="p-1 text-slate-500 hover:text-orange-600 dark:text-slate-400 dark:hover:text-amber-300"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
              {SLOT_KEYS.map((slotKey) => {
                const slot = storySaveSlots[slotKey];
                return (
                  <div
                    key={slotKey}
                    className="aa-notched-sm flex flex-col overflow-hidden border-2 border-amber-500/45 bg-white/95 shadow-lg dark:border-amber-400/35 dark:bg-slate-950/95"
                  >
                    <div className="relative h-40 w-full overflow-hidden border-b border-amber-500/30 bg-slate-900">
                      {slot ? (
                        <>
                          <StageBackdrop stage={slot.stage ?? 'forum'} />
                          {slot.lockdownBlue && (
                            <div className="pointer-events-none absolute inset-0 z-[2] bg-sky-900/55" />
                          )}
                          <div className="thh-grid-overlay pointer-events-none absolute inset-0 z-[3]" />
                          {slot.character && (
                            <div className="relative z-10 flex h-full w-full items-end justify-center pt-2">
                              <CharacterSprite
                                character={slot.character}
                                emotion={slot.emotion ?? 'normal'}
                                size="sm"
                              />
                            </div>
                          )}
                          <div className="absolute top-2 left-2 z-20 bg-slate-950/85 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                            SLOT 0{slotKey}
                          </div>
                        </>
                      ) : (
                        <div className="flex h-full flex-col items-center justify-center gap-1.5 text-slate-500">
                          <HardDrive className="h-6 w-6 opacity-45" />
                          <span className="font-mono text-xs font-bold">SLOT 0{slotKey} · EMPTY</span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-4">
                      {slot ? (
                        <>
                          <div>
                            <h3 className="font-display text-sm font-extrabold uppercase text-orange-700 dark:text-amber-300">
                              {slot.chapterTitle}
                            </h3>
                            <p className="mt-0.5 text-xs font-bold text-slate-800 dark:text-slate-100">
                              {slot.sceneLabel}
                            </p>
                            {slot.excerpt && (
                              <p className="mt-1.5 line-clamp-2 text-xs italic text-slate-600 dark:text-slate-300">
                                &ldquo;{slot.excerpt}&rdquo;
                              </p>
                            )}
                            <p className="mt-2 font-mono text-[10px] text-slate-500 dark:text-slate-400">
                              {slot.updatedAt}
                            </p>
                          </div>

                          <div className="mt-4 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => resumeSavedSlot(slot)}
                              className="aa-notched-sm inline-flex flex-1 items-center justify-center gap-1.5 border border-yellow-200 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 px-3 py-2 font-display text-xs font-extrabold uppercase text-slate-950 shadow hover:brightness-105"
                            >
                              <Play className="h-3.5 w-3.5" />
                              Load
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete Slot 0${slotKey}`}
                              onClick={() => {
                                soundEngine.playSelect();
                                setConfirmDeleteSlot(slotKey);
                              }}
                              className="aa-notched-sm border border-rose-500/60 bg-white px-2.5 py-2 text-rose-700 hover:bg-rose-50 dark:bg-slate-900 dark:text-rose-300 dark:hover:bg-rose-950/60"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </>
                      ) : (
                        <div className="py-4 text-center font-display text-sm font-bold text-slate-700 dark:text-slate-300">
                          No Saved State
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        </div>
      )}

      {/* Confirm Delete Local Save Slot */}
      {confirmDeleteSlot && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
          <div className="aa-notched-plate w-full max-w-md border-2 border-rose-500/65 bg-[#FAF6ED] p-6 text-slate-900 shadow-2xl dark:bg-[#140B0E] dark:text-slate-100">
            <h3 className="font-display text-lg font-extrabold uppercase">
              Delete Save Slot 0{confirmDeleteSlot}?
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              This removes the saved Story Mode progress in Slot 0{confirmDeleteSlot}.
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playBack();
                  setConfirmDeleteSlot(null);
                }}
                className="aa-notched-sm border border-slate-300 px-4 py-2 font-display text-xs font-bold uppercase dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playPaperCrumple();
                  onDeleteSlot(confirmDeleteSlot);
                  setConfirmDeleteSlot(null);
                }}
                className="aa-notched-sm bg-rose-700 px-5 py-2 font-display text-xs font-extrabold uppercase text-white hover:bg-rose-600"
              >
                Delete Slot
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
