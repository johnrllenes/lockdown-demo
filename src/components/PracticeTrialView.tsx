import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  ChevronRight,
  FileText,
  Flame,
  Gavel,
  Scale,
  Search,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { CURATED_STARTER_QUESTIONS } from '../data/curatedQuestions';
import { soundEngine } from '../lib/audio';
import { fetchRandomTrialQuestions } from '../lib/firebase';
import { generateProceduralQuestion } from '../lib/logicEngine';
import type {
  CharacterEmotion,
  CharacterId,
  CompetencyId,
  TextSpeed,
  TrialQuestion,
} from '../types/app';
import { BottomControlBar } from './BottomControlBar';
import { CharacterSprite } from './CharacterSprite';
import { GlassShatterOverlay } from './GlassShatterOverlay';
import {
  HeartBreakOverlay,
  type HeartAnchorRect,
  type HeartBreakStage,
} from './HeartBreakOverlay';
import { PixelHeart } from './PixelHeart';
import { StageBackdrop } from './StageBackdrop';
import { UnifiedHeader } from './UnifiedHeader';

type TrialMode = 'classic' | 'endless';
type TrialDifficulty = 'easy' | 'normal' | 'difficult';
type TrialPhase = 'SETUP' | 'LOADING' | 'ACTIVE' | 'SUMMARY';
type LossStage = null | 'WITNESS_REVEAL' | 'ALEX_REACT';

const MAX_CLASSIC_HEARTS = 3;

interface AnsweredRecord {
  question: TrialQuestion;
  selectedIndex: number;
  correct: boolean;
  points: number;
}

interface PracticeTrialViewProps {
  user: User | null;
  initialCompetency?: CompetencyId;
  completedModulesCount: number;
  classicBestPercent: number;
  endlessHighScore: number;
  topicBestPercents: Partial<Record<CompetencyId, number>>;
  topicEndlessHighScores: Partial<Record<CompetencyId, number>>;
  reducedMotion?: boolean;
  textSpeed?: TextSpeed;
  onRecordTrialResult: (
    mode: TrialMode,
    competency: CompetencyId,
    score: number,
    total: number
  ) => void;
  onRecordFailure: () => void;
  onReturnToTitle?: () => void;
  onBackToMenu: () => void;
}

const COMPETENCY_OPTIONS: { id: CompetencyId; label: string }[] = [
  { id: 'mixed', label: 'All Competencies (Mixed)' },
  { id: 'propositions', label: 'Propositions & Truth Values' },
  { id: 'connectives', label: 'Basic Connectives (¬, ∧, ∨)' },
  { id: 'conditionals', label: 'Conditionals & Biconditionals' },
  { id: 'tautologies', label: 'Tautologies & Contradictions' },
  { id: 'inference', label: 'Rules of Inference & Replacement' },
];

const DIFFICULTY_OPTIONS: {
  id: TrialDifficulty;
  label: string;
  baseSec: number;
  maxDiff: 1 | 2 | 3;
}[] = [
  { id: 'easy', label: 'Easy', baseSec: 55, maxDiff: 1 },
  { id: 'normal', label: 'Normal', baseSec: 40, maxDiff: 2 },
  { id: 'difficult', label: 'Difficult', baseSec: 25, maxDiff: 3 },
];

const STUDENT_TRIAL_CAST: Exclude<CharacterId, 'Alex' | 'AXIOM'>[] = [
  'Rose',
  'Marco',
  'Hana',
  'Dimitri',
  'Sora',
  'Myles',
  'Lukas',
];

const LEGACY_LORE_REGEX =
  /\b(Linkletter|NCPE|AXIOM|compliance bracelet|east wing|Logic FM|Central Audit Console|Archive Wing|Server Corridor|STEM Lab)\b/i;
const LEGACY_NARRATION_PREFIX_REGEX =
  /^(Rose|Dimitri|Marco|Sora|Myles|Hana|Lukas|AXIOM)\s+(shouts|asks|claims|argues|testifies|barks|pivots|reads|tries)\b/i;

function isCleanEverydayQuestion(q: TrialQuestion): boolean {
  return (
    q.speaker !== 'AXIOM' &&
    !LEGACY_LORE_REGEX.test(q.statement) &&
    !LEGACY_NARRATION_PREFIX_REGEX.test(q.statement)
  );
}

function sanitizeTrialSpeaker(q: TrialQuestion): TrialQuestion {
  if (q.speaker !== 'AXIOM' && q.speaker !== 'Alex') return q;
  const fallback =
    STUDENT_TRIAL_CAST[Math.floor(Math.random() * STUDENT_TRIAL_CAST.length)];
  return { ...q, speaker: fallback };
}

interface GradeStyle {
  letter: 'A' | 'B' | 'C' | 'D' | 'F';
  note: string;
  stampClass: string;
  badgeClass: string;
}

function computeLetterGrade(percent: number): GradeStyle {
  if (percent >= 90) {
    return {
      letter: 'A',
      note: 'Master Reasoner — Unshakeable Logic',
      stampClass: 'border-yellow-500 text-yellow-500 bg-yellow-300/20',
      badgeClass: 'border-yellow-400 bg-yellow-400 text-slate-950',
    };
  }
  if (percent >= 80) {
    return {
      letter: 'B',
      note: 'Sharp Analyst — Strong Deduction',
      stampClass: 'border-emerald-600 text-emerald-600 bg-emerald-400/15',
      badgeClass: 'border-emerald-500 bg-emerald-500 text-white',
    };
  }
  if (percent >= 70) {
    return {
      letter: 'C',
      note: 'Steady Thinker — Solid Understanding',
      stampClass: 'border-blue-600 text-blue-600 bg-blue-500/15',
      badgeClass: 'border-blue-500 bg-blue-600 text-white',
    };
  }
  if (percent >= 60) {
    return {
      letter: 'D',
      note: 'Passing Grade — Keep Practicing',
      stampClass:
        'border-slate-700 text-white bg-slate-800/80 [text-shadow:0_1px_4px_rgba(0,0,0,0.9)]',
      badgeClass: 'border-slate-400 bg-white text-slate-900',
    };
  }
  return {
    letter: 'F',
    note: 'Needs Review — Revisit Lessons',
    stampClass: 'border-rose-600 text-rose-600 bg-rose-500/15',
    badgeClass: 'border-rose-500 bg-rose-600 text-white',
  };
}

