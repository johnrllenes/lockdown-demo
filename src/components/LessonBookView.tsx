import { Fragment, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Lock,
  RefreshCw,
  SlidersHorizontal,
  X,
  XCircle,
} from 'lucide-react';
import { LESSON_MODULES } from '../data/lessonsData';
import { soundEngine } from '../lib/audio';
import { BottomControlBar } from './BottomControlBar';
import { StageBackdrop } from './StageBackdrop';
import { UnifiedHeader } from './UnifiedHeader';

interface LessonBookViewProps {
  completedModules: string[];
  bestPercent: number;
  savedWarmupAnswers: Record<string, number>;
  moduleSetIndices: Record<string, number>;
  onRecordWarmup: (itemId: string, selectedIndex: number) => void;
  onAdvanceModuleSet: (
    moduleId: string,
    nextSetIndex: number,
    nextQuestionIds: string[]
  ) => void;
  onCompleteModule: (moduleId: string) => void;
  onBackToMenu: () => void;
  onStartPracticeForCompetency: (
    competency: 'propositions' | 'connectives' | 'conditionals' | 'tautologies' | 'inference' | 'mixed'
  ) => void;
  restrictedModuleId?: string;
  storyMode?: boolean;
  storyReviewPromptOnExit?: boolean;
  onStoryReturn?: () => void;
  onOpenStoryMenu?: () => void;
  externalModalOpen?: boolean;
}

const STICKY_TAB_STYLES = [
  {
    active: 'bg-yellow-300 text-slate-950 border-amber-500 shadow-[0_-4px_14px_rgba(251,191,36,0.4)]',
    idle: 'bg-yellow-200/85 text-slate-900 border-amber-400/70 hover:bg-yellow-300 dark:bg-amber-900/75 dark:text-amber-100 dark:border-amber-500/50 dark:hover:bg-amber-800/90',
    tilt: '-rotate-1',
  },
  {
    active: 'bg-sky-300 text-slate-950 border-sky-500 shadow-[0_-4px_14px_rgba(56,189,248,0.35)]',
    idle: 'bg-sky-200/80 text-slate-900 border-sky-400/70 hover:bg-sky-300 dark:bg-sky-900/75 dark:text-sky-100 dark:border-sky-500/50 dark:hover:bg-sky-800/90',
    tilt: 'rotate-1',
  },
  {
    active: 'bg-orange-300 text-slate-950 border-orange-500 shadow-[0_-4px_14px_rgba(249,115,22,0.38)]',
    idle: 'bg-orange-200/85 text-slate-900 border-orange-400/70 hover:bg-orange-300 dark:bg-orange-900/75 dark:text-orange-100 dark:border-orange-500/50 dark:hover:bg-orange-800/90',
    tilt: '-rotate-1',
  },
  {
    active: 'bg-emerald-300 text-slate-950 border-emerald-500 shadow-[0_-4px_14px_rgba(16,185,129,0.35)]',
    idle: 'bg-emerald-200/80 text-slate-900 border-emerald-400/70 hover:bg-emerald-300 dark:bg-emerald-900/75 dark:text-emerald-100 dark:border-emerald-500/50 dark:hover:bg-emerald-800/90',
    tilt: 'rotate-1',
  },
  {
    active: 'bg-violet-300 text-slate-950 border-violet-500 shadow-[0_-4px_14px_rgba(167,139,250,0.35)]',
    idle: 'bg-violet-200/80 text-slate-900 border-violet-400/70 hover:bg-violet-300 dark:bg-violet-900/75 dark:text-violet-100 dark:border-violet-500/50 dark:hover:bg-violet-800/90',
    tilt: '-rotate-1',
  },
  {
    active: 'bg-rose-300 text-slate-950 border-rose-500 shadow-[0_-4px_14px_rgba(244,63,94,0.35)]',
    idle: 'bg-rose-200/80 text-slate-900 border-rose-400/70 hover:bg-rose-300 dark:bg-rose-900/75 dark:text-rose-100 dark:border-rose-500/50 dark:hover:bg-rose-800/90',
    tilt: 'rotate-1',
  },
];

/** Safe React formatter for **bold** and ==highlighted== text emphasis without raw HTML */
function FormattedText({ text }: { text: string }) {
  const parts = text.split(/(==[^=]+==|\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, idx) => {
        if (part.startsWith('==') && part.endsWith('==') && part.length > 4) {
          return (
            <mark
              key={idx}
              className="rounded bg-yellow-300/85 px-1 py-0.2 font-bold text-slate-950 dark:bg-amber-400/30 dark:text-amber-200"
            >
              {part.slice(2, -2)}
            </mark>
          );
        }
        if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
          return (
            <strong key={idx} className="font-bold text-slate-950 dark:text-white">
              {part.slice(2, -2)}
            </strong>
          );
        }
        return <Fragment key={idx}>{part}</Fragment>;
      })}
    </>
  );
}

const pageFlipVariants = {
  enter: (dir: number) =>
    dir >= 0
      ? { rotateY: 10, x: 14, opacity: 0.4, scale: 0.985 }
      : { rotateY: -92, x: -16, opacity: 0.12, scale: 0.99 },
  center: {
    rotateY: 0,
    x: 0,
    opacity: 1,
    scale: 1,
  },
  exit: (dir: number) =>
    dir >= 0
      ? { rotateY: -92, x: -16, opacity: 0.08, scale: 0.99 }
      : { rotateY: 10, x: 14, opacity: 0.35, scale: 0.985 },
};