export function PracticeTrialView({
  user,
  initialCompetency = 'mixed',
  completedModulesCount,
  classicBestPercent,
  endlessHighScore,
  topicBestPercents,
  topicEndlessHighScores,
  reducedMotion = false,
  textSpeed = 'normal',
  onRecordTrialResult,
  onRecordFailure,
  onBackToMenu,
}: PracticeTrialViewProps) {
  const [phase, setPhase] = useState<TrialPhase>('SETUP');
  const [mode, setMode] = useState<TrialMode>('classic');
  const [difficulty, setDifficulty] = useState<TrialDifficulty>('normal');
  const [competency, setCompetency] = useState<CompetencyId>(initialCompetency);

  useEffect(() => {
    setCompetency(initialCompetency);
  }, [initialCompetency]);

  // Setup confirmation & results details modals
  const [startConfirmOpen, setStartConfirmOpen] = useState(false);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);

  // Active Trial state (3 hearts in Classic, 1 heart in Endless)
  const [questions, setQuestions] = useState<TrialQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [hp, setHp] = useState(MAX_CLASSIC_HEARTS);
  const [totalTimeMs, setTotalTimeMs] = useState(40000);
  const [remainingSec, setRemainingSec] = useState(40);
  const [streak, setStreak] = useState(0);
  const [bestRunStreak, setBestRunStreak] = useState(0);
  const [failCount, setFailCount] = useState(0);
  const [records, setRecords] = useState<AnsweredRecord[]>([]);
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [focusedChoiceIdx, setFocusedChoiceIdx] = useState(0);
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  // Cut-ins, shatter, & heart-break overlays
  const [trialIntroActive, setTrialIntroActive] = useState(false);
  const [trialEndedActive, setTrialEndedActive] = useState(false);
  const [endShatterActive, setEndShatterActive] = useState(false);
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);
  const [lossStage, setLossStage] = useState<LossStage>(null);
  const [heartBreakStage, setHeartBreakStage] = useState<HeartBreakStage | null>(null);
  const [heartAnchorRect, setHeartAnchorRect] = useState<HeartAnchorRect | null>(null);
  const [shakeTrigger, setShakeTrigger] = useState(0);
  const [damageFlash, setDamageFlash] = useState(false);
  const [lossGlassActive, setLossGlassActive] = useState(false);

  // Typewriter
  const [revealedChars, setRevealedChars] = useState(0);

  // Refs for lag-free 60fps RAF countdown bar & heart position anchor
  const timeLeftMsRef = useRef(40000);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const lastHeartRef = useRef<HTMLDivElement | null>(null);
  const lossTriggeredRef = useRef(false);
  const lastAlertSecRef = useRef<number | null>(null);
  const lossSequenceTimerRef = useRef<number | null>(null);
  const damageFlashTimerRef = useRef<number | null>(null);
  const lossGlassTimerRef = useRef<number | null>(null);
  const heartTimersRef = useRef<number[]>([]);
  const introTimerRef = useRef<number | null>(null);
  const endedTimerRef = useRef<number | null>(null);
  const endShatterTimerRef = useRef<number | null>(null);
  const pendingSummaryRef = useRef<{ score: number; total: number } | null>(null);

  const clearHeartTimers = useCallback(() => {
    heartTimersRef.current.forEach((id) => window.clearTimeout(id));
    heartTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      if (lossSequenceTimerRef.current) window.clearTimeout(lossSequenceTimerRef.current);
      if (damageFlashTimerRef.current) window.clearTimeout(damageFlashTimerRef.current);
      if (lossGlassTimerRef.current) window.clearTimeout(lossGlassTimerRef.current);
      if (introTimerRef.current) window.clearTimeout(introTimerRef.current);
      if (endedTimerRef.current) window.clearTimeout(endedTimerRef.current);
      if (endShatterTimerRef.current) window.clearTimeout(endShatterTimerRef.current);
      clearHeartTimers();
    };
  }, [clearHeartTimers]);

  const currentQuestion = questions[currentIdx] ?? null;
  const activeStatement = currentQuestion?.statement ?? '';

  const completeSummaryTransition = useCallback(() => {
    if (endedTimerRef.current) {
      window.clearTimeout(endedTimerRef.current);
      endedTimerRef.current = null;
    }
    if (endShatterTimerRef.current) {
      window.clearTimeout(endShatterTimerRef.current);
      endShatterTimerRef.current = null;
    }
    setTrialEndedActive(false);
    setEndShatterActive(false);

    const pending = pendingSummaryRef.current;
    pendingSummaryRef.current = null;
    if (!pending) return;

    const pct = pending.total > 0 ? Math.round((pending.score / pending.total) * 100) : 0;
    if ((mode === 'classic' && pct >= 60) || (mode === 'endless' && pending.score >= 5)) {
      soundEngine.playGlitterExplosion();
    } else {
      soundEngine.playSuspenseSting();
    }
    setPhase('SUMMARY');
    onRecordTrialResult(mode, competency, pending.score, pending.total);
  }, [competency, mode, onRecordTrialResult]);

  const finishTrial = useCallback(
    (finalScore: number, totalCount: number) => {
      if (endedTimerRef.current) window.clearTimeout(endedTimerRef.current);
      if (endShatterTimerRef.current) window.clearTimeout(endShatterTimerRef.current);
      pendingSummaryRef.current = { score: finalScore, total: totalCount };
      soundEngine.playTrialEndedFanfare();
      setTrialEndedActive(true);
      setEndShatterActive(false);

      endShatterTimerRef.current = window.setTimeout(() => {
        soundEngine.playGunshotShatter();
        setEndShatterActive(true);
      }, 1050);

      endedTimerRef.current = window.setTimeout(() => {
        completeSummaryTransition();
      }, 1800);
    },
    [completeSummaryTransition]
  );

  // Sync bar width visually whenever question resets
  const syncProgressBarVisual = useCallback((msLeft: number, budgetMs: number) => {
    const ratio = budgetMs > 0 ? Math.max(0, Math.min(1, msLeft / budgetMs)) : 0;
    if (progressBarRef.current) {
      progressBarRef.current.style.transform = `scaleX(${ratio})`;
    }
  }, []);

  // Typewriter text reveal driven by user Text Speed setting
  useEffect(() => {
    if (phase !== 'ACTIVE' || !currentQuestion || trialIntroActive) return;
    setFocusedChoiceIdx(0);
    const total = currentQuestion.statement.length;
    if (textSpeed === 'instant' || reducedMotion) {
      setRevealedChars(total);
      return;
    }
    setRevealedChars(0);
    const stepSize = textSpeed === 'fast' ? 5 : textSpeed === 'slow' ? 1 : 2;
    const intervalMs = textSpeed === 'fast' ? 14 : textSpeed === 'slow' ? 36 : 20;
    const interval = window.setInterval(() => {
      setRevealedChars((prev) => {
        if (prev >= total) {
          window.clearInterval(interval);
          return total;
        }
        return Math.min(total, prev + stepSize);
      });
    }, intervalMs);
    return () => window.clearInterval(interval);
  }, [phase, currentIdx, currentQuestion?.id, trialIntroActive, textSpeed, reducedMotion]);

  // Trigger procedural life-lost OR fatal last-heart-break black-screen sequence
  const triggerProceduralLoss = useCallback(
    (choiceIdx: number, question: TrialQuestion) => {
      if (lossTriggeredRef.current) return;
      lossTriggeredRef.current = true;

      if (lossSequenceTimerRef.current) window.clearTimeout(lossSequenceTimerRef.current);
      if (damageFlashTimerRef.current) window.clearTimeout(damageFlashTimerRef.current);
      if (lossGlassTimerRef.current) window.clearTimeout(lossGlassTimerRef.current);
      clearHeartTimers();

      const nextRecords: AnsweredRecord[] = [
        ...records,
        { question, selectedIndex: choiceIdx, correct: false, points: 0 },
      ];

      setSelectedChoice(choiceIdx);
      setStreak(0);
      setRevealedChars(question.statement.length);
      setRecords(nextRecords);

      const isFatal = mode === 'endless' || hp <= 1;

      if (isFatal) {
        // Snapshot the upper-right last heart position BEFORE switching to the black overlay
        const rect = lastHeartRef.current?.getBoundingClientRect();
        if (rect && rect.width > 0 && rect.height > 0) {
          setHeartAnchorRect({
            left: rect.left,
            top: rect.top,
            width: rect.width,
            height: rect.height,
          });
        } else {
          setHeartAnchorRect(null);
        }

        setHp(0);
        setLossStage(null);
        setDamageFlash(false);
        setLossGlassActive(false);

        soundEngine.playHeartFreeze();
        setHeartBreakStage('ISOLATE_BLACK');

        const isolateMs = reducedMotion ? 200 : 580;
        const shatterMs = reducedMotion ? 420 : 1150;
        const moveMs = reducedMotion ? 220 : 620;

        const t1 = window.setTimeout(() => {
          soundEngine.playHeartCrack();
          soundEngine.playGunshotShatter();
          setHeartBreakStage('SHATTERING');
        }, isolateMs);

        if (mode === 'endless') {
          // Endless stops right after the heart breaks and transitions straight to results
          const tEnd = window.setTimeout(() => {
            setHeartBreakStage(null);
            if (bestRunStreak >= 5) {
              soundEngine.playGlitterExplosion();
            } else {
              soundEngine.playSuspenseSting();
            }
            setPhase('SUMMARY');
            onRecordTrialResult('endless', competency, bestRunStreak, nextRecords.length);
          }, isolateMs + shatterMs);
          heartTimersRef.current = [t1, tEnd];
        } else {
          const t2 = window.setTimeout(() => {
            setHeartBreakStage('MOVING_CENTER');
          }, isolateMs + shatterMs);

          const t3 = window.setTimeout(() => {
            soundEngine.playDontLoseHope();
            setHeartBreakStage('PROMPT_RETRY');
          }, isolateMs + shatterMs + moveMs);

          heartTimersRef.current = [t1, t2, t3];
        }
        return;
      }

      // Non-fatal Classic mistake (3 -> 2 or 2 -> 1 hearts):
      // 1) Smiling witness reveals Real Answer first (no glass shatter yet)
      // 2) Glass shatters & hurt flash strikes when Alex's hurt sprite enters!
      soundEngine.playSuspenseSting();
      setHp((prev) => Math.max(1, prev - 1));
      setLossStage('WITNESS_REVEAL');

      lossSequenceTimerRef.current = window.setTimeout(() => {
        soundEngine.playGunshotShatter();
        soundEngine.playDamage();
        setShakeTrigger((n) => n + 1);
        setDamageFlash(true);
        setLossGlassActive(true);
        setLossStage('ALEX_REACT');

        damageFlashTimerRef.current = window.setTimeout(() => {
          setDamageFlash(false);
        }, 700);
        lossGlassTimerRef.current = window.setTimeout(() => {
          setLossGlassActive(false);
        }, 720);
      }, reducedMotion ? 900 : 1550);
    },
    [
      bestRunStreak,
      clearHeartTimers,
      competency,
      hp,
      mode,
      onRecordTrialResult,
      records,
      reducedMotion,
    ]
  );

  // Smooth 60fps RAF countdown timer (only updates React state once per second!)
  useEffect(() => {
    if (
      phase !== 'ACTIVE' ||
      trialIntroActive ||
      trialEndedActive ||
      exitConfirmOpen ||
      feedbackOpen ||
      lossStage !== null ||
      heartBreakStage !== null ||
      !currentQuestion
    ) {
      return;
    }

    let rafId = 0;
    let lastTick = performance.now();

    const tick = (now: number) => {
      const delta = now - lastTick;
      lastTick = now;

      const next = Math.max(0, timeLeftMsRef.current - delta);
      timeLeftMsRef.current = next;
      syncProgressBarVisual(next, totalTimeMs);

      const sec = Math.ceil(next / 1000);
      setRemainingSec((prevSec) => (prevSec !== sec ? sec : prevSec));

      if (sec > 0 && sec <= 10 && lastAlertSecRef.current !== sec) {
        lastAlertSecRef.current = sec;
        soundEngine.playTimerAlert();
      }

      if (next <= 0) {
        triggerProceduralLoss(-1, currentQuestion);
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [
    phase,
    trialIntroActive,
    trialEndedActive,
    exitConfirmOpen,
    feedbackOpen,
    lossStage,
    heartBreakStage,
    currentIdx,
    currentQuestion,
    totalTimeMs,
    syncProgressBarVisual,
    triggerProceduralLoss,
  ]);

  const getTimerBudgetMs = useCallback(
    (m: TrialMode, index: number, diffLevel: TrialDifficulty) => {
      const cfg =
        DIFFICULTY_OPTIONS.find((d) => d.id === diffLevel) ?? DIFFICULTY_OPTIONS[1];
      if (m === 'classic') return cfg.baseSec * 1000;
      const minSec = diffLevel === 'easy' ? 28 : diffLevel === 'difficult' ? 14 : 20;
      return Math.max(minSec, cfg.baseSec - index * 2) * 1000;
    },
    []
  );

  const pullQuestionsForTrial = async (
    targetCompetency: CompetencyId,
    targetCount: number,
    targetDiff: 1 | 2 | 3
  ): Promise<TrialQuestion[]> => {
    const pool: TrialQuestion[] = [];
    const seenIds = new Set<string>();
    const seenStatements = new Set<string>();

    const tryPush = (rawQ: TrialQuestion) => {
      const q = sanitizeTrialSpeaker(rawQ);
      const key = q.statement.trim().toLowerCase();
      if (seenIds.has(q.id) || seenStatements.has(key)) return false;
      seenIds.add(q.id);
      seenStatements.add(key);
      pool.push(q);
      return true;
    };

    try {
      const dbItems = await fetchRandomTrialQuestions(targetCompetency, targetCount, targetDiff);
      for (const item of dbItems) {
        if (pool.length >= targetCount) break;
        if (item.difficulty === targetDiff && isCleanEverydayQuestion(item)) {
          tryPush(item);
        }
      }
    } catch {
      // Fall back cleanly to curated + procedural pool when offline
    }

    if (pool.length < targetCount) {
      const exactCurated = CURATED_STARTER_QUESTIONS.filter(
        (q) =>
          (targetCompetency === 'mixed' || q.competency === targetCompetency) &&
          q.difficulty === targetDiff &&
          q.speaker !== 'AXIOM'
      ).sort(() => Math.random() - 0.5);

      for (const q of exactCurated) {
        if (pool.length >= targetCount) break;
        tryPush(q);
      }
    }

    let attempts = 0;
    while (pool.length < targetCount && attempts < 100) {
      attempts++;
      const proc = generateProceduralQuestion(targetCompetency, targetDiff);
      tryPush(proc);
    }

    // Final safety guarantee if pool somehow still short
    while (pool.length < targetCount) {
      pool.push(sanitizeTrialSpeaker(generateProceduralQuestion(targetCompetency, targetDiff)));
    }

    return pool.slice(0, targetCount);
  };

  const startTrial = async (chosenMode: TrialMode) => {
    setStartConfirmOpen(false);
    setDetailsModalOpen(false);
    soundEngine.playTrialStartImpact();
    setPhase('LOADING');
    setMode(chosenMode);

    if (lossSequenceTimerRef.current) window.clearTimeout(lossSequenceTimerRef.current);
    if (introTimerRef.current) window.clearTimeout(introTimerRef.current);
    if (endedTimerRef.current) window.clearTimeout(endedTimerRef.current);
    if (endShatterTimerRef.current) window.clearTimeout(endShatterTimerRef.current);
    clearHeartTimers();

    const diffCfg =
      DIFFICULTY_OPTIONS.find((d) => d.id === difficulty) ?? DIFFICULTY_OPTIONS[1];
    const initialCount = chosenMode === 'classic' ? 10 : 6;
    const minLoadingWait = new Promise((r) => window.setTimeout(r, 650));

    const [loaded] = await Promise.all([
      pullQuestionsForTrial(competency, initialCount, diffCfg.maxDiff),
      minLoadingWait,
    ]);

    const budgetMs = getTimerBudgetMs(chosenMode, 0, difficulty);
    timeLeftMsRef.current = budgetMs;
    lossTriggeredRef.current = false;
    lastAlertSecRef.current = null;

    setQuestions(loaded);
    setCurrentIdx(0);
    setHp(chosenMode === 'classic' ? MAX_CLASSIC_HEARTS : 1);
    setStreak(0);
    setBestRunStreak(0);
    setFailCount(0);
    setRecords([]);
    setSelectedChoice(null);
    setFocusedChoiceIdx(0);
    setFeedbackOpen(false);
    setExitConfirmOpen(false);
    setTrialEndedActive(false);
    setEndShatterActive(false);
    setLossStage(null);
    setHeartBreakStage(null);
    setHeartAnchorRect(null);
    setLossGlassActive(false);
    setTotalTimeMs(budgetMs);
    setRemainingSec(Math.ceil(budgetMs / 1000));
    setPhase('ACTIVE');

    // Show Danganronpa-style "CLASS TRIAL BEGIN!" cut-in before Question 1
    setTrialIntroActive(true);
    introTimerRef.current = window.setTimeout(() => {
      setTrialIntroActive(false);
    }, 1650);
  };

  const handleSelectChoice = useCallback(
    (choiceIdx: number) => {
      if (
        feedbackOpen ||
        lossStage !== null ||
        heartBreakStage !== null ||
        lossTriggeredRef.current ||
        trialIntroActive ||
        trialEndedActive ||
        exitConfirmOpen ||
        !currentQuestion
      ) {
        return;
      }
      if (revealedChars < currentQuestion.statement.length) {
        setRevealedChars(currentQuestion.statement.length);
      }

      const isCorrect = choiceIdx === currentQuestion.correctIndex;
      if (isCorrect) {
        setSelectedChoice(choiceIdx);
        soundEngine.playCorrect();
        if (currentIdx === questions.length - 1 && mode === 'classic') {
          soundEngine.playMuteMaskLock();
        }
        const ratio =
          totalTimeMs > 0 ? Math.max(0, Math.min(1, timeLeftMsRef.current / totalTimeMs)) : 0;
        const earned = Math.round(500 + ratio * 500);
        setStreak((prev) => {
          const next = prev + 1;
          setBestRunStreak((b) => Math.max(b, next));
          return next;
        });
        setRecords((prev) => [
          ...prev,
          { question: currentQuestion, selectedIndex: choiceIdx, correct: true, points: earned },
        ]);
        setFeedbackOpen(true);
      } else {
        triggerProceduralLoss(choiceIdx, currentQuestion);
      }
    },
    [
      currentIdx,
      currentQuestion,
      exitConfirmOpen,
      feedbackOpen,
      heartBreakStage,
      lossStage,
      mode,
      questions.length,
      revealedChars,
      totalTimeMs,
      trialEndedActive,
      trialIntroActive,
      triggerProceduralLoss,
    ]
  );

  const handleAdvanceNext = useCallback(async () => {
    if (!currentQuestion) return;

    soundEngine.playTick();

    const nextIdx = currentIdx + 1;
    if (mode === 'classic' && nextIdx >= questions.length) {
      const correctCount = records.filter((r) => r.correct).length;
      finishTrial(correctCount, questions.length);
      return;
    }

    let nextPool = questions;
    if (mode === 'endless' && nextIdx >= questions.length) {
      const diffCfg =
        DIFFICULTY_OPTIONS.find((d) => d.id === difficulty) ?? DIFFICULTY_OPTIONS[1];
      const escalatedDiff: 1 | 2 | 3 =
        diffCfg.maxDiff === 3 || nextIdx >= 10
          ? 3
          : diffCfg.maxDiff === 2 || nextIdx >= 4
            ? 2
            : 1;
      const more = await pullQuestionsForTrial(competency, 5, escalatedDiff);
      nextPool = [...questions, ...more];
      setQuestions(nextPool);
    }

    const nextBudgetMs = getTimerBudgetMs(mode, nextIdx, difficulty);
    timeLeftMsRef.current = nextBudgetMs;
    lossTriggeredRef.current = false;
    lastAlertSecRef.current = null;
    syncProgressBarVisual(nextBudgetMs, nextBudgetMs);

    setCurrentIdx(nextIdx);
    setSelectedChoice(null);
    setFocusedChoiceIdx(0);
    setFeedbackOpen(false);
    setLossStage(null);
    setTotalTimeMs(nextBudgetMs);
    setRemainingSec(Math.ceil(nextBudgetMs / 1000));
  }, [
    competency,
    currentIdx,
    currentQuestion,
    difficulty,
    finishTrial,
    getTimerBudgetMs,
    mode,
    questions,
    records,
    syncProgressBarVisual,
  ]);

  const handleHeartChoiceYes = useCallback(() => {
    if (heartBreakStage !== 'PROMPT_RETRY') return;
    clearHeartTimers();
    soundEngine.playHeartRepair();
    setFailCount((c) => c + 1);
    onRecordFailure();
    setHeartBreakStage('REPAIRING');

    const repairTravelMs = reducedMotion ? 380 : 1080;
    const tRefill = window.setTimeout(() => {
      setHeartBreakStage('REFILLING');
      setHp(1);
    }, repairTravelMs);

    const tHeart2 = window.setTimeout(() => {
      soundEngine.playTick();
      setHp(2);
    }, repairTravelMs + (reducedMotion ? 60 : 130));

    const tHeart3 = window.setTimeout(() => {
      soundEngine.playConfirm();
      setHp(MAX_CLASSIC_HEARTS);
    }, repairTravelMs + (reducedMotion ? 120 : 260));

    const tResume = window.setTimeout(() => {
      const retryBudgetMs = getTimerBudgetMs(mode, currentIdx, difficulty);
      timeLeftMsRef.current = retryBudgetMs;
      lossTriggeredRef.current = false;
      lastAlertSecRef.current = null;
      syncProgressBarVisual(retryBudgetMs, retryBudgetMs);

      setHeartBreakStage(null);
      setSelectedChoice(null);
      setFocusedChoiceIdx(0);
      setFeedbackOpen(false);
      setLossStage(null);
      setTotalTimeMs(retryBudgetMs);
      setRemainingSec(Math.ceil(retryBudgetMs / 1000));
    }, repairTravelMs + (reducedMotion ? 220 : 440));

    heartTimersRef.current = [tRefill, tHeart2, tHeart3, tResume];
  }, [
    clearHeartTimers,
    currentIdx,
    difficulty,
    getTimerBudgetMs,
    heartBreakStage,
    mode,
    onRecordFailure,
    reducedMotion,
    syncProgressBarVisual,
  ]);

  const handleHeartChoiceNo = useCallback(() => {
    if (heartBreakStage !== 'PROMPT_RETRY') return;
    clearHeartTimers();
    soundEngine.playBack();
    setHeartBreakStage('FADING_TO_TITLE');
    const tDone = window.setTimeout(() => {
      setHeartBreakStage(null);
      onBackToMenu();
    }, reducedMotion ? 320 : 1950);
    heartTimersRef.current = [tDone];
  }, [clearHeartTimers, heartBreakStage, onBackToMenu, reducedMotion]);

  // Comprehensive Keyboard Support
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || heartBreakStage !== null) return;
      const target = e.target as HTMLElement | null;
      const isFormEl =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT';
      if (isFormEl) return;

      if (trialIntroActive) {
        if (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') {
          e.preventDefault();
          if (introTimerRef.current) window.clearTimeout(introTimerRef.current);
          setTrialIntroActive(false);
        }
        return;
      }

      if (trialEndedActive) {
        if (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') {
          e.preventDefault();
          completeSummaryTransition();
        }
        return;
      }

      if (phase === 'SETUP') {
        if (e.key === 'Escape') {
          e.preventDefault();
          if (startConfirmOpen) {
            soundEngine.playBack();
            setStartConfirmOpen(false);
          } else {
            onBackToMenu();
          }
          return;
        }
        if (startConfirmOpen) {
          if (e.key === 'Enter') {
            e.preventDefault();
            startTrial(mode);
          }
          return;
        }

        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
          soundEngine.playMenuHover();
          setMode((m) => (m === 'classic' ? 'endless' : 'classic'));
          return;
        }
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
          e.preventDefault();
          soundEngine.playMenuHover();
          const idx = COMPETENCY_OPTIONS.findIndex((o) => o.id === competency);
          const next =
            e.key === 'ArrowDown'
              ? (idx + 1) % COMPETENCY_OPTIONS.length
              : (idx - 1 + COMPETENCY_OPTIONS.length) % COMPETENCY_OPTIONS.length;
          setCompetency(COMPETENCY_OPTIONS[next].id);
        }
        return;
      }

      if (phase === 'ACTIVE') {
        if (exitConfirmOpen) {
          if (e.key === 'Escape') {
            e.preventDefault();
            soundEngine.playBack();
            setExitConfirmOpen(false);
          } else if (e.key === 'Enter') {
            e.preventDefault();
            soundEngine.playBack();
            setExitConfirmOpen(false);
            setPhase('SETUP');
          }
          return;
        }

        if (e.key === 'Escape') {
          e.preventDefault();
          soundEngine.playSelect();
          setExitConfirmOpen(true);
          return;
        }

        if (feedbackOpen || lossStage === 'ALEX_REACT') {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleAdvanceNext();
          }
          return;
        }

        if (lossStage === null && currentQuestion) {
          const optLen = currentQuestion.options.length;
          if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
            e.preventDefault();
            soundEngine.playMenuHover();
            setFocusedChoiceIdx((i) => (i + 1) % optLen);
          } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
            e.preventDefault();
            soundEngine.playMenuHover();
            setFocusedChoiceIdx((i) => (i - 1 + optLen) % optLen);
          } else if (e.key === 'Enter') {
            e.preventDefault();
            handleSelectChoice(focusedChoiceIdx);
          } else if (/^[1-4]$/.test(e.key)) {
            const numIdx = Number(e.key) - 1;
            if (numIdx < optLen) {
              e.preventDefault();
              setFocusedChoiceIdx(numIdx);
              handleSelectChoice(numIdx);
            }
          }
        }
        return;
      }

      if (phase === 'SUMMARY' && e.key === 'Escape') {
        e.preventDefault();
        soundEngine.playBack();
        if (detailsModalOpen) {
          setDetailsModalOpen(false);
        } else {
          setPhase('SETUP');
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // Reactive sprite state
  const isLowTime =
    phase === 'ACTIVE' &&
    !trialIntroActive &&
    !trialEndedActive &&
    !exitConfirmOpen &&
    lossStage === null &&
    !feedbackOpen &&
    remainingSec > 0 &&
    remainingSec <= 10;

  const isWrongGlow =
    lossStage !== null && selectedChoice !== currentQuestion?.correctIndex;

  const stageCharacter: CharacterId =
    lossStage === 'ALEX_REACT' ? 'Alex' : currentQuestion?.speaker ?? 'Rose';

  const activeEmotion: CharacterEmotion = useMemo(() => {
    if (!currentQuestion) return 'normal';
    if (lossStage === 'WITNESS_REVEAL') return 'smiling';
    if (lossStage === 'ALEX_REACT') {
      if (selectedChoice === -1) return 'hurt_headache';
      if (hp <= 1) return 'hurt_collapse';
      return currentIdx % 2 === 0 ? 'hurt_chest' : 'hurt_staggered';
    }
    if (feedbackOpen) {
      const correct = selectedChoice === currentQuestion.correctIndex;
      if (correct) {
        if (currentIdx === questions.length - 1 && mode === 'classic') {
          return 'mute_masked';
        }
        return currentIdx % 2 === 0 ? 'scared' : 'angry';
      }
      return 'smiling';
    }
    // Smug smiling witness whenever countdown hits <= 10s
    if (isLowTime) return 'smiling';
    // Keep steady dialogue-appropriate mood (never snap to silent normal when text finishes)
    if (currentQuestion.speaker === 'Rose') {
      return currentQuestion.difficulty >= 2 ? 'angry' : 'talking';
    }
    if (currentQuestion.speaker === 'Myles') return 'angry';
    if (currentQuestion.speaker === 'Sora') return 'worried';
    if (currentQuestion.speaker === 'Dimitri') {
      return currentIdx % 2 === 0 ? 'thinking' : 'talking';
    }
    return 'talking';
  }, [
    currentQuestion,
    lossStage,
    selectedChoice,
    hp,
    feedbackOpen,
    currentIdx,
    questions.length,
    mode,
    isLowTime,
  ]);

  // ---------------- SETUP PHASE ----------------
  if (phase === 'SETUP') {
    const selectedTopicLabel =
      COMPETENCY_OPTIONS.find((opt) => opt.id === competency)?.label ??
      COMPETENCY_OPTIONS[0].label;
    const selectedTopicBestPercent = topicBestPercents[competency] ?? 0;
    const selectedTopicEndlessBest = topicEndlessHighScores[competency] ?? 0;

    return (
      <div className="relative flex min-h-screen w-full flex-col overflow-x-hidden">
        <StageBackdrop stage="tribunal" />
        <div className="thh-grid-overlay pointer-events-none absolute inset-0 z-[1]" />

        <UnifiedHeader
          title="Practice Trials"
          backLabel="Main Menu"
          onBack={onBackToMenu}
          completedModulesCount={completedModulesCount}
          bestPercent={classicBestPercent}
        />

        <div className="relative z-10 mx-auto w-full max-w-4xl flex-1 px-4 py-6 sm:px-6">
          <section className="aa-notched-plate border-2 border-amber-700/45 bg-[#FAF6ED]/95 p-6 text-slate-900 shadow-2xl backdrop-blur-md dark:border-amber-400/40 dark:bg-[#120C08]/95 dark:text-slate-100 sm:p-8">
            {/* 1. SELECT LOGIC TOPIC */}
            <div className="space-y-3 border-b border-amber-600/25 pb-6 dark:border-amber-400/20">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-display text-xs font-extrabold tracking-wider text-slate-700 uppercase dark:text-amber-200">
                  1. Select Logic Topic
                </span>
                <span className="font-mono text-xs font-bold text-orange-700 dark:text-amber-300">
                  {mode === 'classic'
                    ? `Topic Best: ${selectedTopicBestPercent}%`
                    : `Topic Streak Best: ${selectedTopicEndlessBest} (Overall: ${endlessHighScore})`}
                </span>
              </div>

              <div className="space-y-2">
                {COMPETENCY_OPTIONS.map((opt, idx) => {
                  const active = competency === opt.id;
                  const topicBest =
                    mode === 'classic'
                      ? `${topicBestPercents[opt.id] ?? 0}%`
                      : `${topicEndlessHighScores[opt.id] ?? 0}`;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playSelect();
                        setCompetency(opt.id);
                      }}
                      className={`aa-notched-sm group flex w-full items-center justify-between gap-4 border px-4 py-3 text-left transition-all duration-150 ${
                        active
                          ? 'border-yellow-200 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 text-slate-950 shadow-md'
                          : 'border-slate-300 bg-white/90 text-slate-900 hover:border-amber-500 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-100 dark:hover:border-amber-300/70'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`font-mono text-xs font-bold ${
                            active ? 'text-slate-950/75' : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          0{idx + 1}
                        </span>
                        <span className="font-display text-sm font-bold tracking-wide">
                          {opt.label}
                        </span>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span
                          className={`font-mono text-xs font-bold tabular-nums ${
                            active ? 'text-slate-950/85' : 'text-orange-700 dark:text-amber-300'
                          }`}
                        >
                          Best {topicBest}
                        </span>
                        {idx === 0 ? (
                          <Scale className="h-4 w-4 icon-outline-fill shrink-0 opacity-85" />
                        ) : idx <= 2 ? (
                          <Search className="h-4 w-4 icon-outline-fill shrink-0 opacity-85" />
                        ) : (
                          <Gavel className="h-4 w-4 icon-outline-fill shrink-0 opacity-85" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. TRIAL DIFFICULTY */}
            <div className="mt-5 border-b border-amber-600/25 pb-6 dark:border-amber-400/20">
              <div className="mb-2.5 font-display text-xs font-extrabold tracking-wider text-slate-700 uppercase dark:text-amber-200">
                2. Trial Difficulty
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {DIFFICULTY_OPTIONS.map((opt) => {
                  const active = difficulty === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playSelect();
                        setDifficulty(opt.id);
                      }}
                      className={`aa-notched-sm border px-3 py-3 text-center font-display text-xs font-extrabold uppercase transition-all sm:text-sm ${
                        active
                          ? 'border-yellow-200 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 text-slate-950 shadow-md'
                          : 'border-slate-300 bg-white/90 text-slate-800 hover:border-amber-500 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-200 dark:hover:border-amber-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. TRIAL MODE */}
            <div className="mt-5 border-b border-amber-600/25 pb-6 dark:border-amber-400/20">
              <div className="mb-2.5 font-display text-xs font-extrabold tracking-wider text-slate-700 uppercase dark:text-amber-200">
                3. Trial Mode
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playSelect();
                    setMode('classic');
                  }}
                  className={`aa-notched-sm inline-flex items-center justify-center gap-2 border px-4 py-3 font-display text-xs font-extrabold uppercase transition-all sm:text-sm ${
                    mode === 'classic'
                      ? 'border-yellow-200 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 text-slate-950 shadow-md'
                      : 'border-slate-300 bg-white/90 text-slate-800 hover:border-amber-500 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-200 dark:hover:border-amber-300'
                  }`}
                >
                  <Gavel className="h-4 w-4 icon-outline-fill" />
                  Classic
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playSelect();
                    setMode('endless');
                  }}
                  className={`aa-notched-sm inline-flex items-center justify-center gap-2 border px-4 py-3 font-display text-xs font-extrabold uppercase transition-all sm:text-sm ${
                    mode === 'endless'
                      ? 'border-yellow-200 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 text-slate-950 shadow-md'
                      : 'border-slate-300 bg-white/90 text-slate-800 hover:border-amber-500 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-200 dark:hover:border-amber-300'
                  }`}
                >
                  <Flame className="h-4 w-4 icon-outline-fill" />
                  Endless
                </button>
              </div>
            </div>

            {/* Primary START TRIAL CTA */}
            <div className="mt-6">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playSelect();
                  setStartConfirmOpen(true);
                }}
                className="aa-notched-sm w-full border-2 border-yellow-200 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 px-6 py-3.5 font-display text-sm font-black tracking-widest text-slate-950 uppercase shadow-lg transition-transform hover:scale-[1.01]"
              >
                Start Trial
              </button>
            </div>
          </section>
        </div>

        {/* Ready to Start Trial Confirmation Modal */}
        {startConfirmOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.94, y: 18 }}
              animate={{ scale: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 260, damping: 24 }}
              className="aa-notched-plate w-full max-w-md border-2 border-amber-400/70 bg-[#FAF6ED] p-6 text-slate-900 shadow-2xl dark:bg-[#140C08] dark:text-slate-100"
            >
              <h2 className="font-display text-xl font-extrabold uppercase text-orange-700 dark:text-amber-300">
                Ready to Start Trial?
              </h2>
              <div className="mt-4 space-y-2 rounded-xl border border-amber-500/30 bg-white/80 p-3.5 text-xs dark:border-amber-400/25 dark:bg-slate-950/70">
                <div className="flex justify-between gap-2">
                  <span className="font-mono text-slate-500 dark:text-slate-400">TOPIC</span>
                  <span className="font-bold text-right">{selectedTopicLabel}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="font-mono text-slate-500 dark:text-slate-400">DIFFICULTY</span>
                  <span className="font-bold uppercase">{difficulty}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="font-mono text-slate-500 dark:text-slate-400">MODE</span>
                  <span className="font-bold uppercase">
                    {mode === 'classic' ? 'Classic' : 'Endless'}
                  </span>
                </div>
              </div>
              <div className="mt-5 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playBack();
                    setStartConfirmOpen(false);
                  }}
                  className="aa-notched-sm border border-slate-300 px-4 py-2 font-display text-xs font-bold uppercase text-slate-700 dark:border-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => startTrial(mode)}
                  className="aa-notched-sm border border-yellow-200 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 px-5 py-2 font-display text-xs font-extrabold uppercase text-slate-950 hover:brightness-105"
                >
                  Begin Trial
                </button>
              </div>
            </motion.div>
          </div>
        )}

        <BottomControlBar
          leftCaption="Select your logic competency, difficulty level, and trial mode to enter the courtroom."
          controls={[
            { keys: '↑/↓', action: 'Topic' },
            { keys: '←/→', action: 'Mode' },
            { keys: 'F1', action: 'Help' },
            { keys: 'Esc', action: 'Main Menu' },
          ]}
        />
      </div>
    );
  }

  // ---------------- LOADING PHASE ----------------
  if (phase === 'LOADING') {
    return (
      <div className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden px-6 text-slate-900 dark:text-white">
        <StageBackdrop stage="tribunal" />
        <div className="thh-grid-overlay pointer-events-none absolute inset-0 z-[1]" />

        <div className="relative z-10 flex flex-col items-center text-center">
          <div className="relative flex h-36 w-36 items-center justify-center">
            <svg
              viewBox="0 0 200 200"
              aria-hidden="true"
              className="reticle-spin-slow h-36 w-36 text-orange-700/80 dark:text-amber-300/80"
            >
              <circle
                cx="100"
                cy="100"
                r="86"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeDasharray="60 18 22 18"
              />
            </svg>
            <svg
              viewBox="0 0 140 140"
              aria-hidden="true"
              className="cylinder-spin-slow absolute h-24 w-24"
            >
              <circle cx="70" cy="70" r="56" fill="#EA580C" stroke="#FEF08A" strokeWidth="3" />
              <circle cx="70" cy="70" r="10" fill="#090D16" />
              {[0, 60, 120, 180, 240, 300].map((deg) => {
                const rad = (deg * Math.PI) / 180;
                return (
                  <circle
                    key={deg}
                    cx={70 + Math.cos(rad) * 33}
                    cy={70 + Math.sin(rad) * 33}
                    r="11"
                    fill="#090D16"
                  />
                );
              })}
            </svg>
          </div>

          <h2 className="mt-5 font-display text-2xl font-extrabold tracking-wider uppercase sm:text-3xl">
            Preparing Class Trial...
          </h2>
          <p className="mt-1 font-mono text-xs font-bold tracking-widest text-orange-700 uppercase dark:text-amber-300">
            Drawing 10 Random Everyday Questions
          </p>
        </div>
      </div>
    );
  }

  // ---------------- SUMMARY PHASE (C1.png TESTIMONIAL LAYOUT) ----------------
  if (phase === 'SUMMARY') {
    const correctCount = records.filter((r) => r.correct).length;
    const total = mode === 'classic' ? questions.length : records.length;
    const missCount = records.filter((r) => !r.correct).length;
    const percent = total > 0 ? Math.round((correctCount / total) * 100) : 0;
    const totalPoints = records.reduce((sum, r) => sum + r.points, 0);
    const gradeInfo = computeLetterGrade(percent);
    const selectedTopicLabel =
      COMPETENCY_OPTIONS.find((opt) => opt.id === competency)?.label ?? 'Mixed';
    const challengerName = user?.displayName || 'Challenger';

    return (
      <div className="relative flex min-h-screen w-full flex-col overflow-x-hidden">
        <StageBackdrop stage="tribunal" />
        <div className="thh-grid-overlay pointer-events-none absolute inset-0 z-[1]" />

        <UnifiedHeader
          title="Practice Trials"
          backLabel="Main Menu"
          onBack={onBackToMenu}
          completedModulesCount={completedModulesCount}
          bestPercent={classicBestPercent}
        />

        <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-between px-4 py-5 sm:px-6">
          {/* Top Sub-bar */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-amber-500/40 pb-2">
            <span className="font-mono text-xs font-extrabold tracking-widest text-orange-700 uppercase dark:text-amber-300">
              {mode === 'classic' ? 'CLASSIC TRIAL VERDICT' : 'ENDLESS TRIAL VERDICT'} · {difficulty.toUpperCase()}
            </span>
            <span className="font-mono text-xs font-bold text-slate-700 dark:text-slate-300">
              RANK REPORT
            </span>
          </div>

          {/* 2-Column C1 Layout: Left Question Rows + MISS/RETRY Box | Right Tilted Testimonial */}
          <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
            {/* Left Column: Numbered Breakdown + MISS/RETRY Box */}
            <div className="flex flex-col gap-3 lg:col-span-5">
              <div className="aa-notched-plate max-h-[340px] overflow-y-auto border-2 border-amber-500/60 bg-slate-950/90 p-2 text-white shadow-xl">
                {records.map((rec, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      soundEngine.playSelect();
                      setDetailsModalOpen(true);
                    }}
                    className="flex w-full items-center justify-between gap-3 border-b border-amber-500/20 px-3 py-2 text-left transition-colors last:border-b-0 hover:bg-amber-400/15"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-7 bg-gradient-to-r from-yellow-300 to-orange-500 py-0.5 text-center font-mono text-xs font-black text-slate-950">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <div>
                        <div className="font-display text-xs font-bold uppercase text-amber-200">
                          {rec.question.speaker}
                        </div>
                        <div className="font-mono text-[10px] text-slate-400">
                          {rec.question.symbolicForm || rec.question.competency}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="font-mono text-base font-extrabold tabular-nums text-white">
                        {rec.correct ? rec.points : 0}
                      </span>
                      <span
                        className={`flex h-7 w-7 items-center justify-center rounded-full border-2 font-serif-title text-xs font-black ${
                          rec.correct
                            ? 'border-yellow-300 bg-yellow-400 text-slate-950'
                            : 'border-rose-400 bg-rose-700 text-white'
                        }`}
                      >
                        {rec.correct ? 'A' : 'F'}
                      </span>
                    </div>
                  </button>
                ))}
              </div>

              {/* Bottom-Left MISS & RETRY / FAILS Summary Card */}
              <div className="aa-notched-plate border-2 border-amber-500/60 bg-slate-950/90 px-5 py-4 text-white shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="font-mono text-sm font-bold tracking-widest text-amber-300 uppercase">
                    MISS
                  </span>
                  <span className="font-mono text-xl font-black tabular-nums text-rose-400">
                    {missCount > 0 ? `-${missCount}` : '0'}
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <span className="font-mono text-sm font-bold tracking-widest text-amber-300 uppercase">
                    RETRY
                  </span>
                  <span className="font-display text-lg font-black tracking-wider text-yellow-300 uppercase">
                    {failCount > 0 ? `${failCount}x FAILED` : missCount === 0 ? 'PERFECT' : 'NONE'}
                  </span>
                </div>
              </div>
            </div>

            {/* Right Column: Tilted Parchment Testimonial Certificate with Stamped Letter Grade */}
            <div className="flex items-center justify-center lg:col-span-7">
              <motion.div
                initial={{ rotate: -6, scale: 0.9, opacity: 0 }}
                animate={{ rotate: -1.6, scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 200, damping: 20 }}
                className="relative w-full max-w-xl rounded-sm border-4 border-amber-600/55 bg-[#FAF4DE] p-7 text-slate-900 shadow-[0_24px_60px_rgba(0,0,0,0.65)] sm:p-9"
              >
                {/* Decorative Inner Gold Rule */}
                <div className="pointer-events-none absolute inset-2.5 border-2 border-amber-500/45" />

                {/* Subtle Crest Watermark */}
                <Award
                  aria-hidden="true"
                  className="pointer-events-none absolute right-8 bottom-8 h-36 w-36 text-amber-600/12"
                />

                {/* Stamped Grade Seal Overlapping Top-Left of "Testimonial" */}
                <motion.div
                  initial={{ scale: 2.4, rotate: -22, opacity: 0 }}
                  animate={{ scale: 1, rotate: -10, opacity: 1 }}
                  transition={{ delay: 0.18, type: 'spring', stiffness: 260, damping: 18 }}
                  className={`inline-flex h-20 w-20 items-center justify-center border-4 font-serif-title text-5xl font-black shadow-md sm:h-24 sm:w-24 sm:text-6xl ${gradeInfo.stampClass}`}
                >
                  {gradeInfo.letter}
                </motion.div>

                <div className="-mt-10 pl-16 sm:pl-20">
                  <h1 className="font-serif-title text-3xl font-bold tracking-wide text-slate-900 sm:text-4xl">
                    Testimonial
                  </h1>
                  <div className="mt-1 font-mono text-xs font-bold tracking-wider text-slate-700 uppercase">
                    {mode === 'classic' ? `Class Trial · ${selectedTopicLabel}` : `Endless Trial · ${selectedTopicLabel}`}
                  </div>
                </div>

                <div className="mt-5 border-b border-amber-700/30 pb-2 text-right font-display text-lg font-extrabold italic text-slate-900">
                  {challengerName}
                </div>

                <div className="mt-4 space-y-2.5 font-serif-title text-base sm:text-lg">
                  <div className="flex items-baseline justify-between">
                    <span className="font-semibold text-slate-700">Final Results</span>
                    <span className="font-mono text-2xl font-black tabular-nums text-slate-950">
                      {correctCount} / {total} ({totalPoints} pts)
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="font-semibold text-slate-700">Accuracy</span>
                    <span className="font-mono text-xl font-bold tabular-nums text-slate-950">
                      {percent}%
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="font-semibold text-slate-700">Best Streak</span>
                    <span className="font-mono text-xl font-bold tabular-nums text-slate-950">
                      {bestRunStreak}
                    </span>
                  </div>
                  {mode === 'classic' && (
                    <div className="flex items-baseline justify-between">
                      <span className="font-semibold text-slate-700">Times Failed</span>
                      <span className="font-mono text-xl font-bold tabular-nums text-slate-950">
                        {failCount}
                      </span>
                    </div>
                  )}
                </div>

                <p className="mt-5 border-t border-amber-700/25 pt-3 text-sm font-medium text-slate-800">
                  {gradeInfo.note}
                </p>
              </motion.div>
            </div>
          </div>

          {/* Bottom Bar Actions */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-amber-500/35 pt-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playBack();
                  setPhase('SETUP');
                }}
                className="aa-notched-sm inline-flex items-center gap-1.5 border border-slate-400 bg-white/95 px-4 py-2.5 font-display text-xs font-bold uppercase text-slate-800 hover:border-amber-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Trial Setup
              </button>
              <button
                type="button"
                onClick={onBackToMenu}
                className="aa-notched-sm border border-slate-400 bg-white/95 px-4 py-2.5 font-display text-xs font-bold uppercase text-slate-800 hover:border-amber-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
              >
                Main Menu
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playSelect();
                  setDetailsModalOpen(true);
                }}
                className="aa-notched-sm inline-flex items-center gap-1.5 border border-amber-500/70 bg-white/95 px-4 py-2.5 font-display text-xs font-bold uppercase text-slate-900 hover:border-orange-500 dark:border-amber-400/60 dark:bg-slate-900 dark:text-amber-200"
              >
                <FileText className="h-3.5 w-3.5" />
                Details
              </button>
              <button
                type="button"
                onClick={() => startTrial(mode)}
                className="aa-notched-sm border border-yellow-200 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 px-6 py-2.5 font-display text-xs font-black tracking-wider text-slate-950 uppercase shadow-lg hover:brightness-105"
              >
                Play Again
              </button>
            </div>
          </div>
        </div>

        {/* Full Per-Question Answer Details Modal */}
        {detailsModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.94, y: 18 }}
              animate={{ scale: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 260, damping: 24 }}
              className="aa-notched-plate max-h-[86vh] w-full max-w-3xl overflow-y-auto border-2 border-amber-400/70 bg-[#FAF6ED] p-6 text-slate-900 shadow-2xl dark:bg-[#140C08] dark:text-slate-100"
            >
              <div className="flex items-center justify-between border-b border-amber-500/35 pb-3">
                <h2 className="font-display text-lg font-extrabold uppercase">
                  Question-by-Question Breakdown
                </h2>
                <button
                  type="button"
                  aria-label="Close Details"
                  onClick={() => {
                    soundEngine.playBack();
                    setDetailsModalOpen(false);
                  }}
                  className="p-1 text-slate-500 hover:text-orange-600 dark:text-slate-400 dark:hover:text-amber-300"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-4 space-y-3">
                {records.map((rec, idx) => (
                  <div
                    key={idx}
                    className={`aa-notched-sm border p-4 text-sm ${
                      rec.correct
                        ? 'border-emerald-600/40 bg-emerald-500/10'
                        : 'border-rose-600/40 bg-rose-500/10'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-slate-700 dark:text-slate-200">
                        #{String(idx + 1).padStart(2, '0')} · {rec.question.speaker} ({rec.question.symbolicForm})
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 font-mono text-xs font-bold ${
                          rec.correct
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-rose-700 dark:text-rose-400'
                        }`}
                      >
                        {rec.correct ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5" />
                        )}
                        {rec.correct ? 'CORRECT' : 'MISSED'}
                      </span>
                    </div>
                    <p className="mt-1.5 font-medium text-slate-900 dark:text-slate-100">
                      {rec.question.statement}
                    </p>
                    {!rec.correct && (
                      <p className="mt-1 text-xs font-semibold text-rose-700 dark:text-rose-300">
                        Your Choice:{' '}
                        {rec.selectedIndex >= 0
                          ? rec.question.options[rec.selectedIndex]
                          : 'Timed Out'}
                      </p>
                    )}
                    <p className="mt-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                      Correct Answer: {rec.question.options[rec.question.correctIndex]}
                    </p>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                      {rec.question.explanation}
                    </p>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        )}

        <BottomControlBar
          leftCaption="Inspect your letter grade Testimonial or open Details to review explanations."
          controls={[
            { keys: 'F1', action: 'Help' },
            { keys: 'Esc', action: 'Trial Setup' },
          ]}
        />
      </div>
    );
  }

  // ---------------- ACTIVE & DON'T LOSE HOPE VN STAGE ----------------
  if (!currentQuestion) return null;

  const visibleStatement = activeStatement.slice(0, revealedChars);
  const isAnimatingText = revealedChars < activeStatement.length;
  const realAnswerText = currentQuestion.options[currentQuestion.correctIndex];
  const isRevealingAnswer = feedbackOpen || lossStage !== null;

  const speakerLabel =
    lossStage === 'ALEX_REACT' ? 'Alex' : currentQuestion.speaker;

  const dialogueMainText =
    lossStage === 'ALEX_REACT'
      ? selectedChoice === -1
        ? 'Oh no, I ran out of time!'
        : "No! That wasn't it!"
      : visibleStatement;

  return (
    <motion.div
      key={shakeTrigger}
      animate={
        shakeTrigger > 0
          ? {
              x: [0, -14, 14, -10, 10, -5, 5, 0],
              y: [0, 5, -5, 3, -3, 1, 0],
            }
          : { x: 0, y: 0 }
      }
      transition={{ duration: 0.45, ease: 'easeOut' }}
      className="relative flex min-h-screen md:h-screen w-full flex-col justify-between overflow-hidden bg-amber-50 text-slate-900 transition-colors duration-200 dark:bg-[#0D0704] dark:text-slate-100"
    >
      <StageBackdrop stage={currentQuestion.stage} />

      {/* Lighter Yellow-to-Orange Gradient + Atmospheric Grid Overlaying the Stage Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[2] bg-gradient-to-br from-yellow-300/14 via-amber-400/10 to-orange-500/18 dark:from-yellow-500/10 dark:via-amber-600/14 dark:to-orange-950/48"
      />
      <div className="thh-grid-overlay pointer-events-none absolute inset-0 z-[3]" />

      {/* Continuous Linear Scrolling "CLASS TRIAL" Watermark Behind Speaker */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-[44%] z-[4] -translate-y-1/2 overflow-hidden select-none opacity-30 dark:opacity-25"
      >
        <div className="border-y border-orange-600/50 py-1 dark:border-amber-500/55">
          <div className="trial-marquee-track font-display text-3xl font-black tracking-[0.26em] text-orange-700 italic uppercase dark:text-amber-400 sm:text-4xl">
            <span className="pr-10 whitespace-nowrap">
              CLASS TRIAL · CLASS TRIAL · CLASS TRIAL · CLASS TRIAL ·
            </span>
            <span className="pr-10 whitespace-nowrap">
              CLASS TRIAL · CLASS TRIAL · CLASS TRIAL · CLASS TRIAL ·
            </span>
          </div>
        </div>
      </div>

      {/* Red Glow Pulse on Low Time (<= 10s) OR Wrong/Timeout Reveal */}
      {(isLowTime || isWrongGlow) && (
        <div
          aria-hidden="true"
          className="low-time-glow pointer-events-none absolute inset-0 z-[5]"
          style={{
            background:
              'radial-gradient(circle at 50% 45%, rgba(220, 38, 38, 0.16) 0%, rgba(185, 28, 28, 0.62) 78%, rgba(127, 29, 29, 0.82) 100%)',
          }}
        />
      )}

      {/* Instant Crimson Flash + Broken Glass Shatter on Wrong Answer / Timeout */}
      <AnimatePresence>
        {damageFlash && (
          <motion.div
            initial={{ opacity: 0.78 }}
            animate={{ opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.68 }}
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-40 bg-rose-600/60 mix-blend-multiply dark:mix-blend-screen"
          />
        )}
      </AnimatePresence>

      {(lossGlassActive || endShatterActive) && (
        <GlassShatterOverlay impactX={50} impactY={44} />
      )}

      {/* Courtroom Top HUD with Bigger Hearts & GPU-Composited Timer Progress Bar */}
      <header className="relative z-20 mx-auto flex shrink-0 w-full max-w-6xl flex-wrap items-start justify-between gap-4 px-4 pt-3 sm:px-6 sm:pt-4">
        <div className="flex items-center gap-2.5">
          <div className="-skew-x-12 border-2 border-slate-900 bg-white px-4 py-1.5 shadow-lg dark:border-amber-300 dark:bg-slate-950">
            <div className="skew-x-12 flex items-center gap-2 font-display text-xs font-extrabold tracking-wider text-slate-950 uppercase dark:text-white">
              <span className="text-orange-700 dark:text-amber-300">
                {mode === 'classic' ? 'TRIAL' : 'ENDLESS'}
              </span>
              <span>
                {mode === 'classic'
                  ? `${String(currentIdx + 1).padStart(2, '0')} / ${questions.length}`
                  : `STREAK ${streak}`}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playSelect();
              setExitConfirmOpen(true);
            }}
            className="aa-notched-sm inline-flex items-center gap-1 border border-slate-300 bg-white/90 px-3 py-1.5 font-display text-xs font-bold text-slate-700 uppercase shadow-sm hover:border-orange-600 hover:text-orange-700 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-300 dark:hover:border-amber-300 dark:hover:text-amber-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Exit
          </button>
        </div>

        <div className="flex w-full flex-col items-end gap-2 sm:w-auto">
          <div className="flex w-full items-center justify-end gap-3">
            {mode === 'classic' ? (
              <div
                aria-label={`Lives remaining: ${hp} of ${MAX_CLASSIC_HEARTS}`}
                className="aa-notched-sm flex items-center gap-2 border border-slate-300 bg-white/95 px-3.5 py-1.5 shadow-md backdrop-blur dark:border-slate-700 dark:bg-slate-950/95"
              >
                {[1, 2, 3].map((unit) => (
                  <div
                    key={unit}
                    ref={unit === 1 ? lastHeartRef : undefined}
                    className={`transition-transform duration-150 ${
                      unit <= hp ? 'scale-100' : 'scale-90 opacity-35'
                    }`}
                  >
                    <PixelHeart
                      empty={unit > hp}
                      className="h-6 w-7 sm:h-7 sm:w-8 drop-shadow-sm"
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="aa-notched-sm flex items-center gap-2 border border-rose-500/60 bg-slate-950/90 px-3.5 py-1.5 font-mono text-xs font-bold text-white shadow-sm">
                <div ref={lastHeartRef} className="inline-flex items-center">
                  <PixelHeart empty={hp <= 0} className="h-6 w-7" />
                </div>
                <span className="text-rose-400">1 HP</span>
              </div>
            )}

            <span
              className={`min-w-[3.4rem] text-right font-mono text-lg font-extrabold tabular-nums ${
                isLowTime || isWrongGlow
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-slate-900 dark:text-amber-300'
              }`}
            >
              {remainingSec}s
            </span>
          </div>

          {/* GPU-Composited Live Shrinking Timer Progress Bar */}
          <div
            role="progressbar"
            aria-label="Question timer"
            aria-valuenow={remainingSec}
            aria-valuemin={0}
            aria-valuemax={Math.round(totalTimeMs / 1000)}
            className="h-3.5 w-full overflow-hidden rounded-full border border-amber-500/60 bg-white/95 p-0.5 shadow-inner dark:border-amber-400/45 dark:bg-slate-950/95 sm:w-80 md:w-[440px] lg:w-[520px]"
          >
            <div
              ref={progressBarRef}
              className={`h-full w-full origin-left rounded-full transition-colors duration-200 will-change-transform ${
                isLowTime || isWrongGlow
                  ? 'bg-gradient-to-r from-rose-600 to-red-700'
                  : remainingSec <= Math.round((totalTimeMs / 1000) * 0.45)
                    ? 'bg-gradient-to-r from-amber-400 to-orange-600'
                    : 'bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500'
              }`}
            />
          </div>
        </div>
      </header>

      {/* Center Stage: Waist-Up Centered Character + Right-Edge Slanted Choice Plates */}
      <main className="relative z-10 mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col justify-between overflow-visible px-4 pt-2 sm:px-6 md:justify-end">
        <div
          className={`relative flex min-h-0 w-full flex-1 flex-col items-center overflow-visible ${
            stageCharacter === 'AXIOM' ? 'justify-center pb-4' : 'justify-end'
          }`}
        >
          <div
            className={`pointer-events-none flex max-h-[42vh] w-full items-end justify-center overflow-hidden md:max-h-none md:overflow-visible ${
              stageCharacter === 'AXIOM' ? '' : 'md:-mb-20 lg:-mb-24'
            }`}
          >
            <motion.div
              key={`${stageCharacter}-${activeEmotion}`}
              initial={{ opacity: 0.78, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className="flex items-end justify-center md:-translate-x-14 lg:-translate-x-16"
            >
              <CharacterSprite
                character={stageCharacter}
                emotion={activeEmotion}
                size="xl"
              />
            </motion.div>
          </div>

          <div className="z-20 mb-3 flex w-full flex-col gap-2 md:absolute md:right-2 md:bottom-5 md:mb-0 md:w-[375px] md:items-end lg:w-[430px]">
            {currentQuestion.options.map((opt, oIdx) => {
              const chosen = selectedChoice === oIdx;
              const isCorrect = oIdx === currentQuestion.correctIndex;
              const isKbFocused = !isRevealingAnswer && focusedChoiceIdx === oIdx;

              let plateCls =
                'border-slate-300 bg-white/95 text-slate-900 hover:border-orange-500 hover:bg-gradient-to-r hover:from-yellow-300 hover:via-amber-400 hover:to-orange-500 hover:text-slate-950 dark:border-slate-600/90 dark:bg-slate-900/92 dark:text-slate-100 dark:hover:border-amber-300 dark:hover:from-yellow-300 dark:hover:via-amber-400 dark:hover:to-orange-500 dark:hover:text-slate-950';

              if (isKbFocused) {
                plateCls =
                  'border-amber-400 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 text-slate-950 -translate-x-1 shadow-[0_6px_22px_rgba(245,158,11,0.4)]';
              }

              if (isRevealingAnswer) {
                if (isCorrect) {
                  plateCls =
                    'border-emerald-500 bg-emerald-600 text-white shadow-emerald-600/30 dark:border-emerald-300 dark:bg-emerald-600 dark:text-white';
                } else if (chosen) {
                  plateCls =
                    'border-rose-500 bg-rose-600 text-white dark:border-rose-400 dark:bg-rose-700 dark:text-white';
                } else {
                  plateCls =
                    'border-slate-300/60 bg-white/55 text-slate-400 dark:border-slate-800 dark:bg-slate-950/55 dark:text-slate-500';
                }
              }

              return (
                <button
                  key={oIdx}
                  type="button"
                  disabled={isRevealingAnswer || trialIntroActive || trialEndedActive}
                  onMouseEnter={() => {
                    if (!isRevealingAnswer) setFocusedChoiceIdx(oIdx);
                  }}
                  onClick={() => handleSelectChoice(oIdx)}
                  className={`group relative w-full -skew-x-6 border-2 px-4 py-2.5 text-left shadow-lg transition-all duration-150 md:max-w-lg ${plateCls} ${
                    !isRevealingAnswer ? 'hover:-translate-x-1' : ''
                  }`}
                >
                  <div className="skew-x-6 flex items-center justify-between gap-3">
                    <span className="font-display text-sm font-bold leading-snug sm:text-[15px]">
                      <span className="mr-2 font-mono text-xs opacity-65">[{oIdx + 1}]</span>
                      {opt}
                    </span>
                    {isRevealingAnswer && isCorrect && (
                      <span className="shrink-0 bg-slate-950/25 px-2 py-0.5 font-mono text-[10px] font-extrabold tracking-wider uppercase">
                        REAL ANSWER
                      </span>
                    )}
                    {isRevealingAnswer && chosen && !isCorrect && (
                      <span className="shrink-0 bg-slate-950/25 px-2 py-0.5 font-mono text-[10px] font-extrabold tracking-wider uppercase">
                        WRONG
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </main>

      {/* Bottom Separate Speaker Textbox + Larger Dialogue Textbox */}
      <footer className="relative z-30 shrink-0 w-full border-t-2 border-amber-500/45 bg-white/95 shadow-[0_-12px_32px_rgba(15,23,42,0.16)] backdrop-blur-md dark:border-orange-500/40 dark:bg-[#120A05]/95 dark:shadow-[0_-12px_36px_rgba(0,0,0,0.65)]">
        <div className="border-b-2 border-amber-500/35 bg-amber-100/90 px-4 py-2 dark:border-orange-500/30 dark:bg-[#1E130B]/95 sm:px-8">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
            <div className="inline-flex items-center gap-3">
              <span
                className={`inline-block -skew-x-12 px-4 py-0.5 font-display text-sm font-black tracking-wider uppercase shadow-sm ${
                  lossStage === 'ALEX_REACT'
                    ? 'bg-rose-600 text-white'
                    : 'bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 text-slate-950'
                }`}
              >
                <span className="inline-block skew-x-12">{speakerLabel}</span>
              </span>
            </div>

            {isAnimatingText && lossStage === null && !feedbackOpen && (
              <span className="font-mono text-[11px] font-semibold text-slate-600 dark:text-amber-300/80">
                Click box to finish &gt;&gt;
              </span>
            )}
          </div>
        </div>

        <div
          onClick={() => {
            if (isAnimatingText && lossStage === null) {
              setRevealedChars(activeStatement.length);
            }
          }}
          className="mx-auto max-w-6xl px-4 py-4 sm:px-8 sm:py-5"
        >
          <p className="min-h-[3.2rem] text-lg font-medium leading-relaxed text-slate-900 dark:text-slate-100 sm:text-xl">
            {dialogueMainText}
          </p>

          {lossStage === 'WITNESS_REVEAL' && (
            <div className="aa-notched-sm mt-3 border-2 border-emerald-500 bg-emerald-50 px-4 py-2.5 text-sm font-bold text-emerald-900 dark:border-emerald-400 dark:bg-emerald-950/85 dark:text-emerald-200">
              <span className="font-mono text-xs uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                Real Answer:{' '}
              </span>
              <span>{realAnswerText}</span>
            </div>
          )}

          {(lossStage === 'ALEX_REACT' || feedbackOpen) && (
            <div className="mt-3 flex flex-col justify-between gap-3 border-t border-slate-200 pt-3 sm:flex-row sm:items-center dark:border-slate-800">
              <div className="space-y-1 text-sm">
                <div className="font-bold text-emerald-700 dark:text-emerald-300">
                  Real Answer: {realAnswerText}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {currentQuestion.explanation}
                </p>
              </div>

              <button
                type="button"
                onClick={handleAdvanceNext}
                className="aa-notched-sm inline-flex shrink-0 items-center justify-center gap-1.5 border border-amber-300 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 px-5 py-2.5 font-display text-xs font-extrabold tracking-wider text-slate-950 uppercase shadow hover:brightness-105"
              >
                {currentIdx === questions.length - 1 && mode === 'classic'
                  ? 'Finish Trial'
                  : 'Next'}
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </footer>

      {/* Animated "CLASS TRIAL BEGIN!" Cut-In */}
      <AnimatePresence>
        {trialIntroActive && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => {
              if (introTimerRef.current) window.clearTimeout(introTimerRef.current);
              setTrialIntroActive(false);
            }}
            className="fixed inset-0 z-50 flex cursor-pointer items-center justify-center overflow-hidden bg-slate-950/90 backdrop-blur-sm"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-35"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(0deg, transparent 0px, transparent 14px, rgba(249,115,22,0.35) 14px, rgba(249,115,22,0.35) 17px)',
              }}
            />

            <motion.div
              initial={{ x: '-110%', skewX: -12 }}
              animate={{ x: '0%', skewX: -12 }}
              exit={{ x: '110%', skewX: -12 }}
              transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
              className="relative flex w-full max-w-5xl items-center justify-center border-y-4 border-amber-300 bg-gradient-to-r from-slate-950 via-orange-700 to-slate-950 px-6 py-8 text-center shadow-[0_0_60px_rgba(249,115,22,0.6)] sm:px-12"
            >
              <div className="skew-x-12 z-10">
                <div className="font-mono text-xs font-bold tracking-[0.28em] text-amber-300 uppercase">
                  LOGIC CHALLENGE ENGAGED
                </div>
                <h2 className="mt-1 font-display text-4xl font-black tracking-tight text-white italic uppercase drop-shadow-[0_4px_10px_rgba(0,0,0,0.85)] sm:text-6xl">
                  CLASS TRIAL
                </h2>
                <motion.div
                  initial={{ scale: 1.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.25, duration: 0.28 }}
                  className="mt-2 inline-block bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 px-6 py-1 font-display text-xl font-black tracking-widest text-slate-950 uppercase sm:text-3xl"
                >
                  BEGIN!
                </motion.div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Animated "TRIAL ENDED!" Cut-In before Glass Shatter & Testimonial */}
      <AnimatePresence>
        {trialEndedActive && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={completeSummaryTransition}
            className="fixed inset-0 z-50 flex cursor-pointer items-center justify-center overflow-hidden bg-slate-950/90 backdrop-blur-sm"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-35"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(0deg, transparent 0px, transparent 14px, rgba(251,191,36,0.32) 14px, rgba(251,191,36,0.32) 17px)',
              }}
            />

            <motion.div
              initial={{ x: '110%', skewX: -12 }}
              animate={{ x: '0%', skewX: -12 }}
              exit={{ x: '-110%', skewX: -12 }}
              transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
              className="relative flex w-full max-w-5xl items-center justify-center border-y-4 border-yellow-300 bg-gradient-to-r from-slate-950 via-amber-600 to-orange-700 px-6 py-8 text-center shadow-[0_0_65px_rgba(245,158,11,0.55)] sm:px-12"
            >
              <div className="skew-x-12 z-10">
                <div className="font-mono text-xs font-bold tracking-[0.28em] text-yellow-200 uppercase">
                  ALL ITEMS ANSWERED
                </div>
                <h2 className="mt-1 font-display text-4xl font-black tracking-tight text-white italic uppercase drop-shadow-[0_4px_10px_rgba(0,0,0,0.85)] sm:text-6xl">
                  TRIAL ENDED!
                </h2>
                <motion.div
                  initial={{ scale: 1.7, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.22, duration: 0.28 }}
                  className="mt-2 inline-block bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 px-6 py-1 font-display text-lg font-black tracking-widest text-slate-950 uppercase sm:text-2xl"
                >
                  DELIVERING VERDICT...
                </motion.div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Exit Class Trial Confirmation Modal */}
      {exitConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
          <motion.div
            initial={{ scale: 0.94, y: 18 }}
            animate={{ scale: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 24 }}
            className="aa-notched-plate w-full max-w-md border-2 border-rose-500/70 bg-[#FAF6ED] p-6 text-slate-900 shadow-2xl dark:bg-[#140B0E] dark:text-slate-100"
          >
            <h2 className="font-display text-lg font-extrabold uppercase text-rose-700 dark:text-amber-300">
              Exit Class Trial?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Leaving now will forfeit your current trial progress and score. Return to Trial Setup?
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playBack();
                  setExitConfirmOpen(false);
                }}
                className="aa-notched-sm border border-slate-300 px-4 py-2 font-display text-xs font-bold uppercase text-slate-700 dark:border-slate-700 dark:text-slate-300"
              >
                Keep Playing
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playBack();
                  setExitConfirmOpen(false);
                  setPhase('SETUP');
                }}
                className="aa-notched-sm bg-rose-700 px-5 py-2 font-display text-xs font-extrabold uppercase text-white hover:bg-rose-600"
              >
                Exit Trial
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Dramatic Black-Screen Last-Heart Shatter & Try Again Sequence */}
      {heartBreakStage !== null && (
        <HeartBreakOverlay
          stage={heartBreakStage}
          isEndless={mode === 'endless'}
          anchorRect={heartAnchorRect}
          reducedMotion={reducedMotion}
          onChoiceYes={handleHeartChoiceYes}
          onChoiceNo={handleHeartChoiceNo}
        />
      )}
    </motion.div>
  );
}