export function LessonBookView({
  completedModules,
  bestPercent,
  savedWarmupAnswers,
  moduleSetIndices,
  onRecordWarmup,
  onAdvanceModuleSet,
  onCompleteModule,
  onBackToMenu,
  onStartPracticeForCompetency,
  restrictedModuleId,
  storyMode = false,
  storyReviewPromptOnExit = false,
  onStoryReturn,
  onOpenStoryMenu,
  externalModalOpen = false,
}: LessonBookViewProps) {
  const isStorySubMode = Boolean(storyMode || restrictedModuleId || storyReviewPromptOnExit);
  const visibleModules = restrictedModuleId
    ? LESSON_MODULES.filter((m) => m.id === restrictedModuleId)
    : LESSON_MODULES;
  const activeModules = visibleModules.length > 0 ? visibleModules : LESSON_MODULES;

  const [bookStage, setBookStage] = useState<'COVER' | 'OPENING' | 'OPEN'>('COVER');
  const [selectedModuleIdx, setSelectedModuleIdx] = useState(0);
  const [cardIndex, setCardIndex] = useState(0);
  const [pageDir, setPageDir] = useState<1 | -1>(1);
  const [evaluatorOpen, setEvaluatorOpen] = useState(false);
  const [evalP, setEvalP] = useState(true);
  const [evalQ, setEvalQ] = useState(false);

  const [visitedPagesByModule, setVisitedPagesByModule] = useState<Record<string, number[]>>({});
  const [sessionCompletedModules, setSessionCompletedModules] = useState<string[]>([]);

  const [lockedWarningOpen, setLockedWarningOpen] = useState(false);
  const [doneReviewModalOpen, setDoneReviewModalOpen] = useState(false);

  const [flashingModuleId, setFlashingModuleId] = useState<string | null>(null);
  const [completedToastModule, setCompletedToastModule] = useState<{
    number: string;
    title: string;
  } | null>(null);

  const bookTimersRef = useRef<number[]>([]);

  useEffect(() => {
    // Sequence: slide cover in -> pause ~1s showing brown patterned cover -> flip open -> interior open
    const t1 = window.setTimeout(() => {
      soundEngine.playPageFlip();
      setBookStage('OPENING');
    }, 1150);
    const t2 = window.setTimeout(() => {
      setBookStage('OPEN');
    }, 1680);
    bookTimersRef.current = [t1, t2];

    return () => {
      bookTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const openNotebookImmediately = () => {
    bookTimersRef.current.forEach((id) => window.clearTimeout(id));
    if (bookStage === 'OPEN') return;
    soundEngine.playPageFlip();
    setBookStage('OPENING');
    const t = window.setTimeout(() => setBookStage('OPEN'), 440);
    bookTimersRef.current = [t];
  };

  const mod = activeModules[Math.min(selectedModuleIdx, activeModules.length - 1)] ?? LESSON_MODULES[0];
  const extraPages = mod.extraConceptPages ?? [];
  const totalReadingPages = 3 + extraPages.length;
  const totalPages = isStorySubMode ? totalReadingPages : totalReadingPages + 1;
  const warmupPageIdx = isStorySubMode ? -1 : totalPages - 1;

  const currentSetIdx =
    (moduleSetIndices[mod.id] ?? 0) % mod.warmupSets.length;
  const activeWarmups = mod.warmupSets[currentSetIdx] ?? mod.warmupSets[0];

  const visitedForMod = visitedPagesByModule[mod.id] ?? [];
  const allReadingPagesVisited =
    bookStage === 'OPEN' &&
    Array.from({ length: totalReadingPages }, (_, idx) => idx).every((idx) =>
      visitedForMod.includes(idx)
    );

  // Record each reading page visited once the notebook cover opens
  useEffect(() => {
    if (bookStage !== 'OPEN') return;
    setVisitedPagesByModule((prev) => {
      const existing = prev[mod.id] ?? [];
      if (existing.includes(cardIndex)) return prev;
      return {
        ...prev,
        [mod.id]: [...existing, cardIndex],
      };
    });
  }, [bookStage, mod.id, cardIndex]);

  const isModuleCompleted = isStorySubMode
    ? sessionCompletedModules.includes(mod.id)
    : completedModules.includes(mod.id);
  const allWarmupsAttempted = activeWarmups.every(
    (item) => savedWarmupAnswers[item.id] !== undefined
  );
  const lockedCorrectCount = activeWarmups.filter(
    (item) => savedWarmupAnswers[item.id] === item.correctIndex
  ).length;
  const allWarmupsPerfect =
    !isStorySubMode && allWarmupsAttempted && lockedCorrectCount === activeWarmups.length;

  // Complete chapter: outside Story Mode on 3/3 Warm-Up accuracy; inside Story Mode ONLY once all reading pages are read
  useEffect(() => {
    const shouldCompleteNow = isStorySubMode
      ? allReadingPagesVisited && !sessionCompletedModules.includes(mod.id)
      : allWarmupsPerfect && !completedModules.includes(mod.id);

    if (!shouldCompleteNow) return;

    soundEngine.playGlitterExplosion();
    if (isStorySubMode) {
      setSessionCompletedModules((prev) =>
        prev.includes(mod.id) ? prev : [...prev, mod.id]
      );
    }
    onCompleteModule(mod.id);
    setFlashingModuleId(mod.id);
    setCompletedToastModule({ number: mod.number, title: mod.title });

    const flashTimer = window.setTimeout(() => {
      setFlashingModuleId((cur) => (cur === mod.id ? null : cur));
    }, 3200);
    const toastTimer = window.setTimeout(() => {
      setCompletedToastModule(null);
    }, 5000);
    return () => {
      window.clearTimeout(flashTimer);
      window.clearTimeout(toastTimer);
    };
  }, [
    isStorySubMode,
    allReadingPagesVisited,
    sessionCompletedModules,
    allWarmupsPerfect,
    completedModules,
    mod.id,
    mod.number,
    mod.title,
    onCompleteModule,
  ]);

  const allStoryModulesRead = activeModules.every((m) =>
    sessionCompletedModules.includes(m.id)
  );

  const handleAttemptExit = () => {
    if (isStorySubMode) {
      if (!allStoryModulesRead) {
        soundEngine.playWrong();
        setLockedWarningOpen(true);
        return;
      }
      if (storyReviewPromptOnExit) {
        soundEngine.playSelect();
        setDoneReviewModalOpen(true);
        return;
      }
      soundEngine.playSelect();
      if (onStoryReturn) {
        onStoryReturn();
      } else {
        onBackToMenu();
      }
      return;
    }

    onBackToMenu();
  };

  const selectModule = (idx: number) => {
    if (idx === selectedModuleIdx || idx < 0 || idx >= activeModules.length) return;
    soundEngine.playPageFlip();
    setPageDir(idx > selectedModuleIdx ? 1 : -1);
    setSelectedModuleIdx(idx);
    setCardIndex(0);
  };

  const goToPage = (targetPage: number) => {
    if (targetPage === cardIndex || targetPage < 0 || targetPage >= totalPages) return;
    soundEngine.playPageFlip();
    setPageDir(targetPage > cardIndex ? 1 : -1);
    setCardIndex(targetPage);
  };

  const handleNextLesson = () => {
    if (isStorySubMode && selectedModuleIdx >= activeModules.length - 1) {
      handleAttemptExit();
      return;
    }
    soundEngine.playPageFlip();
    if (selectedModuleIdx < activeModules.length - 1) {
      setPageDir(1);
      setSelectedModuleIdx((i) => i + 1);
      setCardIndex(0);
    } else {
      onStartPracticeForCompetency(mod.competencyId);
    }
  };

  const handleLoadNewSet = () => {
    const nextIdx = (currentSetIdx + 1) % mod.warmupSets.length;
    const nextItems = mod.warmupSets[nextIdx] ?? mod.warmupSets[0];
    soundEngine.playPageFlip();
    soundEngine.playSelect();
    onAdvanceModuleSet(
      mod.id,
      nextIdx,
      nextItems.map((q) => q.id)
    );
  };

  const cardTitles = isStorySubMode
    ? [
        'Core Concept & Notation',
        'Truth Table Reference',
        'Everyday Worked Example',
        ...extraPages.map((p) => p.pageTitle),
      ]
    : [
        'Core Concept & Notation',
        'Truth Table Reference',
        'Everyday Worked Example',
        ...extraPages.map((p) => p.pageTitle),
        'Warm-Up Check',
      ];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, textarea, select')) return;

      if (lockedWarningOpen) {
        if (e.key === 'Escape' || e.key === 'Enter') {
          e.preventDefault();
          soundEngine.playBack();
          setLockedWarningOpen(false);
        }
        return;
      }

      if (doneReviewModalOpen) {
        if (e.key === 'Escape') {
          e.preventDefault();
          soundEngine.playBack();
          setDoneReviewModalOpen(false);
        }
        return;
      }

      if (evaluatorOpen) {
        if (e.key === 'Escape') {
          e.preventDefault();
          soundEngine.playBack();
          setEvaluatorOpen(false);
        } else if (e.key.toLowerCase() === 'p') {
          e.preventDefault();
          soundEngine.playTick();
          setEvalP((v) => !v);
        } else if (e.key.toLowerCase() === 'q') {
          e.preventDefault();
          soundEngine.playTick();
          setEvalQ((v) => !v);
        }
        return;
      }

      if (externalModalOpen) {
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        if (isStorySubMode && onOpenStoryMenu) {
          soundEngine.playSelect();
          onOpenStoryMenu();
          return;
        }
        handleAttemptExit();
        return;
      }

      if (bookStage !== 'OPEN') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openNotebookImmediately();
        }
        return;
      }

      if (e.key === 'ArrowLeft') {
        if (cardIndex > 0) {
          e.preventDefault();
          goToPage(cardIndex - 1);
        }
      } else if (e.key === 'ArrowRight') {
        if (cardIndex < totalPages - 1) {
          e.preventDefault();
          goToPage(cardIndex + 1);
        }
      } else if ((e.key === '[' || e.key === 'PageUp') && activeModules.length > 1) {
        e.preventDefault();
        const prevIdx =
          (selectedModuleIdx - 1 + activeModules.length) % activeModules.length;
        selectModule(prevIdx);
      } else if ((e.key === ']' || e.key === 'PageDown') && activeModules.length > 1) {
        e.preventDefault();
        const nextIdx = (selectedModuleIdx + 1) % activeModules.length;
        selectModule(nextIdx);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-hidden">
      <StageBackdrop stage="archive" />
      <div className="thh-grid-overlay pointer-events-none absolute inset-0 z-[1]" />

      <UnifiedHeader
        title={
          storyReviewPromptOnExit
            ? 'Trial Preparation Review'
            : restrictedModuleId
              ? 'Lesson 1 Required'
              : isStorySubMode
                ? 'Story Notebook Review'
                : 'Review Lessons'
        }
        backIcon={isStorySubMode && onOpenStoryMenu ? 'menu' : 'arrow'}
        backLabel={
          isStorySubMode && onOpenStoryMenu
            ? 'Menu'
            : storyReviewPromptOnExit
              ? allStoryModulesRead
                ? 'Proceed to Trial'
                : 'Continue Story (Locked)'
              : isStorySubMode
                ? allStoryModulesRead
                  ? 'Continue Story'
                  : 'Continue Story (Locked)'
                : 'Main Menu'
        }
        onBack={() => {
          if (isStorySubMode && onOpenStoryMenu) {
            soundEngine.playSelect();
            onOpenStoryMenu();
            return;
          }
          handleAttemptExit();
        }}
        completedModulesCount={completedModules.length}
        bestPercent={bestPercent}
      />

      {/* Chapter Completed Celebration Banner */}
      <AnimatePresence>
        {completedToastModule && (
          <motion.div
            initial={{ y: -70, scale: 0.9, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: -60, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 280, damping: 22 }}
            className="pointer-events-none fixed inset-x-0 top-16 z-50 flex justify-center px-4"
          >
            <div className="aa-notched-plate flex items-center gap-3 border-2 border-yellow-200 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 px-6 py-3 text-slate-950 shadow-[0_14px_40px_rgba(245,158,11,0.55)]">
              <Award className="h-6 w-6 shrink-0" />
              <div>
                <div className="font-display text-sm font-black tracking-wider uppercase">
                  {isStorySubMode ? 'Review Completed!' : 'Chapter Completed!'}
                </div>
                <div className="font-mono text-xs font-bold">
                  {completedToastModule.number} · {completedToastModule.title}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="relative z-10 mx-auto w-full max-w-5xl flex-1 px-4 py-5 sm:px-6">
        {/* Compact Action Strip above Notebook */}
        <div className="mb-4 flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => {
              soundEngine.playSelect();
              setEvaluatorOpen(true);
            }}
            className="aa-notched-sm group inline-flex items-center gap-1.5 border border-slate-300 bg-white/95 px-3.5 py-2 font-display text-xs font-bold text-slate-900 uppercase backdrop-blur transition-colors hover:border-amber-500 dark:border-slate-500/80 dark:bg-slate-950/90 dark:text-slate-100 dark:hover:border-amber-300 whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-orange-600 dark:text-amber-300 icon-outline-fill" />
            Evaluator
          </button>
          {!isStorySubMode && (
            <button
              type="button"
              onClick={() => {
                onStartPracticeForCompetency(mod.competencyId);
              }}
              className="aa-notched-sm group inline-flex items-center gap-1.5 border border-yellow-200 bg-gradient-to-r from-yellow-400 via-amber-500 to-orange-500 px-3.5 py-2 font-display text-xs font-extrabold text-slate-950 uppercase shadow-md transition-all hover:brightness-110 whitespace-nowrap shrink-0"
            >
              <BookOpen className="h-3.5 w-3.5 icon-outline-fill" />
              Practice Topic
            </button>
          )}
          {isStorySubMode && (
            <button
              type="button"
              disabled={!allStoryModulesRead}
              onClick={handleAttemptExit}
              title={
                allStoryModulesRead
                  ? 'Continue Story'
                  : `Read all ${totalReadingPages} pages first to unlock`
              }
              className={`aa-notched-sm group inline-flex items-center gap-1.5 border px-4 py-2 font-display text-xs font-extrabold uppercase whitespace-nowrap shrink-0 transition-all ${
                allStoryModulesRead
                  ? 'border-yellow-200 bg-gradient-to-r from-yellow-400 via-amber-500 to-orange-500 text-slate-950 shadow-md hover:brightness-110'
                  : 'cursor-not-allowed border-slate-400/60 bg-slate-200/80 text-slate-500 opacity-75 dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-400'
              }`}
            >
              {!allStoryModulesRead && <Lock className="h-3.5 w-3.5 shrink-0" />}
              {storyReviewPromptOnExit ? 'Proceed to Trial' : 'Continue Story'}
              {allStoryModulesRead && <ChevronRight className="h-3.5 w-3.5" />}
            </button>
          )}
        </div>

        {/* Physical Logic Notebook Sliding Onto Screen (COVER FIRST -> 3D OPEN) */}
        <motion.div
          initial={{ x: 140, y: 80, opacity: 0, rotate: 2.2, scale: 0.96 }}
          animate={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 175, damping: 21 }}
          className="notebook-perspective relative"
        >
          {/* Protruding Sticky-Note Module Tabs (Visible Once Cover Opens) */}
          <motion.nav
            aria-label="Lesson Module Sticky Note Tabs"
            animate={
              bookStage === 'COVER'
                ? { opacity: 0, y: 12 }
                : { opacity: 1, y: 0 }
            }
            transition={{ duration: 0.28 }}
            className="relative z-20 flex flex-wrap items-end gap-1.5 px-3 sm:px-8"
          >
            {activeModules.map((m, idx) => {
              const active = idx === selectedModuleIdx;
              const done = isStorySubMode
                ? sessionCompletedModules.includes(m.id)
                : completedModules.includes(m.id);
              const flashing = flashingModuleId === m.id;
              const palette = STICKY_TAB_STYLES[idx % STICKY_TAB_STYLES.length];
              return (
                <motion.button
                  key={m.id}
                  type="button"
                  onClick={() => selectModule(idx)}
                  whileHover={{ y: -3 }}
                  whileTap={{ scale: 0.97 }}
                  className={`relative inline-flex items-center gap-1.5 rounded-t-md border-x border-t px-3.5 py-2 font-display text-xs font-bold tracking-wide transition-all whitespace-nowrap shrink-0 ${
                    active
                      ? `-translate-y-1 pb-2.5 ${palette.active}`
                      : `translate-y-0.5 ${palette.tilt} ${palette.idle}`
                  } ${flashing ? 'animate-tab-complete-flash ring-2 ring-yellow-300' : ''}`}
                >
                  <span className="font-mono text-[11px] opacity-80">0{idx + 1}</span>
                  <span>{m.shortTab}</span>
                  {done && (
                    <CheckCircle2
                      className={`h-3.5 w-3.5 shrink-0 ${
                        active ? 'text-slate-950' : 'text-emerald-700 dark:text-emerald-300'
                      }`}
                    />
                  )}
                </motion.button>
              );
            })}
          </motion.nav>

          {/* Notebook Wrapper with Front Cover Overlay for Cover -> Open Sequence */}
          <div className="notebook-perspective relative">
            {/* 3D Hinged Front Notebook Cover */}
            <AnimatePresence>
              {bookStage !== 'OPEN' && (
                <motion.div
                  key="notebook-front-cover"
                  onClick={openNotebookImmediately}
                  initial={{ rotateY: 0 }}
                  animate={
                    bookStage === 'OPENING'
                      ? { rotateY: -108, opacity: 0.1 }
                      : { rotateY: 0, opacity: 1 }
                  }
                  exit={{ rotateY: -115, opacity: 0 }}
                  transition={{ duration: 0.56, ease: [0.22, 1, 0.36, 1] }}
                  style={{ transformOrigin: 'left center' }}
                  className="notebook-backface-hidden notebook-brown-cover aa-notched-plate absolute inset-0 z-30 flex cursor-pointer flex-col items-center justify-center overflow-hidden border-4 border-amber-500/80 p-8 text-center text-white shadow-[0_30px_70px_rgba(0,0,0,0.75)]"
                >
                  {/* Spiral Spine Rings on Cover */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 flex w-10 flex-col items-center justify-around border-r border-amber-400/35 bg-black/30 py-6"
                  >
                    {Array.from({ length: 8 }).map((_, i) => (
                      <div
                        key={i}
                        className="h-3.5 w-6 rounded-full border-2 border-amber-300/70 bg-gradient-to-b from-slate-200 to-slate-500"
                      />
                    ))}
                  </div>

                  <div className="aa-notched-sm border-2 border-amber-400/70 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 px-6 py-2 font-mono text-xs font-black tracking-[0.26em] text-slate-950 uppercase shadow-lg">
                    GENERAL MATHEMATICS
                  </div>
                  <h2 className="mt-5 font-display text-3xl font-extrabold tracking-tight uppercase sm:text-5xl">
                    Logic Study Notebook
                  </h2>
                  <p className="mt-2 font-mono text-xs tracking-widest text-amber-200/85 uppercase">
                    Propositional Logic · Truth Tables · Practice Checks
                  </p>
                  <button
                    type="button"
                    onClick={openNotebookImmediately}
                    className="aa-notched-sm mt-8 border border-yellow-200 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 px-6 py-2.5 font-display text-xs font-extrabold tracking-widest text-slate-950 uppercase shadow-lg"
                  >
                    Open Notebook
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Notebook Spine + Ruled Interior Pages */}
            <section className="aa-notched-plate relative z-10 overflow-hidden border-2 border-amber-800/45 bg-[#FCF8EE] text-slate-900 shadow-[0_24px_55px_rgba(0,0,0,0.65)] dark:border-amber-400/40 dark:bg-[#0D1425] dark:text-slate-100">
              {/* Subtle Ruled Paper Lines */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-45 dark:opacity-20"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(to bottom, transparent, transparent 31px, rgba(148, 163, 184, 0.28) 31px, rgba(148, 163, 184, 0.28) 32px)',
                }}
              />

              {/* Left Notebook Spiral Binding */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 hidden w-12 flex-col items-center justify-around border-r border-orange-400/40 bg-amber-950/5 py-6 sm:flex dark:border-orange-500/25 dark:bg-slate-950/35"
              >
                {Array.from({ length: 9 }).map((_, i) => (
                  <div key={i} className="flex items-center">
                    <div className="h-3.5 w-6 rounded-full border-2 border-slate-400 bg-gradient-to-b from-slate-200 to-slate-500 shadow-sm dark:border-slate-500 dark:from-slate-600 dark:to-slate-800" />
                  </div>
                ))}
              </div>

              <div className="relative z-10 p-6 sm:p-8 sm:pl-16">
                {/* Notebook Page Header + Dot Progress Indicator */}
                <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-amber-700/30 pb-4 dark:border-amber-400/25">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 font-mono text-xs font-bold tracking-wider text-orange-700 dark:text-amber-300">
                      <span>{mod.number} · {mod.title}</span>
                      {isModuleCompleted && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700 dark:text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" />
                          COMPLETED
                        </span>
                      )}
                    </div>
                    <h1 className="mt-1 font-display text-2xl font-extrabold tracking-tight uppercase">
                      {cardTitles[cardIndex]}
                    </h1>
                  </div>

                  {/* Dot-only Page Progress Indicator (+ Pages Read badge in Story Mode) */}
                  <div className="flex flex-wrap items-center gap-2.5">
                    {isStorySubMode && (
                      <span
                        className={`rounded-full px-3 py-1 font-mono text-[11px] font-extrabold tabular-nums ${
                          allReadingPagesVisited
                            ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                            : 'bg-amber-500/20 text-orange-800 dark:text-amber-300'
                        }`}
                      >
                        Pages Read: {Math.min(visitedForMod.length, totalReadingPages)}/{totalReadingPages}
                      </span>
                    )}
                    <div
                      role="tablist"
                      aria-label="Lesson Page Progress"
                      className="flex items-center gap-2.5 rounded-full border border-slate-300/80 bg-white/85 px-3.5 py-2 dark:border-slate-700 dark:bg-slate-950/85"
                    >
                      {Array.from({ length: totalPages }).map((_, step) => {
                        const active = cardIndex === step;
                        const wasRead = isStorySubMode && visitedForMod.includes(step);
                        return (
                          <button
                            key={step}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            aria-label={`Page ${step + 1}: ${cardTitles[step]}`}
                            onClick={() => goToPage(step)}
                            className={`rounded-full transition-all duration-200 ${
                              active
                                ? 'h-3 w-7 bg-gradient-to-r from-yellow-400 via-amber-500 to-orange-500 shadow-sm'
                                : wasRead
                                  ? 'h-3 w-3 bg-emerald-500/80 hover:bg-emerald-400'
                                  : 'h-3 w-3 bg-slate-300 hover:bg-amber-400 dark:bg-slate-700 dark:hover:bg-amber-400'
                            }`}
                          />
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Animated 3D Page Flip Container */}
                <div className="notebook-perspective min-h-[340px]">
                  <AnimatePresence mode="wait" custom={pageDir}>
                    <motion.div
                      key={`${mod.id}-${cardIndex}`}
                      custom={pageDir}
                      variants={pageFlipVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                      style={{ transformOrigin: 'left center' }}
                    >
                      {/* Card 1: Core Concept */}
                      {cardIndex === 0 && (
                        <div className="space-y-6">
                          <div>
                            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                              {mod.card1Concept.heading}
                            </h2>
                            <p className="mt-2 text-base leading-relaxed text-slate-700 dark:text-slate-300">
                              <FormattedText text={mod.card1Concept.definition} />
                            </p>
                          </div>

                          <ul className="space-y-2.5 border-t border-slate-300/70 pt-5 text-sm leading-relaxed text-slate-700 dark:border-slate-700/70 dark:text-slate-300">
                            {mod.card1Concept.keyPoints.map((pt, i) => (
                              <li key={i} className="flex gap-3">
                                <span className="font-mono font-bold text-orange-700 dark:text-amber-400">
                                  0{i + 1}.
                                </span>
                                <span>
                                  <FormattedText text={pt} />
                                </span>
                              </li>
                            ))}
                          </ul>

                          <div className="grid grid-cols-1 gap-3 border-t border-slate-300/70 pt-5 sm:grid-cols-2 dark:border-slate-700/70">
                            {mod.card1Concept.notationCallouts.map((c) => (
                              <div
                                key={c.symbol}
                                className="rounded-xl border border-slate-300/80 bg-white/80 p-4 dark:border-slate-700 dark:bg-slate-950/65"
                              >
                                <div className="font-mono text-lg font-bold text-orange-700 dark:text-amber-300">
                                  {c.symbol}
                                </div>
                                <div className="mt-1 text-sm text-slate-700 dark:text-slate-300">
                                  <FormattedText text={c.meaning} />
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Card 2: Truth Table */}
                      {cardIndex === 1 && (
                        <div className="space-y-6">
                          <div>
                            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                              {mod.card2TruthTable.heading}
                            </h2>
                            <p className="mt-1.5 text-sm font-medium text-emerald-700 dark:text-emerald-400">
                              <FormattedText text={mod.card2TruthTable.takeaway} />
                            </p>
                          </div>

                          <div className="overflow-x-auto rounded-xl border border-slate-300 dark:border-slate-700">
                            <table className="w-full text-left text-sm">
                              <thead className="bg-slate-100/95 font-mono text-xs text-slate-700 dark:bg-slate-800/90 dark:text-slate-200">
                                <tr>
                                  {mod.card2TruthTable.headers.map((h) => (
                                    <th key={h} className="px-4 py-3 font-semibold">
                                      {h}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                                {mod.card2TruthTable.rows.map((row, rIdx) => (
                                  <tr key={rIdx} className="bg-white/90 dark:bg-slate-900/65">
                                    {row.map((cell, cIdx) => (
                                      <td
                                        key={cIdx}
                                        className={`px-4 py-3 ${
                                          cell === 'T' || cell === 'True (T)'
                                            ? 'font-mono font-bold text-emerald-600 dark:text-emerald-400'
                                            : cell === 'F' || cell === 'False (F)'
                                              ? 'font-mono font-bold text-rose-600 dark:text-rose-400'
                                              : 'text-slate-700 dark:text-slate-300'
                                        }`}
                                      >
                                        <FormattedText text={cell} />
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>

                          <div className="rounded-xl border border-amber-500/45 bg-amber-50/90 p-4 text-sm leading-relaxed text-amber-950 dark:border-amber-500/30 dark:bg-amber-950/35 dark:text-amber-200">
                            <FormattedText text={mod.card2TruthTable.commonTrap} />
                          </div>
                        </div>
                      )}

                      {/* Card 3: Everyday Worked Example */}
                      {cardIndex === 2 && (
                        <div className="space-y-6">
                          <div>
                            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                              {mod.card3WorkedExample.heading}
                            </h2>
                            <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                              <FormattedText text={mod.card3WorkedExample.scenario} />
                            </p>
                          </div>

                          <div className="space-y-2.5">
                            {mod.card3WorkedExample.statements.map((st, idx) => (
                              <div
                                key={idx}
                                className="flex flex-col justify-between gap-2 rounded-xl border border-slate-300/80 bg-white/85 p-3.5 sm:flex-row sm:items-center dark:border-slate-700 dark:bg-slate-950/65"
                              >
                                <div className="text-sm text-slate-800 dark:text-slate-200">
                                  <span className="mr-2 font-mono font-bold text-orange-700 dark:text-amber-400">
                                    {st.label}:
                                  </span>
                                  {st.text}
                                </div>
                                <span
                                  className={`font-mono text-xs font-bold shrink-0 ${
                                    st.truth === 'T'
                                      ? 'text-emerald-600 dark:text-emerald-400'
                                      : st.truth === 'F'
                                        ? 'text-rose-600 dark:text-rose-400'
                                        : 'text-slate-500 dark:text-slate-400'
                                  }`}
                                >
                                  {st.truth === 'T'
                                    ? 'TRUE (T)'
                                    : st.truth === 'F'
                                      ? 'FALSE (F)'
                                      : 'NO TRUTH VALUE'}
                                </span>
                              </div>
                            ))}
                          </div>

                          <ol className="space-y-2 border-t border-slate-300/70 pt-4 text-sm leading-relaxed text-slate-700 dark:border-slate-700/70 dark:text-slate-300">
                            {mod.card3WorkedExample.steps.map((s, i) => (
                              <li key={i} className="flex gap-3">
                                <span className="font-mono font-bold text-orange-700 dark:text-amber-400">
                                  {i + 1}.
                                </span>
                                <span>
                                  <FormattedText text={s} />
                                </span>
                              </li>
                            ))}
                          </ol>
                          <p className="text-sm font-medium text-slate-900 dark:text-white">
                            <strong>Conclusion:</strong>{' '}
                            <FormattedText text={mod.card3WorkedExample.conclusion} />
                          </p>
                        </div>
                      )}

                      {/* Extra Concept / Strategy Pages */}
                      {cardIndex >= 3 && cardIndex < totalReadingPages && (() => {
                        const pageData = extraPages[cardIndex - 3];
                        if (!pageData) return null;
                        return (
                          <div className="space-y-6">
                            <div>
                              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                                {pageData.heading}
                              </h2>
                              <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                                <FormattedText text={pageData.intro} />
                              </p>
                            </div>

                            <div className="space-y-3">
                              {pageData.cards.map((card, cIdx) => (
                                <div
                                  key={cIdx}
                                  className="rounded-xl border border-slate-300/80 bg-white/85 p-4 dark:border-slate-700 dark:bg-slate-950/65"
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                                      {card.title}
                                    </h3>
                                    {card.badge && (
                                      <span className="font-mono text-xs font-extrabold text-orange-700 dark:text-amber-300">
                                        {card.badge}
                                      </span>
                                    )}
                                  </div>
                                  <p className="mt-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                                    <FormattedText text={card.detail} />
                                  </p>
                                </div>
                              ))}
                            </div>

                            <div className="rounded-xl border border-amber-500/45 bg-amber-50/90 p-4 text-sm leading-relaxed text-amber-950 dark:border-amber-500/30 dark:bg-amber-950/35 dark:text-amber-200">
                              <FormattedText text={pageData.tip} />
                            </div>
                          </div>
                        );
                      })()}

                      {/* Final Card (OUTSIDE STORY MODE ONLY): Locked-In Warm-Up Check */}
                      {!isStorySubMode && cardIndex === warmupPageIdx && (
                        <div className="space-y-5">
                          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-300/60 pb-3 text-xs dark:border-slate-700/60">
                            <div className="font-mono text-slate-600 dark:text-slate-300">
                              Set {currentSetIdx + 1}/{mod.warmupSets.length} · Score{' '}
                              <span className="font-bold text-slate-900 dark:text-white">
                                {lockedCorrectCount}/{activeWarmups.length}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={handleLoadNewSet}
                              className="aa-notched-sm group inline-flex items-center gap-1.5 border border-yellow-200 bg-gradient-to-r from-yellow-400 via-amber-500 to-orange-500 px-3.5 py-1.5 font-display text-xs font-extrabold text-slate-950 uppercase shadow-sm transition-all hover:brightness-110 whitespace-nowrap shrink-0"
                            >
                              <RefreshCw className="h-3.5 w-3.5 icon-outline-fill" />
                              New Question Set
                            </button>
                          </div>

                          {activeWarmups.map((item, qIdx) => {
                            const picked = savedWarmupAnswers[item.id];
                            const hasPicked = picked !== undefined;
                            const isCorrect = picked === item.correctIndex;

                            return (
                              <div
                                key={item.id}
                                className="rounded-xl border border-slate-300/80 bg-white/80 p-4 dark:border-slate-700 dark:bg-slate-950/60"
                              >
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                    <span className="mr-2 font-mono text-orange-700 dark:text-amber-400">
                                      Q{qIdx + 1}.
                                    </span>
                                    <FormattedText text={item.prompt} />
                                  </div>
                                  {hasPicked && (
                                    <span
                                      className={`inline-flex items-center gap-1 font-mono text-[11px] font-bold shrink-0 ${
                                        isCorrect
                                          ? 'text-emerald-700 dark:text-emerald-400'
                                          : 'text-rose-700 dark:text-rose-400'
                                      }`}
                                    >
                                      <Lock className="h-3 w-3" />
                                      {isCorrect ? 'LOCKED · CORRECT' : 'LOCKED · INCORRECT'}
                                    </span>
                                  )}
                                </div>

                                <div className="mt-3 space-y-2">
                                  {item.options.map((opt, oIdx) => {
                                    const selected = picked === oIdx;
                                    const correctChoice = oIdx === item.correctIndex;
                                    let btnStyle =
                                      'border-slate-300 bg-white text-slate-800 hover:border-amber-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-amber-400';
                                    if (hasPicked && selected && isCorrect) {
                                      btnStyle =
                                        'border-emerald-500 bg-emerald-500/15 text-emerald-900 dark:text-emerald-200';
                                    } else if (hasPicked && selected && !isCorrect) {
                                      btnStyle =
                                        'border-rose-500 bg-rose-500/15 text-rose-900 dark:text-rose-200';
                                    } else if (hasPicked && correctChoice) {
                                      btnStyle =
                                        'border-emerald-500/60 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300';
                                    } else if (hasPicked) {
                                      btnStyle =
                                        'border-slate-200 bg-slate-100/70 text-slate-500 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-500';
                                    }

                                    return (
                                      <button
                                        key={oIdx}
                                        type="button"
                                        disabled={hasPicked}
                                        onClick={() => {
                                          if (hasPicked) return;
                                          if (oIdx === item.correctIndex) soundEngine.playCorrect();
                                          else soundEngine.playWrong();
                                          onRecordWarmup(item.id, oIdx);
                                        }}
                                        className={`flex w-full items-center justify-between gap-2 rounded-lg border px-4 py-2.5 text-left text-sm transition-colors ${btnStyle} ${
                                          hasPicked ? 'cursor-default' : 'cursor-pointer'
                                        }`}
                                      >
                                        <span>{opt}</span>
                                        {hasPicked && selected && (
                                          <span className="font-mono text-[10px] font-bold uppercase shrink-0">
                                            {isCorrect ? 'Your Answer' : 'Locked Choice'}
                                          </span>
                                        )}
                                        {hasPicked && !selected && correctChoice && (
                                          <span className="font-mono text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300 shrink-0">
                                            Correct Answer
                                          </span>
                                        )}
                                      </button>
                                    );
                                  })}
                                </div>

                                {hasPicked && (
                                  <div
                                    className={`mt-3 flex items-start gap-2 text-xs ${
                                      isCorrect
                                        ? 'text-emerald-700 dark:text-emerald-400'
                                        : 'text-rose-700 dark:text-rose-400'
                                    }`}
                                  >
                                    {isCorrect ? (
                                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                                    ) : (
                                      <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
                                    )}
                                    <span>
                                      <FormattedText
                                        text={isCorrect ? item.feedbackCorrect : item.feedbackWrong}
                                      />
                                    </span>
                                  </div>
                                )}
                              </div>
                            );
                          })}

                          <div className="rounded-xl border border-amber-500/35 bg-amber-50/80 px-4 py-3 text-xs text-slate-700 dark:border-amber-400/25 dark:bg-slate-950/60 dark:text-slate-300">
                            {isModuleCompleted
                              ? restrictedModuleId
                                ? 'Lesson 1 completed! Click "Continue Chapter 1" below or in the header to return to the story.'
                                : 'Chapter completed! A green checkmark is stamped on this tab. Load a new set anytime to keep practicing.'
                              : allWarmupsAttempted
                                ? `You scored ${lockedCorrectCount}/${activeWarmups.length}. Score 3/3 on a Warm-Up set to mark this chapter complete — click "New Question Set" above to try again!`
                                : 'Answer all questions correctly in this Warm-Up set to complete the chapter automatically.'}
                          </div>
                        </div>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* Chevron-only Navigation + Next Lesson / Continue Story on Warm-Up Page */}
                <div className="mt-8 flex items-center justify-between border-t border-amber-600/25 pt-4 dark:border-amber-400/20">
                  <button
                    type="button"
                    aria-label="Previous Page"
                    disabled={cardIndex === 0}
                    onClick={() => goToPage(cardIndex - 1)}
                    className="aa-notched-sm inline-flex h-10 w-11 items-center justify-center border border-slate-300 bg-white/80 text-slate-800 transition-colors hover:border-amber-500 hover:text-orange-700 disabled:opacity-35 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>

                  {cardIndex < totalPages - 1 ? (
                    <button
                      type="button"
                      aria-label="Next Page"
                      onClick={() => goToPage(cardIndex + 1)}
                      className="aa-notched-sm inline-flex h-10 w-11 items-center justify-center border border-yellow-200 bg-gradient-to-r from-yellow-400 via-amber-500 to-orange-500 text-slate-950 shadow-md transition-all hover:brightness-110"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isStorySubMode && selectedModuleIdx === activeModules.length - 1 && !allStoryModulesRead}
                      onClick={handleNextLesson}
                      className={`aa-notched-sm inline-flex items-center gap-1.5 border px-5 py-2.5 font-display text-xs font-extrabold uppercase whitespace-nowrap shrink-0 transition-all ${
                        isStorySubMode && selectedModuleIdx === activeModules.length - 1 && !allStoryModulesRead
                          ? 'cursor-not-allowed border-slate-400/60 bg-slate-200/80 text-slate-500 opacity-75 dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-400'
                          : 'border-yellow-200 bg-gradient-to-r from-yellow-400 via-amber-500 to-orange-500 text-slate-950 shadow-md hover:brightness-110'
                      }`}
                    >
                      {isStorySubMode && selectedModuleIdx === activeModules.length - 1 && !allStoryModulesRead && (
                        <Lock className="h-3.5 w-3.5 shrink-0" />
                      )}
                      {storyReviewPromptOnExit && selectedModuleIdx === activeModules.length - 1
                        ? allStoryModulesRead
                          ? 'Proceed to Trial'
                          : `Proceed to Trial (${Math.min(visitedForMod.length, totalReadingPages)}/${totalReadingPages})`
                        : isStorySubMode && selectedModuleIdx === activeModules.length - 1
                          ? allStoryModulesRead
                            ? 'Continue Story'
                            : `Continue Story (${Math.min(visitedForMod.length, totalReadingPages)}/${totalReadingPages})`
                          : selectedModuleIdx < activeModules.length - 1
                            ? 'Next Lesson'
                            : 'Practice Trials'}
                      {(!isStorySubMode || selectedModuleIdx < activeModules.length - 1 || allStoryModulesRead) && (
                        <ChevronRight className="h-4 w-4" />
                      )}
                    </button>
                  )}
                </div>
              </div>
            </section>
          </div>
        </motion.div>
      </div>

      {/* Warning Modal if attempting to leave Story Mode Notebook before reading all pages */}
      {lockedWarningOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/82 p-4 backdrop-blur-sm">
          <motion.div
            initial={{ scale: 0.94, y: 16 }}
            animate={{ scale: 1, y: 0 }}
            className="aa-notched-plate w-full max-w-md border-2 border-amber-400/75 bg-[#FAF6ED] p-6 text-slate-900 shadow-2xl dark:bg-[#140C08] dark:text-slate-100"
          >
            <div className="flex items-center gap-2 font-display text-lg font-extrabold uppercase text-orange-700 dark:text-amber-300">
              <Lock className="h-5 w-5" />
              Finish Reading All Pages
            </div>
            <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              Please read every page of {mod.number} ({mod.title}) before continuing ({Math.min(visitedForMod.length, totalReadingPages)}/{totalReadingPages} pages read).
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playSelect();
                  setLockedWarningOpen(false);
                  const firstUnread =
                    Array.from({ length: totalReadingPages }, (_, idx) => idx).find(
                      (idx) => !visitedForMod.includes(idx)
                    ) ?? 0;
                  goToPage(firstUnread);
                }}
                className="aa-notched-sm border border-yellow-200 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 px-5 py-2 font-display text-xs font-extrabold uppercase text-slate-950"
              >
                Go to Unread Page
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Confirm "Done reviewing?" Modal for Pre-Trial Story Review */}
      {doneReviewModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/82 p-4 backdrop-blur-sm">
          <motion.div
            initial={{ scale: 0.94, y: 16 }}
            animate={{ scale: 1, y: 0 }}
            className="aa-notched-plate w-full max-w-md border-2 border-amber-400/75 bg-[#FAF6ED] p-6 text-slate-900 shadow-2xl dark:bg-[#140C08] dark:text-slate-100"
          >
            <h3 className="font-display text-lg font-extrabold uppercase text-orange-700 dark:text-amber-300">
              Done Reviewing?
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              Are you ready to leave the Logic Notebook and proceed toward the Logic Tribunal?
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playBack();
                  setDoneReviewModalOpen(false);
                }}
                className="aa-notched-sm border border-slate-300 px-4 py-2 font-display text-xs font-bold uppercase dark:border-slate-700"
              >
                No, Keep Reviewing
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playSelect();
                  setDoneReviewModalOpen(false);
                  onStoryReturn?.();
                }}
                className="aa-notched-sm border border-yellow-200 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 px-5 py-2 font-display text-xs font-extrabold uppercase text-slate-950"
              >
                Yes, Proceed
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Focused Truth Evaluator Modal */}
      {evaluatorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
          <motion.div
            initial={{ scale: 0.95, y: 22 }}
            animate={{ scale: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 24 }}
            className="aa-notched-plate w-full max-w-md border-2 border-amber-400/50 bg-[#FAF6ED] p-6 text-slate-900 shadow-2xl dark:bg-[#0D1322] dark:text-slate-100"
          >
            <div className="flex items-center justify-between border-b border-amber-600/30 pb-3 dark:border-amber-400/25">
              <h3 className="font-display text-lg font-extrabold uppercase">
                Quick Truth Evaluator
              </h3>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playBack();
                  setEvaluatorOpen(false);
                }}
                className="p-1 text-slate-500 hover:text-orange-600 dark:text-slate-400 dark:hover:text-amber-300"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              Toggle p and q to inspect how every logical connective behaves.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playTick();
                  setEvalP((v) => !v);
                }}
                className={`rounded-lg border px-3 py-2 font-mono text-sm font-bold ${
                  evalP
                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'border-rose-500 bg-rose-500/15 text-rose-700 dark:text-rose-300'
                }`}
              >
                p = {evalP ? 'True (T)' : 'False (F)'}
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playTick();
                  setEvalQ((v) => !v);
                }}
                className={`rounded-lg border px-3 py-2 font-mono text-sm font-bold ${
                  evalQ
                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'border-rose-500 bg-rose-500/15 text-rose-700 dark:text-rose-300'
                }`}
              >
                q = {evalQ ? 'True (T)' : 'False (F)'}
              </button>
            </div>

            <div className="mt-4 divide-y divide-slate-200 font-mono text-sm dark:divide-slate-800">
              {[
                { label: '¬p (Negation)', val: !evalP },
                { label: 'p ∧ q (Conjunction)', val: evalP && evalQ },
                { label: 'p ∨ q (Disjunction)', val: evalP || evalQ },
                { label: 'p → q (Conditional)', val: !evalP || evalQ },
                { label: 'p ↔ q (Biconditional)', val: evalP === evalQ },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between py-2.5">
                  <span className="text-slate-700 dark:text-slate-200">{row.label}</span>
                  <span
                    className={`font-bold ${
                      row.val
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {row.val ? 'T · True' : 'F · False'}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      )}

      <BottomControlBar
        leftCaption={
          isStorySubMode
            ? 'Read every page of the lesson notebook to mark reviewing complete.'
            : 'Browse the 6 General Mathematics sticky-note modules and score 3/3 on Warm-Up checks to mark chapters complete.'
        }
        controls={[
          { keys: '←/→', action: 'Flip Page' },
          { keys: '[/]', action: 'Switch Module' },
          { keys: 'F1', action: 'Help' },
          { keys: 'Esc', action: isStorySubMode ? 'Story Menu' : 'Main Menu' },
        ]}
      />
    </div>
  );
}
