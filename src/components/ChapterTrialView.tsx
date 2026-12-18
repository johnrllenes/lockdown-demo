import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  ChevronsRight,
  Crosshair,
  FileText,
  Gavel,
  Pause,
  Play,
  RotateCcw,
  Save,
  ScrollText,
  Sparkles,
  Volume2,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  CHAPTER_1_RHYTHM_BEATS,
  CHAPTER_1_TRIAL_POST_SHOOTER,
  CHAPTER_1_TRIAL_PRE_SHOOTER,
  CHAPTER_1_TRIAL_TITLE,
  type TrialQuestionStep,
  type TrialScriptEntry,
} from '../data/chapter1TrialScript';
import {
  CHAPTER_2_PANIC_ROUNDS,
  CHAPTER_2_TRIAL_POST_SHOOTER,
  CHAPTER_2_TRIAL_PRE_SHOOTER,
  CHAPTER_2_TRIAL_TITLE,
} from '../data/chapter2TrialScript';
import type { ChapterLine, ChapterSfx } from '../data/chapter0Script';
import { soundEngine } from '../lib/audio';
import type {
  CharacterEmotion,
  CharacterId,
  CompetencyId,
  StoryDifficulty,
  StorySaveSlot,
  TextSpeed,
} from '../types/app';
import { CharacterSprite } from './CharacterSprite';
import { GlassShatterOverlay } from './GlassShatterOverlay';
import {
  HeartBreakOverlay,
  type HeartAnchorRect,
  type HeartBreakStage,
} from './HeartBreakOverlay';
import { PixelHeart } from './PixelHeart';
import { StageBackdrop } from './StageBackdrop';

const MAX_HEARTS = 3;

const CH1_CHECKPOINTS: Record<string, string> = {
  t1_q1: 't1_005',
  t1_q2: 't1_013',
  t1_q3: 't1_018',
  t1_q4: 't1_024',
  t1_q5: 't1_028',
  t1_q6: 't1_032',
  t1_q7: 't1_036',
  t1_q8: 't1_040',
};

const CH2_CHECKPOINTS: Record<string, string> = {
  t2_q1: 't2_006',
  t2_q2: 't2_010',
  t2_q3: 't2_014',
  t2_q4: 't2_017',
  t2_q5: 't2_020',
  t2_q6: 't2_023',
  t2_q7: 't2_026',
  t2_q8: 't2_029',
};

const CH1_PANIC_OPPOSITE_YELLOWS = [
  'Rose is currently speaking over the A/V feed.',
  'Rose is inside the A/V booth.',
  'Seven delegates stand at the podiums.',
  'The outer campus gates are sealed.',
];

const PANIC_CHATTER_LINES = [
  "It wasn't me!",
  'Wait a second!',
  "I didn't touch it!",
  'Stop staring!',
  "You're bluffing!",
  'Check my alibi!',
  "That's not fair!",
  'Leave me out of this!',
  'Listen to me!',
  'Nobody asked you!',
  "You're guessing!",
  "I'm innocent!",
];

// Asymmetric razor comic burst polygons (distinct shapes + inner rim)
const PANIC_BURST_SHAPES = [
  {
    outer:
      '8,58 34,36 16,12 64,26 88,4 118,26 162,6 156,36 204,18 180,54 214,74 172,84 188,112 136,92 114,114 88,88 48,108 54,78 12,84 36,66',
    inner:
      '24,58 46,42 34,22 70,34 90,14 116,34 152,16 148,42 186,28 168,56 196,72 162,80 174,100 132,84 112,102 90,80 58,96 62,72 28,76 46,64',
    tiltDeg: -2.2,
  },
  {
    outer:
      '4,44 38,32 28,6 76,28 106,2 134,30 182,8 172,42 216,38 186,68 208,98 160,92 146,114 108,90 74,112 62,86 16,102 36,70 6,62',
    inner:
      '20,48 48,38 40,18 80,36 106,14 130,38 170,18 162,48 198,44 174,68 190,90 152,84 140,102 108,82 78,100 68,80 30,90 46,68 22,60',
    tiltDeg: 1.8,
  },
  {
    outer:
      '14,72 2,36 46,28 52,4 96,24 132,6 150,28 198,14 188,52 218,68 184,88 196,112 144,96 118,116 92,94 40,112 46,82 8,92',
    inner:
      '26,68 16,42 54,36 58,16 96,32 128,16 144,36 184,24 176,54 202,68 172,82 182,102 138,88 116,104 92,86 50,100 54,76 22,84',
    tiltDeg: -1.2,
  },
  {
    outer:
      '10,54 32,20 68,30 82,2 118,22 154,4 166,34 208,24 192,60 214,88 168,90 156,114 114,94 82,114 58,86 14,96 34,68',
    inner:
      '24,54 42,28 72,38 84,14 116,30 148,14 158,40 194,32 180,62 198,84 160,84 148,102 112,86 84,102 64,78 28,86 44,66',
    tiltDeg: 2.5,
  },
  {
    outer:
      '6,62 24,26 58,28 74,4 108,26 142,2 158,32 200,12 190,48 216,74 174,88 178,112 128,94 98,116 74,90 26,108 38,76',
    inner:
      '20,60 36,34 64,34 78,14 108,34 138,14 152,38 186,22 178,50 200,72 164,82 166,102 124,86 98,104 78,82 38,96 48,72',
    tiltDeg: -2.8,
  },
];

// Radial slots fanning around center character without overlapping straight into face
const YELLOW_RAY_ANGLES = [-158, -22, 156, 22, -134, -44, 136, 40];
const RED_RAY_ANGLES = [-146, -34, 148, 32, -118, -62];

const STAR_PARTICLES = Array.from({ length: 14 }, (_, idx) => {
  const angle = ((idx * 360) / 14 + (idx % 2 === 0 ? 11 : -7)) * (Math.PI / 180);
  const dist = 340 + (idx % 3) * 110;
  return {
    id: idx,
    tx: `${Math.round(Math.cos(angle) * dist)}px`,
    ty: `${Math.round(Math.sin(angle) * dist * 0.72)}px`,
    dur: `${(3.2 + (idx % 4) * 0.65).toFixed(2)}s`,
    delay: `${(-((idx * 0.55) % 3.6)).toFixed(2)}s`,
    size: 12 + (idx % 3) * 5,
  };
});

function PanicRadialArenaBackdrop() {
  const rings = [90, 175, 270, 380, 505, 650, 820];
  const spokeAngles = Array.from({ length: 24 }, (_, i) => (i * 15 * Math.PI) / 180);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[3] overflow-hidden"
    >
      <svg
        viewBox="0 0 1600 900"
        preserveAspectRatio="xMidYMid slice"
        className="panic-radial-grid-pulse h-full w-full"
      >
        <defs>
          <radialGradient id="panicCenterCoreGlow" cx="50%" cy="44%" r="52%">
            <stop offset="0%" stopColor="rgba(56, 189, 248, 0.28)" />
            <stop offset="45%" stopColor="rgba(37, 99, 235, 0.1)" />
            <stop offset="100%" stopColor="rgba(2, 6, 23, 0)" />
          </radialGradient>
        </defs>
        <rect width="1600" height="900" fill="url(#panicCenterCoreGlow)" />

        {rings.map((r, i) => (
          <circle
            key={r}
            cx="800"
            cy="396"
            r={r}
            fill="none"
            stroke={i % 2 === 0 ? 'rgba(125, 211, 252, 0.28)' : 'rgba(255, 255, 255, 0.16)'}
            strokeWidth={i % 2 === 0 ? '1.6' : '1'}
            strokeDasharray={i === 1 || i === 4 ? '10 8' : undefined}
          />
        ))}

        {spokeAngles.map((rad, idx) => (
          <line
            key={idx}
            x1="800"
            y1="396"
            x2={800 + Math.cos(rad) * 1050}
            y2={396 + Math.sin(rad) * 1050}
            stroke={
              idx % 3 === 0 ? 'rgba(125, 211, 252, 0.26)' : 'rgba(255, 255, 255, 0.11)'
            }
            strokeWidth={idx % 3 === 0 ? '1.5' : '1'}
          />
        ))}
      </svg>

      {STAR_PARTICLES.map((p) => (
        <div
          key={p.id}
          className="panic-star-particle pointer-events-none absolute top-[44%] left-1/2"
          style={
            {
              width: p.size,
              height: p.size,
              '--tx': p.tx,
              '--ty': p.ty,
              '--dur': p.dur,
              '--delay': p.delay,
            } as CSSProperties
          }
        >
          <svg viewBox="0 0 24 24" className="h-full w-full fill-cyan-200/85 drop-shadow-[0_0_8px_rgba(125,211,252,0.85)]">
            <polygon points="12,0 14.8,9.2 24,12 14.8,14.8 12,24 9.2,14.8 0,12 9.2,9.2" />
          </svg>
        </div>
      ))}
    </div>
  );
}

// Denser progressive fracture clusters spanning every red hit
const CRACK_CLUSTERS = [
  'M 150 110 L 250 215 L 210 315 M 250 215 L 365 245 L 430 185 M 250 215 L 185 190',
  'M 1450 135 L 1320 245 L 1370 350 M 1320 245 L 1205 270 L 1145 205 M 1320 245 L 1390 210',
  'M 185 770 L 315 650 L 415 705 M 315 650 L 350 535 L 275 470 M 315 650 L 220 620',
  'M 1415 765 L 1275 645 L 1175 695 M 1275 645 L 1245 525 L 1330 470 M 1275 645 L 1370 610',
  'M 800 55 L 760 195 L 825 295 M 760 195 L 655 235 L 595 180 M 760 195 L 860 220',
  'M 480 420 L 625 365 L 710 425 M 625 365 L 605 255 L 535 215 M 625 365 L 560 465',
  'M 1120 430 L 975 375 L 890 435 M 975 375 L 995 265 L 1065 225 M 975 375 L 1045 470',
  'M 360 220 L 545 345 L 690 320 M 545 345 L 485 505 L 375 585 M 545 345 L 430 390',
  'M 1240 220 L 1055 345 L 910 320 M 1055 345 L 1115 505 L 1225 585 M 1055 345 L 1170 390',
  'M 800 845 L 765 690 L 845 585 M 765 690 L 655 660 M 765 690 L 880 680',
  'M 800 400 L 560 255 L 380 95 M 800 400 L 1050 260 L 1235 110 M 800 400 L 570 555 L 390 735 M 800 400 L 1065 560 L 1255 730',
  'M 800 400 L 420 405 L 120 440 M 800 400 L 1180 410 L 1480 450 M 800 400 L 800 180 M 800 400 L 810 740',
];

function PanicScreenCracks({ count }: { count: number }) {
  if (count <= 0) return null;
  const visibleCount = Math.min(CRACK_CLUSTERS.length, count);

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1600 900"
      preserveAspectRatio="none"
      className="pointer-events-none fixed inset-0 z-[26] h-full w-full"
    >
      {CRACK_CLUSTERS.slice(0, visibleCount).map((d, idx) => (
        <g key={idx}>
          <path
            d={d}
            fill="none"
            stroke="rgba(2, 6, 23, 0.78)"
            strokeWidth={idx >= CRACK_CLUSTERS.length - 2 ? 6 : 4.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d={d}
            fill="none"
            stroke="rgba(224, 242, 254, 0.96)"
            strokeWidth={idx >= CRACK_CLUSTERS.length - 2 ? 2.8 : 2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      ))}
    </svg>
  );
}

interface RecordedItemResult {
  id: string;
  section: 'Tribunal' | 'PANIC ATTACK';
  title: string;
  statement: string;
  correct: boolean;
  points: number;
  expectedLabel: string;
  playerLabel: string;
  explanation: string;
}

interface PanicYellowBubble {
  uid: string;
  text: string;
  angleDeg: number;
  radiusX: number;
  radiusY: number;
  progress: number;
  durationMs: number;
  shapeIdx: number;
}

interface PanicRedSpec {
  id: string;
  roundNumber: number;
  topPrompt: string;
  targetText: string;
  classificationLabel: string;
  explanation: string;
  speakerEmotion: CharacterEmotion;
  oppositeYellows: string[];
  isFinal: boolean;
}

interface ActiveRedTarget {
  uid: string;
  spec: PanicRedSpec;
  angleDeg: number;
  radiusX: number;
  radiusY: number;
  progress: number;
  durationMs: number;
  shapeIdx: number;
  fastZoom: boolean;
}

type TrialStagePhase =
  | 'INTRO_BANNER'
  | 'TRIBUNAL_SCRIPT'
  | 'RHYTHM_BRIEFING'
  | 'PANIC_FADE_BLACK'
  | 'PANIC_ATTACK_BANNER'
  | 'PANIC_ATTACK_READY'
  | 'RHYTHM_PLAYING'
  | 'POST_RHYTHM_SCRIPT'
  | 'TRIAL_ENDED_BANNER'
  | 'SLOW_FADE_BLACK'
  | 'GRADE_VERDICT';

interface GradeInfo {
  letter: 'A' | 'B' | 'C' | 'D' | 'F';
  note: string;
  stampClass: string;
}

function computeLetterGrade(percent: number, chapterNumber: 1 | 2): GradeInfo {
  if (percent >= 90) {
    return {
      letter: 'A',
      note: 'Master Reasoner — Unshakeable Logic',
      stampClass: 'border-yellow-500 text-yellow-500 bg-yellow-300/20',
    };
  }
  if (percent >= 80) {
    return {
      letter: 'B',
      note: 'Sharp Analyst — Strong Deduction',
      stampClass: 'border-emerald-600 text-emerald-600 bg-emerald-400/15',
    };
  }
  if (percent >= 70) {
    return {
      letter: 'C',
      note: 'Steady Thinker — Solid Understanding',
      stampClass: 'border-blue-600 text-blue-600 bg-blue-500/15',
    };
  }
  if (percent >= 60) {
    return {
      letter: 'D',
      note: 'Passing Grade — Keep Practicing',
      stampClass:
        'border-slate-700 text-white bg-slate-800/80 [text-shadow:0_1px_4px_rgba(0,0,0,0.9)]',
    };
  }
  return {
    letter: 'F',
    note: `Needs Review — Revisit Lesson ${chapterNumber}`,
    stampClass: 'border-rose-600 text-rose-600 bg-rose-500/15',
  };
}

function triggerTrialSfx(sfx?: ChapterSfx) {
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

function createYellowBubble(
  seed: number,
  difficultyScale: number,
  oppositePool: string[],
  initialProgress = 0.04
): PanicYellowBubble {
  const baseAngle = YELLOW_RAY_ANGLES[seed % YELLOW_RAY_ANGLES.length];
  const jitter = ((seed * 19) % 13) - 6;
  const baseDuration = 7200 + ((seed * 913) % 2600);
  // Alternate between opposite-of-rule statements (~40%) and frantic chatter (~60%)
  const useOpposite = oppositePool.length > 0 && seed % 5 < 2;
  const chosenText = useOpposite
    ? oppositePool[seed % oppositePool.length]
    : PANIC_CHATTER_LINES[seed % PANIC_CHATTER_LINES.length];

  return {
    uid: `yb_${seed}_${Math.random().toString(36).slice(2, 7)}`,
    text: chosenText,
    angleDeg: baseAngle + jitter,
    radiusX: 29 + ((seed * 7) % 9),
    radiusY: 22 + ((seed * 5) % 8),
    progress: initialProgress,
    durationMs: Math.round(baseDuration * difficultyScale),
    shapeIdx: seed % PANIC_BURST_SHAPES.length,
  };
}

function spawnActiveRedTarget(
  spec: PanicRedSpec,
  seed: number,
  waveMs: number,
  existingAngles: number[],
  initialProgress = 0.05
): ActiveRedTarget {
  // Pick a radial angle cleanly separated from existing red targets
  let angle = RED_RAY_ANGLES[seed % RED_RAY_ANGLES.length];
  for (let i = 0; i < RED_RAY_ANGLES.length; i++) {
    const candidate = RED_RAY_ANGLES[(seed + i) % RED_RAY_ANGLES.length];
    if (existingAngles.every((a) => Math.abs(a - candidate) > 22)) {
      angle = candidate;
      break;
    }
  }
  return {
    uid: `red_${spec.id}_${seed}_${Math.random().toString(36).slice(2, 6)}`,
    spec,
    angleDeg: angle + ((seed % 3) - 1) * 4,
    radiusX: 28 + (seed % 4) * 2.2,
    radiusY: 22 + (seed % 3) * 2.5,
    progress: initialProgress,
    durationMs: waveMs,
    shapeIdx: (seed + 2) % PANIC_BURST_SHAPES.length,
    fastZoom: false,
  };
}

function computeRadialCoords(
  angleDeg: number,
  radiusX: number,
  radiusY: number,
  progress: number
) {
  const rad = (angleDeg * Math.PI) / 180;
  const eased = Math.pow(Math.max(0, Math.min(1, progress)), 0.92);
  return {
    xPct: 50 + Math.cos(rad) * radiusX * eased,
    yPct: 44 + Math.sin(rad) * radiusY * eased,
    scale: 0.28 + eased * 0.92,
  };
}

export interface ChapterTrialViewProps {
  chapterNumber: 1 | 2;
  user: User | null;
  difficulty: StoryDifficulty;
  reducedMotion: boolean;
  textSpeed: TextSpeed;
  storySaveSlots: Partial<Record<'1' | '2' | '3', StorySaveSlot>>;
  onSaveSlot: (slot: StorySaveSlot) => void;
  onRecordTrialResult: (
    mode: 'classic' | 'endless',
    competency: CompetencyId,
    score: number,
    total: number
  ) => void;
  onRecordFailure: () => void;
  onExitToStoryMenu: () => void;
  onProceedPostTrial?: () => void;
  onReturnToMainMenu: () => void;
  onReturnToTitle: () => void;
}

export function ChapterTrialView({
  chapterNumber,
  user,
  difficulty,
  reducedMotion,
  textSpeed,
  storySaveSlots,
  onSaveSlot,
  onRecordTrialResult,
  onRecordFailure,
  onExitToStoryMenu,
  onProceedPostTrial,
  onReturnToMainMenu,
  onReturnToTitle,
}: ChapterTrialViewProps) {
  const trialTitle =
    chapterNumber === 2 ? CHAPTER_2_TRIAL_TITLE : CHAPTER_1_TRIAL_TITLE;
  const preScript =
    chapterNumber === 2
      ? CHAPTER_2_TRIAL_PRE_SHOOTER
      : CHAPTER_1_TRIAL_PRE_SHOOTER;
  const postScript =
    chapterNumber === 2
      ? CHAPTER_2_TRIAL_POST_SHOOTER
      : CHAPTER_1_TRIAL_POST_SHOOTER;
  const checkpointMap = chapterNumber === 2 ? CH2_CHECKPOINTS : CH1_CHECKPOINTS;

  const opponentCharacter: CharacterId = chapterNumber === 2 ? 'Marco' : 'Rose';
  const opponentName = chapterNumber === 2 ? 'MARCO' : 'ROSE';

  const panicRedQueue: PanicRedSpec[] = useMemo(() => {
    if (chapterNumber === 2) {
      const flat: PanicRedSpec[] = [];
      CHAPTER_2_PANIC_ROUNDS.forEach((round) => {
        round.redTargets.forEach((t, tIdx) => {
          flat.push({
            id: `${round.id}_t${tIdx + 1}`,
            roundNumber: round.roundNumber,
            topPrompt: round.topPrompt,
            targetText: t,
            classificationLabel: round.topPrompt.replace(/^ROUND \d+:\s*|^FINAL ROUND:\s*/i, ''),
            explanation: round.rebuttalLine || round.alexHint,
            speakerEmotion: round.speakerEmotion,
            oppositeYellows: round.oppositeYellowTargets,
            isFinal: false,
          });
        });
      });
      if (flat.length > 0) {
        flat[flat.length - 1] = { ...flat[flat.length - 1], isFinal: true };
      }
      return flat;
    }

    const ch1ShootBeats = CHAPTER_1_RHYTHM_BEATS.filter((b) => b.shouldShoot);
    return ch1ShootBeats.map((b, idx) => ({
      id: b.id,
      roundNumber: idx + 1,
      topPrompt: 'DESTROY FALSE PROPOSITIONS & NON-PROPOSITIONS!',
      targetText: b.targetText,
      classificationLabel: b.classificationLabel,
      explanation: b.explanation,
      speakerEmotion: b.roseEmotion,
      oppositeYellows: CH1_PANIC_OPPOSITE_YELLOWS,
      isFinal: idx === ch1ShootBeats.length - 1,
    }));
  }, [chapterNumber]);

  const maxSimultaneousRed = chapterNumber === 2 ? 2 : 3;

  // Fair difficulty pacing
  const questionTimeMs =
    difficulty === 'easy' ? 55000 : difficulty === 'hard' ? 30000 : 40000;
  const panicWaveMs =
    difficulty === 'easy' ? 11200 : difficulty === 'hard' ? 6800 : 8800;
  const yellowDurationScale =
    difficulty === 'easy' ? 1.24 : difficulty === 'hard' ? 0.84 : 1.0;

  const [stagePhase, setStagePhase] = useState<TrialStagePhase>('INTRO_BANNER');
  const [scriptIdx, setScriptIdx] = useState(0);
  const [postIdx, setPostIdx] = useState(0);

  // Survival & scoring
  const [hp, setHp] = useState(MAX_HEARTS);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [failCount, setFailCount] = useState(0);
  const [results, setResults] = useState<RecordedItemResult[]>([]);

  // Active Question state
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [focusedChoiceIdx, setFocusedChoiceIdx] = useState(0);
  const [questionFeedback, setQuestionFeedback] = useState<
    'none' | 'correct' | 'wrong_alex'
  >('none');
  const [remainingSec, setRemainingSec] = useState(Math.round(questionTimeMs / 1000));

  // Synchronous per-item typewriter state
  const [revealState, setRevealState] = useState<{ itemId: string; count: number }>({
    itemId: '',
    count: 0,
  });

  // Visual effects
  const [shakeTrigger, setShakeTrigger] = useState(0);
  const [damageFlash, setDamageFlash] = useState(false);
  const [whiteFlashActive, setWhiteFlashActive] = useState(false);
  const [burstShatterImpact, setBurstShatterImpact] = useState<{
    id: number;
    xPct: number;
    yPct: number;
  } | null>(null);
  const [emeraldBurst, setEmeraldBurst] = useState(false);
  const [primaryCharAnimKey, setPrimaryCharAnimKey] = useState(0);

  // Modals & Overlays
  const [logOpen, setLogOpen] = useState(false);
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);
  const [panicMenuOpen, setPanicMenuOpen] = useState(false);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [savedToastSlot, setSavedToastSlot] = useState<'1' | '2' | '3' | null>(null);

  // HeartBreak Overlay
  const [heartBreakStage, setHeartBreakStage] = useState<HeartBreakStage | null>(null);
  const [heartAnchorRect, setHeartAnchorRect] = useState<HeartAnchorRect | null>(null);
  const [heartFailSource, setHeartFailSource] = useState<'tribunal' | 'rhythm'>('tribunal');

  // PANIC ATTACK Multi-Target Minigame state
  const [superArmed, setSuperArmed] = useState(false);
  const [yellowBubbles, setYellowBubbles] = useState<PanicYellowBubble[]>([]);
  const [activeRedTargets, setActiveRedTargets] = useState<ActiveRedTarget[]>([]);
  const [redCracksCount, setRedCracksCount] = useState(0);
  const [panicScore, setPanicScore] = useState(0);
  const [yellowPointToast, setYellowPointToast] = useState<{ id: number; text: string } | null>(
    null
  );
  const [panicFinalStage, setPanicFinalStage] = useState<
    'none' | 'final_sad' | 'final_shatter'
  >('none');
  const [panicBanner, setPanicBanner] = useState<{
    text: string;
    tone: 'good' | 'bad' | 'info' | 'emerald';
  } | null>(null);
  const [rhythmPaused, setRhythmPaused] = useState(false);

  // Refs
  const timeLeftMsRef = useRef(questionTimeMs);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const lastHeartRef = useRef<HTMLDivElement | null>(null);
  const lastTriggeredLineIdRef = useRef<string | null>(null);
  const prevCharRef = useRef<CharacterId | undefined>(undefined);
  const recordedFinalRef = useRef(false);
  const questionLockRef = useRef(false);
  const timersRef = useRef<number[]>([]);
  const heartTimersRef = useRef<number[]>([]);
  const bubbleSeedRef = useRef(1);
  const redSeedRef = useRef(1);
  const nextRedQueueIdxRef = useRef(0);
  const activeRedTargetsRef = useRef<ActiveRedTarget[]>([]);
  const panicFinalStartedRef = useRef(false);
  const hpRef = useRef(MAX_HEARTS);

  useEffect(() => {
    hpRef.current = hp;
  }, [hp]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const clearHeartTimers = useCallback(() => {
    heartTimersRef.current.forEach((id) => window.clearTimeout(id));
    heartTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearTimers();
      clearHeartTimers();
    };
  }, [clearTimers, clearHeartTimers]);

  const getCheckpointIdxForQuestion = useCallback(
    (qId: string, currentIdx: number): number => {
      const targetLineId = checkpointMap[qId];
      if (targetLineId) {
        const found = preScript.findIndex(
          (entry) => entry.kind === 'line' && entry.line.id === targetLineId
        );
        if (found >= 0) return found;
      }
      return Math.max(0, currentIdx - 2);
    },
    [checkpointMap, preScript]
  );

  const currentScriptEntry: TrialScriptEntry | undefined =
    stagePhase === 'TRIBUNAL_SCRIPT' ? preScript[scriptIdx] : undefined;

  const activeLine: ChapterLine | undefined =
    stagePhase === 'TRIBUNAL_SCRIPT'
      ? currentScriptEntry?.kind === 'line'
        ? currentScriptEntry.line
        : currentScriptEntry?.kind === 'question'
          ? currentScriptEntry.question
          : undefined
      : stagePhase === 'POST_RHYTHM_SCRIPT'
        ? postScript[postIdx]
        : undefined;

  const activeQuestion: TrialQuestionStep | undefined =
    stagePhase === 'TRIBUNAL_SCRIPT' && currentScriptEntry?.kind === 'question'
      ? currentScriptEntry.question
      : undefined;

  const activeItemId = activeQuestion ? activeQuestion.id : activeLine?.id ?? '';
  const revealedChars =
    revealState.itemId === activeItemId ? revealState.count : 0;

  // Launch Cut-In Banner ("CLASS TRIAL BEGIN!") on mount
  useEffect(() => {
    if (stagePhase !== 'INTRO_BANNER') return;
    soundEngine.playTrialStartImpact();
    const id = window.setTimeout(
      () => {
        setStagePhase('TRIBUNAL_SCRIPT');
      },
      reducedMotion ? 500 : 1550
    );
    return () => window.clearTimeout(id);
  }, [stagePhase, reducedMotion]);

  // Trigger Heart Break Sequence on 0 HP
  const triggerZeroHeartSequence = useCallback(
    (source: 'tribunal' | 'rhythm') => {
      clearHeartTimers();
      setHeartFailSource(source);
      setRhythmPaused(true);
      onRecordFailure();

      const rect = lastHeartRef.current?.getBoundingClientRect();
      setHeartAnchorRect(
        rect
          ? {
              left: rect.left,
              top: rect.top,
              width: rect.width,
              height: rect.height,
            }
          : null
      );

      soundEngine.playHeartFreeze();
      setHeartBreakStage('ISOLATE_BLACK');
      const d1 = reducedMotion ? 200 : 480;
      const d2 = reducedMotion ? 550 : 1280;
      const d3 = reducedMotion ? 900 : 2150;

      const t1 = window.setTimeout(() => {
        soundEngine.playHeartCrack();
        setHeartBreakStage('SHATTERING');
      }, d1);
      const t2 = window.setTimeout(() => {
        setHeartBreakStage('MOVING_CENTER');
      }, d2);
      const t3 = window.setTimeout(() => {
        setHeartBreakStage('PROMPT_RETRY');
      }, d3);

      heartTimersRef.current = [t1, t2, t3];
    },
    [clearHeartTimers, onRecordFailure, reducedMotion]
  );

  // Pull next available red target(s) from queue without ever dropping isFinal alongside non-final targets
  const refillRedTargetsList = useCallback(
    (currentList: ActiveRedTarget[]): ActiveRedTarget[] => {
      const nextList = [...currentList];
      while (nextList.length < maxSimultaneousRed) {
        const idx = nextRedQueueIdxRef.current;
        if (idx >= panicRedQueue.length) break;
        const spec = panicRedQueue[idx];
        // Hold final climax target until all earlier red targets in activeList are resolved!
        if (spec.isFinal && nextList.length > 0) break;
        nextRedQueueIdxRef.current = idx + 1;
        const spawned = spawnActiveRedTarget(
          spec,
          redSeedRef.current++,
          panicWaveMs,
          nextList.map((r) => r.angleDeg),
          nextList.length === 0 ? 0.08 : 0.03
        );
        nextList.push(spawned);
        if (spec.isFinal) break;
      }
      return nextList;
    },
    [maxSimultaneousRed, panicRedQueue, panicWaveMs]
  );

  const handleHeartChoiceYes = useCallback(() => {
    clearHeartTimers();
    soundEngine.playHeartRepair();
    setHeartBreakStage('REPAIRING');

    const t1 = window.setTimeout(
      () => {
        setHeartBreakStage('REFILLING');
      },
      reducedMotion ? 160 : 520
    );

    const t2 = window.setTimeout(
      () => {
        setHeartBreakStage(null);
        setHp(MAX_HEARTS);
        hpRef.current = MAX_HEARTS;
        setFailCount((f) => f + 1);

        if (heartFailSource === 'tribunal' && activeQuestion) {
          const checkpointIdx = getCheckpointIdxForQuestion(
            activeQuestion.id,
            scriptIdx
          );
          lastTriggeredLineIdRef.current = null;
          prevCharRef.current = undefined;
          questionLockRef.current = false;
          setSelectedChoice(null);
          setFocusedChoiceIdx(0);
          setQuestionFeedback('none');
          timeLeftMsRef.current = questionTimeMs;
          setRemainingSec(Math.round(questionTimeMs / 1000));
          if (progressBarRef.current) {
            progressBarRef.current.style.transform = 'scaleX(1)';
          }
          setScriptIdx(checkpointIdx);
        } else if (heartFailSource === 'rhythm') {
          setRhythmPaused(false);
          setSuperArmed(false);
          const refreshed = refillRedTargetsList(
            activeRedTargetsRef.current.map((t) => ({
              ...t,
              progress: Math.min(0.18, t.progress),
              fastZoom: false,
            }))
          );
          activeRedTargetsRef.current = refreshed;
          setActiveRedTargets(refreshed);
          setPanicBanner({
            text: 'HEARTS RESTORED!',
            tone: 'info',
          });
        }
      },
      reducedMotion ? 320 : 1080
    );

    heartTimersRef.current = [t1, t2];
  }, [
    activeQuestion,
    clearHeartTimers,
    getCheckpointIdxForQuestion,
    heartFailSource,
    questionTimeMs,
    reducedMotion,
    refillRedTargetsList,
    scriptIdx,
  ]);

  const handleHeartChoiceNo = useCallback(() => {
    clearHeartTimers();
    soundEngine.playBack();
    setHeartBreakStage('FADING_TO_TITLE');
    const t = window.setTimeout(
      () => {
        setHeartBreakStage(null);
        onReturnToTitle();
      },
      reducedMotion ? 260 : 950
    );
    heartTimersRef.current = [t];
  }, [clearHeartTimers, onReturnToTitle, reducedMotion]);

  // SFX + Sprite Entrance + Typewriter for Script & Questions
  useEffect(() => {
    if (
      (stagePhase !== 'TRIBUNAL_SCRIPT' && stagePhase !== 'POST_RHYTHM_SCRIPT') ||
      !activeLine
    ) {
      return;
    }

    if (lastTriggeredLineIdRef.current !== activeLine.id) {
      lastTriggeredLineIdRef.current = activeLine.id;
      triggerTrialSfx(activeLine.sfx);

      if (activeLine.fx === 'white_flash') {
        setWhiteFlashActive(true);
        const id = window.setTimeout(() => setWhiteFlashActive(false), 450);
        timersRef.current.push(id);
      }

      const nextChar = !activeLine.hideSprite ? activeLine.character : undefined;
      if (nextChar && nextChar !== prevCharRef.current) {
        setPrimaryCharAnimKey((k) => k + 1);
      }
      prevCharRef.current = nextChar;

      if (activeQuestion) {
        questionLockRef.current = false;
        setSelectedChoice(null);
        setFocusedChoiceIdx(0);
        setQuestionFeedback('none');
        timeLeftMsRef.current = questionTimeMs;
        setRemainingSec(Math.round(questionTimeMs / 1000));
        if (progressBarRef.current) {
          progressBarRef.current.style.transform = 'scaleX(1)';
        }
      }
    }

    const activeId = activeQuestion ? activeQuestion.id : activeLine.id;
    const text = activeQuestion ? activeQuestion.prompt : activeLine.text;
    const total = text.length;
    if (textSpeed === 'instant' || reducedMotion) {
      setRevealState({ itemId: activeId, count: total });
      return;
    }

    setRevealState({ itemId: activeId, count: 0 });
    const stepSize = textSpeed === 'fast' ? 5 : textSpeed === 'slow' ? 1 : 2;
    const intervalMs = textSpeed === 'fast' ? 14 : textSpeed === 'slow' ? 32 : 18;
    let tick = 0;

    const id = window.setInterval(() => {
      tick += 1;
      setRevealState((prev) => {
        const cur = prev.itemId === activeId ? prev.count : 0;
        if (cur >= total) {
          window.clearInterval(id);
          return prev;
        }
        if (tick % 3 === 1 && activeLine.speaker !== 'Narration') {
          soundEngine.playDialogueBlip(activeLine.speaker === 'AXIOM' ? 240 : 380);
        }
        return { itemId: activeId, count: Math.min(total, cur + stepSize) };
      });
    }, intervalMs);

    return () => window.clearInterval(id);
  }, [stagePhase, activeLine, activeQuestion, textSpeed, reducedMotion, questionTimeMs]);

  // Correct Answer -> Wait 2 seconds cleanly then advance automatically
  useEffect(() => {
    if (
      stagePhase !== 'TRIBUNAL_SCRIPT' ||
      questionFeedback !== 'correct' ||
      heartBreakStage !== null
    ) {
      return;
    }

    const delayMs = reducedMotion ? 650 : 2000;
    const id = window.setTimeout(() => {
      setQuestionFeedback('none');
      questionLockRef.current = false;
      const nextIdx = scriptIdx + 1;
      const nextEntry = preScript[nextIdx];
      if (!nextEntry || nextEntry.kind === 'rhythm_trigger') {
        setStagePhase('RHYTHM_BRIEFING');
      } else {
        setScriptIdx(nextIdx);
      }
    }, delayMs);

    return () => window.clearTimeout(id);
  }, [stagePhase, questionFeedback, heartBreakStage, reducedMotion, scriptIdx, preScript]);

  // Wrong Answer (with >0 HP remaining) -> Pause ~2s while Alex hurt sprite shows, then rewind to checkpoint
  useEffect(() => {
    if (
      stagePhase !== 'TRIBUNAL_SCRIPT' ||
      questionFeedback !== 'wrong_alex' ||
      !activeQuestion ||
      hp <= 0 ||
      heartBreakStage !== null
    ) {
      return;
    }

    const delayMs = reducedMotion ? 650 : 2000;
    const id = window.setTimeout(() => {
      const checkpointIdx = getCheckpointIdxForQuestion(activeQuestion.id, scriptIdx);
      lastTriggeredLineIdRef.current = null;
      prevCharRef.current = undefined;
      questionLockRef.current = false;
      setSelectedChoice(null);
      setFocusedChoiceIdx(0);
      setQuestionFeedback('none');
      timeLeftMsRef.current = questionTimeMs;
      setRemainingSec(Math.round(questionTimeMs / 1000));
      setScriptIdx(checkpointIdx);
    }, delayMs);

    return () => window.clearTimeout(id);
  }, [
    stagePhase,
    questionFeedback,
    activeQuestion,
    hp,
    heartBreakStage,
    reducedMotion,
    scriptIdx,
    questionTimeMs,
    getCheckpointIdxForQuestion,
  ]);

  // Question Failure (Wrong Answer or Timeout) — Never reveals real answer!
  const handleQuestionMiss = useCallback(
    (choiceIdx: number) => {
      if (!activeQuestion || questionLockRef.current) return;
      questionLockRef.current = true;
      setSelectedChoice(choiceIdx);
      setQuestionFeedback('wrong_alex');
      setStreak(0);
      setShakeTrigger((s) => s + 1);
      setDamageFlash(true);
      soundEngine.playDamage();

      const tFlash = window.setTimeout(() => setDamageFlash(false), 620);
      timersRef.current.push(tFlash);

      const nextHp = Math.max(0, hpRef.current - 1);
      setHp(nextHp);
      hpRef.current = nextHp;

      setResults((prev) => {
        const filtered = prev.filter((r) => r.id !== activeQuestion.questionId);
        return [
          ...filtered,
          {
            id: activeQuestion.questionId,
            section: 'Tribunal',
            title: activeQuestion.questionTitle,
            statement: activeQuestion.prompt,
            correct: false,
            points: 0,
            expectedLabel: activeQuestion.options[activeQuestion.correctIndex],
            playerLabel:
              choiceIdx >= 0 ? activeQuestion.options[choiceIdx] : 'Timed Out',
            explanation: activeQuestion.answerExplanation,
          },
        ];
      });

      if (nextHp <= 0) {
        triggerZeroHeartSequence('tribunal');
      }
    },
    [activeQuestion, triggerZeroHeartSequence]
  );

  // Select choice during Tribunal Questions
  const handleSelectQuestionChoice = useCallback(
    (choiceIdx: number) => {
      if (
        !activeQuestion ||
        questionLockRef.current ||
        questionFeedback !== 'none' ||
        heartBreakStage !== null ||
        exitConfirmOpen ||
        logOpen
      ) {
        return;
      }

      if (choiceIdx === activeQuestion.correctIndex) {
        questionLockRef.current = true;
        setSelectedChoice(choiceIdx);
        setQuestionFeedback('correct');
        soundEngine.playCorrect();

        const nextStreak = streak + 1;
        setStreak(nextStreak);
        setBestStreak((b) => Math.max(b, nextStreak));
        const pts = 150 + Math.round((timeLeftMsRef.current / questionTimeMs) * 100);

        setResults((prev) => {
          const filtered = prev.filter((r) => r.id !== activeQuestion.questionId);
          return [
            ...filtered,
            {
              id: activeQuestion.questionId,
              section: 'Tribunal',
              title: activeQuestion.questionTitle,
              statement: activeQuestion.prompt,
              correct: true,
              points: pts,
              expectedLabel: activeQuestion.options[activeQuestion.correctIndex],
              playerLabel: activeQuestion.options[choiceIdx],
              explanation: activeQuestion.answerExplanation,
            },
          ];
        });
      } else {
        handleQuestionMiss(choiceIdx);
      }
    },
    [
      activeQuestion,
      questionFeedback,
      heartBreakStage,
      exitConfirmOpen,
      logOpen,
      streak,
      questionTimeMs,
      handleQuestionMiss,
    ]
  );

  // Wall-clock Date.now() timer during Questions (keeps counting across tabs/minimize)
  useEffect(() => {
    if (
      stagePhase !== 'TRIBUNAL_SCRIPT' ||
      !activeQuestion ||
      questionFeedback !== 'none' ||
      heartBreakStage !== null ||
      exitConfirmOpen ||
      logOpen
    ) {
      return;
    }

    const deadlineMs = Date.now() + timeLeftMsRef.current;
    let rafId = 0;
    let expired = false;

    const syncClock = () => {
      if (expired) return;
      const remaining = Math.max(0, deadlineMs - Date.now());
      timeLeftMsRef.current = remaining;

      const sec = Math.ceil(remaining / 1000);
      setRemainingSec((prev) => (prev === sec ? prev : sec));

      if (progressBarRef.current) {
        const ratio = Math.max(0, remaining / questionTimeMs);
        progressBarRef.current.style.transform = `scaleX(${ratio})`;
      }

      if (remaining <= 0) {
        expired = true;
        handleQuestionMiss(-1);
      }
    };

    const tick = () => {
      syncClock();
      if (!expired) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const bgIntervalId = window.setInterval(syncClock, 250);
    const onResumeCheck = () => syncClock();

    document.addEventListener('visibilitychange', onResumeCheck);
    window.addEventListener('focus', onResumeCheck);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearInterval(bgIntervalId);
      document.removeEventListener('visibilitychange', onResumeCheck);
      window.removeEventListener('focus', onResumeCheck);
    };
  }, [
    stagePhase,
    activeQuestion,
    questionFeedback,
    heartBreakStage,
    exitConfirmOpen,
    logOpen,
    questionTimeMs,
    handleQuestionMiss,
  ]);

  // Trigger Post-Trial Ended Cut-In -> Universal 3s Fade to Black + 3s Pause -> Grade Verdict
  const triggerTrialEndedSequence = useCallback(() => {
    clearTimers();
    soundEngine.playTrialEndedFanfare();
    setStagePhase('TRIAL_ENDED_BANNER');

    const bannerMs = reducedMotion ? 450 : 1550;
    const blackTotalMs = reducedMotion ? 420 : 6000; // 3s fade to black + 3s black hold

    const tFade = window.setTimeout(() => {
      setStagePhase('SLOW_FADE_BLACK');
    }, bannerMs);

    const tGrade = window.setTimeout(() => {
      setStagePhase('GRADE_VERDICT');
    }, bannerMs + blackTotalMs);

    timersRef.current = [tFade, tGrade];
  }, [clearTimers, reducedMotion]);

  // Record Final Result to User Profile upon entering GRADE_VERDICT
  useEffect(() => {
    if (stagePhase !== 'GRADE_VERDICT' || recordedFinalRef.current) return;
    recordedFinalRef.current = true;
    const summaryItems = results.filter((r) => !r.id.startsWith('chatter_'));
    const correctTotal = summaryItems.filter((r) => r.correct).length;
    const totalCount = Math.max(1, summaryItems.length);
    onRecordTrialResult(
      'classic',
      chapterNumber === 2 ? 'connectives' : 'propositions',
      correctTotal,
      totalCount
    );
  }, [stagePhase, results, onRecordTrialResult, chapterNumber]);

  // Advance Dialogue during Tribunal Script & Post Script
  const handleAdvanceDialogue = useCallback(() => {
    if (logOpen || exitConfirmOpen || heartBreakStage !== null) return;

    if (stagePhase === 'TRIBUNAL_SCRIPT') {
      if (!currentScriptEntry) return;

      if (currentScriptEntry.kind === 'question') {
        if (questionFeedback === 'none') {
          const promptLen = currentScriptEntry.question.prompt.length;
          if (revealedChars < promptLen) {
            setRevealState({
              itemId: currentScriptEntry.question.id,
              count: promptLen,
            });
          }
        }
        return;
      }

      if (currentScriptEntry.kind === 'line') {
        const len = currentScriptEntry.line.text.length;
        if (revealedChars < len) {
          setRevealState({
            itemId: currentScriptEntry.line.id,
            count: len,
          });
          return;
        }
        soundEngine.playTick();
        const nextIdx = scriptIdx + 1;
        const nextEntry = preScript[nextIdx];
        if (!nextEntry || nextEntry.kind === 'rhythm_trigger') {
          setStagePhase('RHYTHM_BRIEFING');
        } else {
          setScriptIdx(nextIdx);
        }
      }
      return;
    }

    if (stagePhase === 'POST_RHYTHM_SCRIPT') {
      const line = postScript[postIdx];
      if (!line) return;
      if (revealedChars < line.text.length) {
        setRevealState({ itemId: line.id, count: line.text.length });
        return;
      }
      soundEngine.playTick();
      if (postIdx >= postScript.length - 1) {
        triggerTrialEndedSequence();
      } else {
        setPostIdx((p) => p + 1);
      }
    }
  }, [
    logOpen,
    exitConfirmOpen,
    heartBreakStage,
    stagePhase,
    currentScriptEntry,
    questionFeedback,
    revealedChars,
    scriptIdx,
    preScript,
    postScript,
    postIdx,
    triggerTrialEndedSequence,
  ]);

  // ---------------- PANIC ATTACK STARTUP: FADE BLACK (~1s PAUSE) -> BANNER -> 1s READY -> PLAY ----------------
  const beginPanicAttackPlaying = useCallback(() => {
    setSuperArmed(false);
    setPanicMenuOpen(false);
    setPanicFinalStage('none');
    panicFinalStartedRef.current = false;
    setRedCracksCount(0);
    setPanicScore(0);
    setYellowPointToast(null);
    setRhythmPaused(false);
    setPanicBanner(null);
    bubbleSeedRef.current = 1;
    redSeedRef.current = 1;
    nextRedQueueIdxRef.current = 0;

    const initialRed = refillRedTargetsList([]);
    activeRedTargetsRef.current = initialRed;
    setActiveRedTargets(initialRed);

    const oppPool = initialRed[0]?.spec.oppositeYellows ?? CH1_PANIC_OPPOSITE_YELLOWS;
    setYellowBubbles([
      createYellowBubble(1, yellowDurationScale, oppPool, 0.04),
      createYellowBubble(2, yellowDurationScale, oppPool, 0.14),
      createYellowBubble(3, yellowDurationScale, oppPool, 0.24),
      createYellowBubble(4, yellowDurationScale, oppPool, 0.08),
    ]);
    bubbleSeedRef.current = 5;
    setStagePhase('RHYTHM_PLAYING');
  }, [refillRedTargetsList, yellowDurationScale]);

  const startPanicAttack = useCallback(() => {
    clearTimers();
    setSuperArmed(false);
    setPanicMenuOpen(false);
    setPanicFinalStage('none');
    panicFinalStartedRef.current = false;
    setRedCracksCount(0);
    setYellowBubbles([]);
    activeRedTargetsRef.current = [];
    setActiveRedTargets([]);
    setPanicBanner(null);
    setRhythmPaused(false);
    setStagePhase('PANIC_FADE_BLACK');
  }, [clearTimers]);

  // PANIC_FADE_BLACK: Fade to black + ~1s pause before starting PANIC ATTACK
  useEffect(() => {
    if (stagePhase !== 'PANIC_FADE_BLACK') return;
    const t = window.setTimeout(
      () => {
        soundEngine.playTrialStartImpact();
        setStagePhase('PANIC_ATTACK_BANNER');
      },
      reducedMotion ? 220 : 1550
    );
    return () => window.clearTimeout(t);
  }, [stagePhase, reducedMotion]);

  // PANIC_ATTACK_BANNER -> PANIC_ATTACK_READY (1s pause with no statements) -> RHYTHM_PLAYING
  useEffect(() => {
    if (stagePhase !== 'PANIC_ATTACK_BANNER') return;
    const t = window.setTimeout(
      () => {
        setStagePhase('PANIC_ATTACK_READY');
      },
      reducedMotion ? 450 : 1450
    );
    return () => window.clearTimeout(t);
  }, [stagePhase, reducedMotion]);

  useEffect(() => {
    if (stagePhase !== 'PANIC_ATTACK_READY') return;
    const t = window.setTimeout(
      () => {
        beginPanicAttackPlaying();
      },
      reducedMotion ? 350 : 1000
    );
    return () => window.clearTimeout(t);
  }, [stagePhase, reducedMotion, beginPanicAttackPlaying]);

  const deductPanicHeart = useCallback(
    (bannerMsg: string, specForLog?: PanicRedSpec) => {
      soundEngine.playDamage();
      setDamageFlash(true);
      setShakeTrigger((s) => s + 1);
      setStreak(0);
      setPanicBanner({ text: bannerMsg, tone: 'bad' });

      const tFlash = window.setTimeout(() => setDamageFlash(false), 580);
      timersRef.current.push(tFlash);

      const nextHp = Math.max(0, hpRef.current - 1);
      setHp(nextHp);
      hpRef.current = nextHp;

      if (specForLog) {
        setResults((prev) => {
          const filtered = prev.filter((r) => r.id !== specForLog.id);
          return [
            ...filtered,
            {
              id: specForLog.id,
              section: 'PANIC ATTACK',
              title: specForLog.classificationLabel,
              statement: `"${specForLog.targetText}"`,
              correct: false,
              points: 0,
              expectedLabel: 'Activate LOGIC SHOOT! & destroy',
              playerLabel: bannerMsg,
              explanation: specForLog.explanation,
            },
          ];
        });
      }

      if (nextHp <= 0) {
        triggerZeroHeartSequence('rhythm');
      }
    },
    [triggerZeroHeartSequence]
  );

  // Shoot a Yellow Statement (regular click or Spacebar) -> Award +60 pts & respawn cleanly
  const handleShootYellowBubble = useCallback(
    (uid: string) => {
      if (
        stagePhase !== 'RHYTHM_PLAYING' ||
        panicFinalStage !== 'none' ||
        rhythmPaused ||
        panicMenuOpen ||
        heartBreakStage !== null ||
        exitConfirmOpen
      ) {
        return;
      }
      soundEngine.playRhythmShootHit(false);
      setYellowBubbles((prev) => prev.filter((b) => b.uid !== uid));

      const pts = 60;
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      setPanicScore((s) => s + pts);
      setYellowPointToast({ id: Date.now() + Math.random(), text: `GOOD! +${pts}` });

      const tToast = window.setTimeout(() => {
        setYellowPointToast(null);
      }, 850);
      timersRef.current.push(tToast);

      setResults((prev) => {
        const key = `chatter_${uid}`;
        if (prev.some((r) => r.id === key)) return prev;
        return [
          ...prev,
          {
            id: key,
            section: 'PANIC ATTACK',
            title: 'Statement Cleared',
            statement: 'Yellow statement burst',
            correct: true,
            points: pts,
            expectedLabel: 'Shoot Yellow Statement',
            playerLabel: 'Cleared (+60)',
            explanation: 'Shot non-red statement cleanly for +60 pts.',
          },
        ];
      });

      const currentOppPool =
        activeRedTargetsRef.current[0]?.spec.oppositeYellows ??
        CH1_PANIC_OPPOSITE_YELLOWS;
      const respawnId = window.setTimeout(() => {
        if (panicFinalStartedRef.current) return;
        const fresh = createYellowBubble(
          bubbleSeedRef.current++,
          yellowDurationScale,
          currentOppPool,
          0.03
        );
        setYellowBubbles((prev) => (prev.length < 5 ? [...prev, fresh] : prev));
      }, 520);
      timersRef.current.push(respawnId);
    },
    [
      stagePhase,
      panicFinalStage,
      rhythmPaused,
      panicMenuOpen,
      heartBreakStage,
      exitConfirmOpen,
      streak,
      yellowDurationScale,
    ]
  );

  // Shoot a Bright Red Target (Requires one-shot LOGIC SHOOT! reload each time)
  const handleShootRedTarget = useCallback(
    (uid: string) => {
      if (
        stagePhase !== 'RHYTHM_PLAYING' ||
        panicFinalStage !== 'none' ||
        panicFinalStartedRef.current ||
        rhythmPaused ||
        panicMenuOpen ||
        heartBreakStage !== null ||
        exitConfirmOpen
      ) {
        return;
      }

      const target = activeRedTargetsRef.current.find((t) => t.uid === uid);
      if (!target) return;

      // Penalty if Super Shooter is NOT armed -> Make red statements zoom in FASTER!
      if (!superArmed) {
        soundEngine.playBack();
        setShakeTrigger((s) => s + 1);
        const accelerated = activeRedTargetsRef.current.map((t) =>
          t.uid === uid ? { ...t, fastZoom: true } : { ...t, fastZoom: true }
        );
        activeRedTargetsRef.current = accelerated;
        setActiveRedTargets(accelerated);
        setPanicBanner({
          text: 'ACTIVATE LOGIC SHOOT! FIRST!',
          tone: 'bad',
        });
        return;
      }

      // One-click super shot: IMMEDIATELY disarm so player must re-click LOGIC SHOOT!
      setSuperArmed(false);
      setRedCracksCount((c) => c + 1);

      const pos = computeRadialCoords(
        target.angleDeg,
        target.radiusX,
        target.radiusY,
        target.progress
      );
      setBurstShatterImpact({
        id: Date.now() + Math.random(),
        xPct: pos.xPct,
        yPct: pos.yPct,
      });

      const speedBonus = Math.round((1 - target.progress) * 120);
      const pts = (target.spec.isFinal ? 300 : 160) + Math.max(20, speedBonus);
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      setPanicScore((s) => s + pts);

      setResults((prev) => {
        const filtered = prev.filter((r) => r.id !== target.spec.id);
        return [
          ...filtered,
          {
            id: target.spec.id,
            section: 'PANIC ATTACK',
            title: target.spec.classificationLabel,
            statement: `"${target.spec.targetText}"`,
            correct: true,
            points: pts,
            expectedLabel: 'LOGIC SHOOT! Super Shot',
            playerLabel: 'Destroyed',
            explanation: target.spec.explanation,
          },
        ];
      });

      // Remove ONLY this target; check if it is Final Break!
      const remainingList = activeRedTargetsRef.current.filter((t) => t.uid !== uid);
      const allDone =
        target.spec.isFinal &&
        remainingList.length === 0 &&
        nextRedQueueIdxRef.current >= panicRedQueue.length;

      if (allDone) {
        panicFinalStartedRef.current = true;
        activeRedTargetsRef.current = [];
        setActiveRedTargets([]);
        soundEngine.playRhythmRamp();
        soundEngine.playRhythmShootHit(true);
        setYellowBubbles([]);
        setPanicBanner(null);
        setPanicFinalStage('final_sad');

        const sadMs = reducedMotion ? 550 : 1400;
        const whiteHoldMs = reducedMotion ? 450 : 3000;

        const tShatter = window.setTimeout(() => {
          soundEngine.playFinalTargetShatter();
          setEmeraldBurst(true);
          setPanicFinalStage('final_shatter');
        }, sadMs);

        const tDone = window.setTimeout(() => {
          setEmeraldBurst(false);
          lastTriggeredLineIdRef.current = null;
          setPostIdx(0);
          setPanicFinalStage('none');
          setStagePhase('POST_RHYTHM_SCRIPT');
        }, sadMs + whiteHoldMs);

        timersRef.current.push(tShatter, tDone);
        return;
      }

      // Continue spamming without resetting screen or clearing yellow statements!
      soundEngine.playRhythmShootHit(true);
      setPanicBanner({
        text: `SUPER SHOT! +${pts}`,
        tone: 'good',
      });

      const replenished = refillRedTargetsList(remainingList);
      activeRedTargetsRef.current = replenished;
      setActiveRedTargets(replenished);
    },
    [
      stagePhase,
      panicFinalStage,
      rhythmPaused,
      panicMenuOpen,
      heartBreakStage,
      exitConfirmOpen,
      superArmed,
      streak,
      panicRedQueue.length,
      reducedMotion,
      refillRedTargetsList,
    ]
  );

  const handleToggleLogicShoot = useCallback(() => {
    if (
      stagePhase !== 'RHYTHM_PLAYING' ||
      panicFinalStage !== 'none' ||
      rhythmPaused ||
      panicMenuOpen ||
      heartBreakStage !== null ||
      exitConfirmOpen
    ) {
      return;
    }
    soundEngine.playSelect();
    setSuperArmed((prev) => {
      const next = !prev;
      if (!next) setPanicBanner(null);
      return next;
    });
  }, [stagePhase, panicFinalStage, rhythmPaused, panicMenuOpen, heartBreakStage, exitConfirmOpen]);

  // Continuous Center-Out Emergence & Wall-Clock Date.now() Loop during PANIC ATTACK
  useEffect(() => {
    if (
      stagePhase !== 'RHYTHM_PLAYING' ||
      panicFinalStage !== 'none' ||
      rhythmPaused ||
      panicMenuOpen ||
      heartBreakStage !== null ||
      exitConfirmOpen
    ) {
      return;
    }

    let lastWallTs = Date.now();
    let rafId = 0;

    const stepSimulation = () => {
      if (panicFinalStartedRef.current) return;
      const nowWall = Date.now();
      const dtMs = Math.max(0, nowWall - lastWallTs);
      if (dtMs === 0) return;
      lastWallTs = nowWall;

      // Advance all simultaneous red targets (fastZoom multiplies approach speed 2.8x!)
      const currentReds = activeRedTargetsRef.current;
      const survivedReds: ActiveRedTarget[] = [];
      let timedOutRedSpec: PanicRedSpec | null = null;

      for (const r of currentReds) {
        const speedMult = r.fastZoom ? 2.8 : 1;
        const nextProg = r.progress + (dtMs * speedMult) / r.durationMs;
        if (nextProg >= 1) {
          if (!timedOutRedSpec) timedOutRedSpec = r.spec;
        } else {
          survivedReds.push({ ...r, progress: nextProg });
        }
      }

      if (timedOutRedSpec) {
        setSuperArmed(false);
        deductPanicHeart('TIME OUT! MISSED RED STATEMENT!', timedOutRedSpec);
        if (hpRef.current > 0) {
          // If the timed-out target was Final Break, re-queue it cleanly so player can break it!
          if (timedOutRedSpec.isFinal) {
            const reFinal = spawnActiveRedTarget(
              timedOutRedSpec,
              redSeedRef.current++,
              panicWaveMs,
              survivedReds.map((t) => t.angleDeg),
              0.04
            );
            const nextList = [...survivedReds, reFinal];
            activeRedTargetsRef.current = nextList;
            setActiveRedTargets(nextList);
          } else {
            const replenished = refillRedTargetsList(survivedReds);
            activeRedTargetsRef.current = replenished;
            setActiveRedTargets(replenished);
          }
        } else {
          activeRedTargetsRef.current = survivedReds;
          setActiveRedTargets(survivedReds);
        }
      } else if (currentReds.length > 0) {
        activeRedTargetsRef.current = survivedReds;
        setActiveRedTargets(survivedReds);
      }

      // Advance yellow bubbles continuously (without resetting!)
      const activeOppPool =
        activeRedTargetsRef.current[0]?.spec.oppositeYellows ??
        CH1_PANIC_OPPOSITE_YELLOWS;
      let yellowImpacted = 0;
      setYellowBubbles((prev) =>
        prev.map((yb) => {
          const nextProg = yb.progress + dtMs / yb.durationMs;
          if (nextProg >= 1) {
            yellowImpacted += 1;
            return createYellowBubble(
              bubbleSeedRef.current++,
              yellowDurationScale,
              activeOppPool,
              0.03
            );
          }
          return { ...yb, progress: nextProg };
        })
      );

      if (!timedOutRedSpec && yellowImpacted > 0 && hpRef.current > 0) {
        deductPanicHeart('STATEMENT HIT!');
      }
    };

    const frame = () => {
      stepSimulation();
      if (!panicFinalStartedRef.current && hpRef.current > 0) {
        rafId = requestAnimationFrame(frame);
      }
    };

    const bgIntervalId = window.setInterval(stepSimulation, 250);
    const onResume = () => stepSimulation();

    document.addEventListener('visibilitychange', onResume);
    window.addEventListener('focus', onResume);
    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearInterval(bgIntervalId);
      document.removeEventListener('visibilitychange', onResume);
      window.removeEventListener('focus', onResume);
    };
  }, [
    stagePhase,
    panicFinalStage,
    rhythmPaused,
    panicMenuOpen,
    heartBreakStage,
    exitConfirmOpen,
    panicWaveMs,
    yellowDurationScale,
    refillRedTargetsList,
    deductPanicHeart,
  ]);

  // Global Keyboard Navigation Across All Trial Phases
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, textarea, select')) return;

      if (
        heartBreakStage !== null ||
        panicFinalStage !== 'none' ||
        stagePhase === 'PANIC_FADE_BLACK' ||
        stagePhase === 'SLOW_FADE_BLACK'
      ) {
        return;
      }

      if (exitConfirmOpen) {
        if (e.key === 'Escape') {
          e.preventDefault();
          soundEngine.playBack();
          setExitConfirmOpen(false);
        }
        return;
      }

      if (panicMenuOpen) {
        if (e.key === 'Escape') {
          e.preventDefault();
          soundEngine.playBack();
          setPanicMenuOpen(false);
          setRhythmPaused(false);
        }
        return;
      }

      if (logOpen) {
        if (e.key === 'Escape') {
          e.preventDefault();
          soundEngine.playBack();
          setLogOpen(false);
        }
        return;
      }

      if (stagePhase === 'GRADE_VERDICT') {
        if (e.key === 'Escape') {
          e.preventDefault();
          if (detailsModalOpen) {
            soundEngine.playBack();
            setDetailsModalOpen(false);
          } else {
            onExitToStoryMenu();
          }
        }
        return;
      }

      if (stagePhase === 'RHYTHM_BRIEFING') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          startPanicAttack();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          setExitConfirmOpen(true);
        }
        return;
      }

      if (stagePhase === 'RHYTHM_PLAYING') {
        if (e.key === 'Escape') {
          e.preventDefault();
          soundEngine.playSelect();
          setRhythmPaused(true);
          setPanicMenuOpen(true);
        } else if (e.key === 'Enter' || e.key === 'Shift' || e.key.toLowerCase() === 'e') {
          e.preventDefault();
          handleToggleLogicShoot();
        } else if (e.key === ' ' || e.key.toLowerCase() === 'f') {
          e.preventDefault();
          if (superArmed && activeRedTargetsRef.current.length > 0) {
            const closestRed = [...activeRedTargetsRef.current].sort(
              (a, b) => b.progress - a.progress
            )[0];
            handleShootRedTarget(closestRed.uid);
          } else if (yellowBubbles.length > 0) {
            const sorted = [...yellowBubbles].sort((a, b) => b.progress - a.progress);
            handleShootYellowBubble(sorted[0].uid);
          }
        }
        return;
      }

      if (stagePhase === 'TRIBUNAL_SCRIPT' || stagePhase === 'POST_RHYTHM_SCRIPT') {
        if (e.key === 'Escape') {
          e.preventDefault();
          soundEngine.playSelect();
          setExitConfirmOpen(true);
          return;
        }

        if (activeQuestion && questionFeedback === 'none') {
          const len = activeQuestion.options.length;
          if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
            e.preventDefault();
            soundEngine.playMenuHover();
            setFocusedChoiceIdx((i) => (i + 1) % len);
          } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
            e.preventDefault();
            soundEngine.playMenuHover();
            setFocusedChoiceIdx((i) => (i - 1 + len) % len);
          } else if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleSelectQuestionChoice(focusedChoiceIdx);
          } else if (/^[1-4]$/.test(e.key)) {
            const idx = Number(e.key) - 1;
            if (idx < len) {
              e.preventDefault();
              setFocusedChoiceIdx(idx);
              handleSelectQuestionChoice(idx);
            }
          }
          return;
        }

        if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') {
          e.preventDefault();
          handleAdvanceDialogue();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // Save clear state to a Story Slot after verdict
  const saveClearToSlot = (slotKey: '1' | '2' | '3') => {
    const slot: StorySaveSlot = {
      slotIndex: Number(slotKey) as 1 | 2 | 3,
      chapterId: chapterNumber === 2 ? 'chapter_2' : 'chapter_1',
      chapterTitle:
        chapterNumber === 2
          ? 'Chapter 2 — Second Logic Tribunal'
          : 'Chapter 1 — First Logic Tribunal',
      sceneLabel: 'Logic Tribunal Cleared',
      lineIndex: 0,
      difficulty,
      stage: 'tribunal',
      lockdownBlue: true,
      character: 'Alex',
      emotion: 'determined',
      excerpt: `Cleared Chapter ${chapterNumber} Tribunal & PANIC ATTACK.`,
      updatedAt: new Date().toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
    soundEngine.playConfirm();
    onSaveSlot(slot);
    setSavedToastSlot(slotKey);
    const id = window.setTimeout(() => setSavedToastSlot(null), 1600);
    timersRef.current.push(id);
  };

  // Tribunal Dialogue Backlog
  const dialogueBacklog = useMemo(() => {
    if (stagePhase === 'POST_RHYTHM_SCRIPT' || stagePhase === 'GRADE_VERDICT') {
      const preLines = preScript
        .filter((e): e is { kind: 'line'; line: ChapterLine } => e.kind === 'line')
        .map((e) => e.line);
      return [...preLines, ...postScript.slice(0, postIdx + 1)];
    }
    return preScript
      .slice(0, scriptIdx + 1)
      .filter((e): e is { kind: 'line'; line: ChapterLine } => e.kind === 'line')
      .map((e) => e.line);
  }, [stagePhase, preScript, postScript, scriptIdx, postIdx]);

  // ---------------- PANIC_FADE_BLACK (FADE TO BLACK + ~1s PAUSE BEFORE PANIC ATTACK) ----------------
  if (stagePhase === 'PANIC_FADE_BLACK') {
    return (
      <main className="fixed inset-0 z-50 bg-black">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: reducedMotion ? 0.16 : 0.55, ease: 'easeInOut' }}
          className="h-full w-full bg-black"
        />
      </main>
    );
  }

  // ---------------- UNIVERSAL ~3s FADE TO BLACK + ~3s PAUSE BEFORE GRADE ----------------
  if (stagePhase === 'SLOW_FADE_BLACK') {
    return (
      <main className="fixed inset-0 z-50 bg-black">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: reducedMotion ? 0.2 : 3.0, ease: 'easeInOut' }}
          className="h-full w-full bg-black"
        />
      </main>
    );
  }

  // ---------------- GRADE VERDICT SCREEN (TESTIMONIAL + BREAKDOWN + SAVE) ----------------
  if (stagePhase === 'GRADE_VERDICT') {
    const summaryItems = results.filter((r) => !r.id.startsWith('chatter_'));
    const correctCount = summaryItems.filter((r) => r.correct).length;
    const totalCount = Math.max(1, summaryItems.length);
    const missCount = summaryItems.filter((r) => !r.correct).length;
    const percent = Math.round((correctCount / totalCount) * 100);
    const totalPoints = results.reduce((acc, r) => acc + r.points, 0);
    const grade = computeLetterGrade(percent, chapterNumber);
    const challengerName = user?.displayName || 'Alex · Delegate';

    return (
      <main className="relative flex min-h-screen w-full flex-col justify-between overflow-x-hidden bg-[#0A0D14] text-slate-100">
        <StageBackdrop stage="tribunal" />
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[1] bg-gradient-to-br from-sky-950/60 via-slate-950/65 to-amber-950/35"
        />
        <div className="thh-grid-overlay pointer-events-none fixed inset-0 z-[2]" />

        <motion.div
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ duration: reducedMotion ? 0.15 : 0.85 }}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-40 bg-black"
        />

        <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-between px-4 py-6 sm:px-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-amber-500/40 pb-3">
            <div className="flex items-center gap-2.5">
              <Gavel className="h-4 w-4 text-amber-300" />
              <span className="font-mono text-xs font-extrabold tracking-widest text-amber-300 uppercase">
                CHAPTER {chapterNumber} VERDICT ·{' '}
                {chapterNumber === 2 ? 'SECOND' : 'FIRST'} LOGIC TRIBUNAL
              </span>
            </div>
            <span className="font-mono text-xs font-bold text-slate-300 uppercase">
              {difficulty} DIFFICULTY · PART 3 COMPLETE
            </span>
          </div>

          <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
            {/* Left Column: Breakdown Rows + Miss/Retry Card */}
            <div className="flex flex-col gap-3 lg:col-span-5">
              <div className="aa-notched-plate max-h-[340px] overflow-y-auto border-2 border-amber-500/60 bg-slate-950/92 p-2 text-white shadow-xl">
                {summaryItems.map((rec, idx) => (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playSelect();
                      setDetailsModalOpen(true);
                    }}
                    className="flex w-full items-center justify-between gap-3 border-b border-amber-500/20 px-3 py-2 text-left transition-colors last:border-b-0 hover:bg-amber-400/15"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="w-7 shrink-0 bg-gradient-to-r from-yellow-300 to-orange-500 py-0.5 text-center font-mono text-xs font-black text-slate-950">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate font-display text-xs font-bold uppercase text-amber-200">
                          {rec.section}
                        </div>
                        <div className="truncate font-mono text-[10px] text-slate-400">
                          {rec.title}
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-3">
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

              <div className="aa-notched-plate border-2 border-amber-500/60 bg-slate-950/92 px-5 py-4 text-white shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="font-mono text-sm font-bold tracking-widest text-amber-300 uppercase">
                    MISS
                  </span>
                  <span className="font-mono text-xl font-black tabular-nums text-rose-400">
                    {missCount > 0 ? `-${missCount}` : '0'}
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="font-mono text-sm font-bold tracking-widest text-amber-300 uppercase">
                    PANIC BONUS
                  </span>
                  <span className="font-mono text-lg font-black tabular-nums text-yellow-300">
                    +{panicScore}
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <span className="font-mono text-sm font-bold tracking-widest text-amber-300 uppercase">
                    RETRY
                  </span>
                  <span className="font-display text-lg font-black tracking-wider text-yellow-300 uppercase">
                    {failCount > 0
                      ? `${failCount}x FAILED`
                      : missCount === 0
                        ? 'PERFECT'
                        : 'NONE'}
                  </span>
                </div>
              </div>
            </div>

            {/* Right Column: Tilted Parchment Testimonial Certificate */}
            <div className="flex items-center justify-center lg:col-span-7">
              <motion.div
                initial={{ rotate: -6, scale: 0.9, opacity: 0 }}
                animate={{ rotate: -1.5, scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 200, damping: 20 }}
                className="relative w-full max-w-xl rounded-sm border-4 border-amber-600/55 bg-[#FAF4DE] p-7 text-slate-900 shadow-[0_24px_60px_rgba(0,0,0,0.65)] sm:p-9"
              >
                <div className="pointer-events-none absolute inset-2.5 border-2 border-amber-500/45" />
                <Award
                  aria-hidden="true"
                  className="pointer-events-none absolute right-8 bottom-8 h-36 w-36 text-amber-600/12"
                />

                <motion.div
                  initial={{ scale: 2.3, rotate: -22, opacity: 0 }}
                  animate={{ scale: 1, rotate: -10, opacity: 1 }}
                  transition={{ delay: 0.2, type: 'spring', stiffness: 260, damping: 18 }}
                  className={`inline-flex h-20 w-20 items-center justify-center border-4 font-serif-title text-5xl font-black shadow-md sm:h-24 sm:w-24 sm:text-6xl ${grade.stampClass}`}
                >
                  {grade.letter}
                </motion.div>

                <div className="-mt-10 pl-16 sm:pl-20">
                  <h1 className="font-serif-title text-3xl font-bold tracking-wide text-slate-900 sm:text-4xl">
                    Testimonial
                  </h1>
                  <div className="mt-1 font-mono text-xs font-bold tracking-wider text-slate-700 uppercase">
                    Chapter {chapterNumber} · Logic Tribunal &amp; PANIC ATTACK
                  </div>
                </div>

                <div className="mt-5 border-b border-amber-700/30 pb-2 text-right font-display text-lg font-extrabold italic text-slate-900">
                  {challengerName}
                </div>

                <div className="mt-4 space-y-2.5 font-serif-title text-base sm:text-lg">
                  <div className="flex items-baseline justify-between">
                    <span className="font-semibold text-slate-700">Final Results</span>
                    <span className="font-mono text-2xl font-black tabular-nums text-slate-950">
                      {correctCount} / {totalCount} ({totalPoints} pts)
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
                      {bestStreak}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="font-semibold text-slate-700">Times Failed</span>
                    <span className="font-mono text-xl font-bold tabular-nums text-slate-950">
                      {failCount}
                    </span>
                  </div>
                </div>

                <p className="mt-5 border-t border-amber-700/25 pt-3 text-sm font-medium text-slate-800">
                  {grade.note}
                </p>

                {/* Save Clear Slot Strip */}
                <div className="mt-4 border-t border-amber-700/25 pt-3">
                  <div className="mb-2 flex items-center gap-1.5 font-mono text-[11px] font-bold tracking-wider text-slate-700 uppercase">
                    <Save className="h-3.5 w-3.5 text-orange-700" />
                    Save Chapter {chapterNumber} Clear Progress
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(['1', '2', '3'] as const).map((slotKey) => {
                      const existing = storySaveSlots[slotKey];
                      const saved = savedToastSlot === slotKey;
                      return (
                        <button
                          key={slotKey}
                          type="button"
                          onClick={() => saveClearToSlot(slotKey)}
                          className={`aa-notched-sm border px-2.5 py-2 text-left text-xs transition-colors ${
                            saved
                              ? 'border-emerald-600 bg-emerald-600 text-white'
                              : 'border-amber-700/40 bg-white/80 text-slate-900 hover:border-orange-600'
                          }`}
                        >
                          <div className="flex items-center justify-between font-mono text-[10px] font-black">
                            <span>SLOT 0{slotKey}</span>
                            {saved && <Check className="h-3 w-3" />}
                          </div>
                          <div className="mt-0.5 truncate text-[11px] font-semibold opacity-80">
                            {existing ? existing.chapterTitle : 'Empty'}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-amber-500/35 pt-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onExitToStoryMenu}
                className="aa-notched-sm inline-flex items-center gap-1.5 border border-slate-600 bg-slate-900 px-4 py-2.5 font-display text-xs font-bold uppercase text-slate-200 hover:border-amber-300"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Story Mode Menu
              </button>
              <button
                type="button"
                onClick={onReturnToMainMenu}
                className="aa-notched-sm border border-slate-600 bg-slate-900 px-4 py-2.5 font-display text-xs font-bold uppercase text-slate-200 hover:border-amber-300"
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
                className="aa-notched-sm inline-flex items-center gap-1.5 border border-amber-400/65 bg-slate-900 px-4 py-2.5 font-display text-xs font-bold uppercase text-amber-200 hover:border-amber-300"
              >
                <FileText className="h-3.5 w-3.5" />
                Details
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playSelect();
                  if (onProceedPostTrial) {
                    onProceedPostTrial();
                  } else {
                    onExitToStoryMenu();
                  }
                }}
                className="aa-notched-sm inline-flex items-center gap-1.5 border border-yellow-200 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 px-6 py-2.5 font-display text-xs font-black tracking-wider text-slate-950 uppercase shadow-lg hover:brightness-105"
              >
                Proceed
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Full Per-Item Breakdown Modal */}
        {detailsModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.94, y: 18 }}
              animate={{ scale: 1, y: 0 }}
              className="aa-notched-plate max-h-[86vh] w-full max-w-3xl overflow-y-auto border-2 border-amber-400/70 bg-[#FAF6ED] p-6 text-slate-900 shadow-2xl dark:bg-[#140C08] dark:text-slate-100"
            >
              <div className="flex items-center justify-between border-b border-amber-500/35 pb-3">
                <h2 className="font-display text-lg font-extrabold uppercase">
                  Tribunal &amp; PANIC ATTACK Breakdown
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
                {summaryItems.map((rec, idx) => (
                  <div
                    key={rec.id}
                    className={`aa-notched-sm border p-4 text-sm ${
                      rec.correct
                        ? 'border-emerald-600/40 bg-emerald-500/10'
                        : 'border-rose-600/40 bg-rose-500/10'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-slate-700 dark:text-slate-200">
                        #{String(idx + 1).padStart(2, '0')} · {rec.section} · {rec.title}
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
                      {rec.statement}
                    </p>
                    <p className="mt-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                      Expected: {rec.expectedLabel}
                    </p>
                    {!rec.correct && (
                      <p className="mt-0.5 text-xs font-semibold text-rose-700 dark:text-rose-300">
                        Result: {rec.playerLabel}
                      </p>
                    )}
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                      {rec.explanation}
                    </p>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </main>
    );
  }

  // ---------------- PANIC ATTACK MINIGAME + BANNER + 1s READY + CLIMAX ----------------
  if (
    stagePhase === 'RHYTHM_BRIEFING' ||
    stagePhase === 'PANIC_ATTACK_BANNER' ||
    stagePhase === 'PANIC_ATTACK_READY' ||
    stagePhase === 'RHYTHM_PLAYING'
  ) {
    const maxRedProg =
      activeRedTargets.length > 0
        ? Math.max(...activeRedTargets.map((t) => t.progress))
        : 0;
    const isPanicLowTime =
      stagePhase === 'RHYTHM_PLAYING' &&
      panicFinalStage === 'none' &&
      maxRedProg >= 0.65;

    const leadSpec = activeRedTargets[0]?.spec;
    const speakerDisplayEmotion: CharacterEmotion =
      panicFinalStage === 'final_sad' || panicFinalStage === 'final_shatter'
        ? 'scared'
        : leadSpec?.speakerEmotion ?? 'angry';

    const topRuleText =
      leadSpec?.topPrompt ??
      (chapterNumber === 2
        ? 'SHOOT LOGICAL CONNECTIVES WITH LOGIC SHOOT!'
        : 'DESTROY FALSE PROPOSITIONS & NON-PROPOSITIONS!');

    return (
      <motion.main
        key={shakeTrigger}
        animate={
          shakeTrigger > 0
            ? { x: [0, -14, 14, -9, 9, -4, 0], y: [0, 5, -5, 2, 0] }
            : { x: 0, y: 0 }
        }
        transition={{ duration: 0.42 }}
        className="relative h-screen w-full overflow-hidden bg-[#04186B] text-white select-none"
      >
        {/* Inner PANIC ATTACK UI Wrapper — breaks apart as glass on final_shatter */}
        <div
          className={`relative h-full w-full overflow-hidden ${
            panicFinalStage === 'final_shatter' && !reducedMotion
              ? 'animate-ui-shatter'
              : ''
          }`}
        >
          <StageBackdrop stage="tribunal" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[1] bg-[#04186B]/78 mix-blend-multiply"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[2] bg-gradient-to-b from-[#04186B]/62 via-[#04186B]/34 to-[#020A33]/78"
          />

          <PanicRadialArenaBackdrop />

          {/* Low-Time Red Vignette Glow (no countdown timer shown) */}
          {isPanicLowTime && (
            <div
              aria-hidden="true"
              className="low-time-glow pointer-events-none absolute inset-0 z-[4]"
              style={{
                background:
                  'radial-gradient(circle at 50% 45%, rgba(220,38,38,0.16) 0%, rgba(185,28,28,0.62) 78%, rgba(127,29,29,0.85) 100%)',
              }}
            />
          )}

          {/* Continuous Linear Moving "PANIC ATTACK" Watermark */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-[44%] z-[5] -translate-y-1/2 overflow-hidden select-none opacity-30"
          >
            <div className="border-y border-cyan-300/45 py-1">
              <div className="trial-marquee-track font-display text-3xl font-black tracking-[0.26em] text-cyan-200 italic uppercase sm:text-4xl md:text-5xl">
                <span className="pr-10 whitespace-nowrap">
                  PANIC ATTACK · PANIC ATTACK · PANIC ATTACK · PANIC ATTACK ·
                </span>
                <span className="pr-10 whitespace-nowrap">
                  PANIC ATTACK · PANIC ATTACK · PANIC ATTACK · PANIC ATTACK ·
                </span>
              </div>
            </div>
          </div>

          {/* Progressive Screen Cracks on Red Hits */}
          <PanicScreenCracks count={redCracksCount} />

          {/* Local Burst Shatter Effect on Regular Red Target Hits */}
          {burstShatterImpact && panicFinalStage === 'none' && (
            <GlassShatterOverlay
              key={burstShatterImpact.id}
              impactX={burstShatterImpact.xPct}
              impactY={burstShatterImpact.yPct}
              reducedMotion={reducedMotion}
              zIndexClass="z-[35]"
            />
          )}

          {/* TOP HUD Overlay (Menu + Live Panic Score Left | Rule Center | Hearts Right) */}
          <header className="pointer-events-none absolute inset-x-0 top-0 z-30 flex w-full items-start justify-between gap-3 px-4 pt-3 sm:px-6 sm:pt-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playSelect();
                  setRhythmPaused(true);
                  setPanicMenuOpen(true);
                }}
                className="pointer-events-auto aa-notched-sm inline-flex shrink-0 items-center gap-1.5 border border-sky-400/55 bg-slate-950/90 px-4 py-2 font-display text-xs font-bold tracking-wide text-sky-100 uppercase shadow-lg transition-colors hover:border-amber-300 hover:text-amber-300 sm:text-sm"
              >
                <Pause className="h-3.5 w-3.5" />
                Menu
              </button>

              <div className="aa-notched-sm border border-amber-400/55 bg-slate-950/90 px-3 py-1.5 font-mono text-xs font-black tracking-wider text-yellow-300 uppercase shadow-md sm:text-sm">
                SCORE <span className="ml-1 tabular-nums text-white">{panicScore}</span>
              </div>
            </div>

            <div className="aa-notched-sm border border-sky-400/40 bg-slate-950/85 px-4 py-1.5 text-center font-display text-xs font-extrabold tracking-wide text-amber-200 uppercase shadow-md sm:text-sm md:text-base">
              {topRuleText}
            </div>

            <div
              aria-label={`Lives remaining: ${hp} of ${MAX_HEARTS}`}
              className="pointer-events-auto aa-notched-sm flex shrink-0 items-center gap-1.5 border border-slate-700 bg-slate-950/92 px-3 py-1.5 shadow-md"
            >
              {[1, 2, 3].map((unit) => (
                <div
                  key={unit}
                  ref={unit === 1 ? lastHeartRef : undefined}
                  className={`transition-transform duration-150 ${
                    unit <= hp ? 'scale-100' : 'scale-90 opacity-30'
                  }`}
                >
                  <PixelHeart empty={unit > hp} className="h-6 w-6 sm:h-7 sm:w-7" />
                </div>
              ))}
            </div>
          </header>

          {/* CENTER ARENA: Opponent Flush Bottom + Multi-Red & Yellow Emerging Statements */}
          <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
            {/* Status / Super Shooter Banner & +60 Yellow Toast */}
            <div className="absolute inset-x-0 top-16 z-30 flex flex-col items-center gap-1.5 sm:top-20">
              <AnimatePresence>
                {(superArmed || panicBanner) && panicFinalStage === 'none' && (
                  superArmed ? (
                    <motion.div
                      key="super-shooter-active"
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="aa-notched-sm border border-yellow-200 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 px-5 py-1.5 font-display text-xs font-black tracking-wider text-slate-950 uppercase shadow-[0_0_24px_rgba(250,204,21,0.75)] sm:text-sm"
                    >
                      SUPER SHOOTER ACTIVE (1 SHOT)
                    </motion.div>
                  ) : panicBanner ? (
                    <motion.div
                      key={panicBanner.text}
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className={`aa-notched-sm border px-4 py-1.5 font-display text-xs font-black tracking-wider uppercase shadow-lg sm:text-sm ${
                        panicBanner.tone === 'bad'
                          ? 'border-rose-300 bg-rose-700/95 text-white'
                          : panicBanner.tone === 'emerald'
                            ? 'border-emerald-200 bg-emerald-500 text-slate-950'
                            : 'border-yellow-200 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 text-slate-950'
                      }`}
                    >
                      {panicBanner.text}
                    </motion.div>
                  ) : null
                )}
              </AnimatePresence>

              <AnimatePresence>
                {yellowPointToast && panicFinalStage === 'none' && (
                  <motion.div
                    key={yellowPointToast.id}
                    initial={{ opacity: 0, y: 4, scale: 0.9 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="rounded border border-emerald-300 bg-emerald-500/95 px-3 py-0.5 font-mono text-xs font-black tracking-wider text-slate-950 shadow-md"
                  >
                    {yellowPointToast.text}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Opponent Sprite — Bottom Edge Flush to Screen Bottom */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex items-end justify-center">
              <CharacterSprite
                character={opponentCharacter}
                emotion={speakerDisplayEmotion}
                size="xl"
              />
            </div>

            {/* Simultaneous Yellow + Multiple Red Statements Radiating from Center */}
            {stagePhase === 'RHYTHM_PLAYING' && panicFinalStage === 'none' && (
              <div className="pointer-events-none absolute inset-0 z-20">
                {yellowBubbles.map((yb) => {
                  const pos = computeRadialCoords(
                    yb.angleDeg,
                    yb.radiusX,
                    yb.radiusY,
                    yb.progress
                  );
                  const shape = PANIC_BURST_SHAPES[yb.shapeIdx];
                  const isUrgent = yb.progress >= 0.72;
                  return (
                    <button
                      key={yb.uid}
                      type="button"
                      onClick={() => handleShootYellowBubble(yb.uid)}
                      style={{
                        left: `${pos.xPct}%`,
                        top: `${pos.yPct}%`,
                        opacity: Math.min(1, 0.35 + yb.progress * 1.4),
                        transform: `translate(-50%, -50%) scale(${pos.scale.toFixed(3)}) rotate(${shape.tiltDeg}deg)`,
                      }}
                      className="pointer-events-auto group absolute min-w-[165px] max-w-[240px] cursor-crosshair px-6 py-4 focus:outline-none"
                    >
                      <svg
                        viewBox="0 0 220 115"
                        preserveAspectRatio="none"
                        aria-hidden="true"
                        className={`absolute inset-0 h-full w-full drop-shadow-[0_6px_16px_rgba(0,0,0,0.7)] transition-transform duration-100 group-hover:scale-105 ${
                          isUrgent ? 'drop-shadow-[0_0_16px_rgba(250,204,21,0.95)]' : ''
                        }`}
                      >
                        <polygon
                          points={shape.outer}
                          fill="#FEF08A"
                          stroke={isUrgent ? '#F97316' : '#FACC15'}
                          strokeWidth="3"
                        />
                        <polygon
                          points={shape.inner}
                          fill="none"
                          stroke="rgba(255,255,255,0.65)"
                          strokeWidth="1.5"
                        />
                      </svg>
                      <span className="relative z-10 block text-center font-sans text-sm font-bold leading-snug text-slate-950 sm:text-base">
                        {yb.text}
                      </span>
                    </button>
                  );
                })}

                {activeRedTargets.map((rt) => {
                  const pos = computeRadialCoords(
                    rt.angleDeg,
                    rt.radiusX,
                    rt.radiusY,
                    rt.progress
                  );
                  const shape = PANIC_BURST_SHAPES[rt.shapeIdx];
                  return (
                    <button
                      key={rt.uid}
                      type="button"
                      onClick={() => handleShootRedTarget(rt.uid)}
                      style={{
                        left: `${pos.xPct}%`,
                        top: `${pos.yPct}%`,
                        opacity: Math.min(1, 0.45 + rt.progress * 1.4),
                        transform: `translate(-50%, -50%) scale(${(pos.scale * (superArmed ? 1.06 : 1)).toFixed(3)}) rotate(${shape.tiltDeg}deg)`,
                      }}
                      className="pointer-events-auto group absolute z-20 min-w-[230px] max-w-[330px] cursor-crosshair px-7 py-6 focus:outline-none sm:max-w-[370px]"
                    >
                      <svg
                        viewBox="0 0 220 115"
                        preserveAspectRatio="none"
                        aria-hidden="true"
                        className="absolute inset-0 h-full w-full drop-shadow-[0_12px_26px_rgba(0,0,0,0.82)] transition-transform duration-100 group-hover:scale-105"
                      >
                        <polygon
                          points={shape.outer}
                          fill={rt.fastZoom ? '#DC2626' : '#EF2321'}
                          stroke={superArmed ? '#FACC15' : '#FECACA'}
                          strokeWidth={superArmed ? '5' : '2.4'}
                        />
                        <polygon
                          points={shape.inner}
                          fill="none"
                          stroke={superArmed ? '#FEF08A' : 'rgba(255,255,255,0.4)'}
                          strokeWidth="1.5"
                        />
                      </svg>
                      <span className="relative z-10 block text-center font-sans text-base font-bold leading-snug text-white [text-shadow:0_1px_4px_rgba(0,0,0,0.9)] sm:text-xl">
                        {rt.spec.targetText}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* BOTTOM OVERLAY CORNERS: Opponent Nameplate & Reloadable LOGIC SHOOT! */}
          <footer className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex w-full items-end justify-between px-4 pb-3 sm:px-6 sm:pb-4">
            <div className="-skew-x-12 border-2 border-amber-300 bg-slate-950/95 px-5 py-1.5 shadow-xl">
              <span className="skew-x-12 inline-block font-display text-base font-black tracking-wide text-amber-300 uppercase sm:text-lg">
                {opponentName}
              </span>
            </div>

            <button
              type="button"
              onClick={handleToggleLogicShoot}
              className={`pointer-events-auto aa-notched-sm inline-flex items-center gap-2 border-2 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 px-5 py-2.5 font-display text-sm font-black tracking-wider text-slate-950 uppercase transition-all hover:brightness-105 sm:px-6 sm:py-3 sm:text-base ${
                superArmed
                  ? 'border-white ring-4 ring-yellow-300/80 shadow-[0_0_28px_rgba(250,204,21,0.95)]'
                  : 'border-yellow-200 shadow-[0_6px_18px_rgba(0,0,0,0.6)]'
              }`}
            >
              {superArmed ? (
                <Crosshair className="h-4 w-4 animate-pulse" />
              ) : (
                <Zap className="h-4 w-4" />
              )}
              {superArmed ? 'ARMED (1 SHOT)' : 'LOGIC SHOOT!'}
            </button>
          </footer>
        </div>

        {/* Damage & Climax Full-Screen Glass Shatter + White Light Burst (~3s Hold Before Dialogue) */}
        <AnimatePresence>
          {damageFlash && (
            <motion.div
              initial={{ opacity: 0.72 }}
              animate={{ opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.55 }}
              className="pointer-events-none fixed inset-0 z-40 bg-rose-600/55"
            />
          )}
          {emeraldBurst && (
            <motion.div
              initial={{ opacity: 0.85 }}
              animate={{ opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.75 }}
              className="pointer-events-none fixed inset-0 z-40 bg-emerald-300/45"
            />
          )}
        </AnimatePresence>

        {panicFinalStage === 'final_shatter' && (
          <>
            <div aria-hidden="true" className="pointer-events-auto fixed inset-0 z-40 bg-white/95" />
            <GlassShatterOverlay
              fullScreenShatter
              impactX={50}
              impactY={46}
              reducedMotion={reducedMotion}
              zIndexClass="z-50"
            />
          </>
        )}

        {/* PANIC ATTACK Cut-In Banner Animation */}
        <AnimatePresence>
          {stagePhase === 'PANIC_ATTACK_BANNER' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setStagePhase('PANIC_ATTACK_READY')}
              className="fixed inset-0 z-50 flex cursor-pointer items-center justify-center bg-slate-950/90 backdrop-blur-sm"
            >
              <motion.div
                initial={{ x: '-110%', skewX: -12 }}
                animate={{ x: '0%', skewX: -12 }}
                transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                className="flex w-full max-w-5xl items-center justify-center border-y-4 border-cyan-300 bg-gradient-to-r from-slate-950 via-blue-700 to-slate-950 px-6 py-8 text-center shadow-[0_0_65px_rgba(37,99,235,0.75)]"
              >
                <div className="skew-x-12">
                  <div className="font-mono text-xs font-bold tracking-[0.28em] text-cyan-200 uppercase">
                    {chapterNumber === 2 ? "MARCO'S BREAKDOWN" : "ROSE'S FINAL REBUTTAL"}
                  </div>
                  <h2 className="mt-1 font-display text-4xl font-black tracking-tight text-white italic uppercase sm:text-6xl">
                    PANIC ATTACK
                  </h2>
                  <div className="mt-2 inline-block bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 px-6 py-1 font-display text-lg font-black tracking-widest text-slate-950 uppercase sm:text-2xl">
                    GET READY!
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* PANIC ATTACK Briefing Modal */}
        {stagePhase === 'RHYTHM_BRIEFING' && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/86 p-4 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.94, y: 18 }}
              animate={{ scale: 1, y: 0 }}
              className="aa-notched-plate w-full max-w-lg border-2 border-amber-400/80 bg-[#071547] p-6 text-slate-100 shadow-[0_0_60px_rgba(37,99,235,0.45)] sm:p-7"
            >
              <div className="inline-flex items-center gap-2 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 px-3 py-1 font-mono text-xs font-black tracking-widest text-slate-950 uppercase">
                <Volume2 className="h-3.5 w-3.5" />
                PANIC ATTACK
              </div>
              <h2 className="mt-3 font-display text-2xl font-extrabold uppercase text-yellow-300">
                {chapterNumber === 2 ? "Break Marco's Breakdown" : "Break Rose's Rebuttal"}
              </h2>
              <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-slate-100">
                <li>
                  <strong className="text-yellow-300">Yellow Statements (+60 pts):</strong> Click (or press{' '}
                  <span className="font-mono font-bold text-yellow-300">Space</span>) to shoot chatter &amp; opposite statements emerging from the center.
                </li>
                <li>
                  <strong className="text-rose-300">Bright Red Statements:</strong> Click{' '}
                  <span className="bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 px-1.5 py-0.5 font-display text-xs font-black text-slate-950">
                    LOGIC SHOOT!
                  </span>{' '}
                  (or press <span className="font-mono font-bold text-amber-300">Enter / Shift</span>) before shooting each red target! Shooting a red statement without arming accelerates it toward you!
                </li>
              </ul>

              <div className="mt-6 flex justify-end">
                <button
                  type="button"
                  onClick={startPanicAttack}
                  className="aa-notched-sm border border-yellow-200 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 px-6 py-2.5 font-display text-xs font-black tracking-wider text-slate-950 uppercase shadow-lg hover:brightness-105"
                >
                  Start PANIC ATTACK
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {/* PANIC ATTACK MENU MODAL */}
        {panicMenuOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm">
            <div className="aa-notched-plate w-full max-w-sm border-2 border-amber-400/80 bg-[#071547] p-6 text-slate-100 shadow-2xl">
              <div className="flex items-center justify-between border-b border-blue-400/30 pb-3">
                <div className="flex items-center gap-2">
                  <Pause className="h-4 w-4 text-amber-300" />
                  <h2 className="font-display text-lg font-extrabold uppercase text-amber-300">
                    PANIC ATTACK Paused
                  </h2>
                </div>
                <button
                  type="button"
                  aria-label="Resume"
                  onClick={() => {
                    soundEngine.playBack();
                    setPanicMenuOpen(false);
                    setRhythmPaused(false);
                  }}
                  className="p-1 text-slate-300 hover:text-amber-300"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-4 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playSelect();
                    setPanicMenuOpen(false);
                    setRhythmPaused(false);
                  }}
                  className="aa-notched-sm inline-flex items-center justify-center gap-2 border border-yellow-200 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 px-4 py-2.5 font-display text-xs font-black text-slate-950 uppercase hover:brightness-105"
                >
                  <Play className="h-3.5 w-3.5" />
                  Resume
                </button>
                <button
                  type="button"
                  onClick={startPanicAttack}
                  className="aa-notched-sm inline-flex items-center justify-center gap-2 border border-blue-400/50 bg-[#040E38] px-4 py-2.5 font-display text-xs font-bold text-white uppercase hover:border-amber-300"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Restart PANIC ATTACK
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playBack();
                    setPanicMenuOpen(false);
                    setExitConfirmOpen(true);
                  }}
                  className="aa-notched-sm border border-rose-500/60 bg-rose-950/60 px-4 py-2.5 font-display text-xs font-bold text-rose-200 uppercase hover:bg-rose-900/70"
                >
                  Exit Trial
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Exit Trial Confirmation Modal */}
        {exitConfirmOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm">
            <div className="aa-notched-plate w-full max-w-md border-2 border-rose-500/70 bg-[#140B0E] p-6 text-slate-100 shadow-2xl">
              <h2 className="font-display text-lg font-extrabold uppercase text-amber-300">
                Leave Logic Tribunal?
              </h2>
              <p className="mt-2 text-sm text-slate-300">
                Leaving now will forfeit your Chapter {chapterNumber} Trial progress. Return to Story Mode Menu?
              </p>
              <div className="mt-5 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playBack();
                    setExitConfirmOpen(false);
                    setRhythmPaused(false);
                  }}
                  className="aa-notched-sm border border-slate-600 px-4 py-2 font-display text-xs font-bold uppercase text-slate-200"
                >
                  Keep Playing
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playBack();
                    setExitConfirmOpen(false);
                    onExitToStoryMenu();
                  }}
                  className="aa-notched-sm bg-rose-700 px-5 py-2 font-display text-xs font-extrabold uppercase text-white hover:bg-rose-600"
                >
                  Leave Trial
                </button>
              </div>
            </div>
          </div>
        )}

        {heartBreakStage !== null && (
          <HeartBreakOverlay
            stage={heartBreakStage}
            isEndless={false}
            anchorRect={heartAnchorRect}
            reducedMotion={reducedMotion}
            onChoiceYes={handleHeartChoiceYes}
            onChoiceNo={handleHeartChoiceNo}
          />
        )}
      </motion.main>
    );
  }

  // ---------------- TRIBUNAL SCRIPT & QUESTIONING PHASE + POST-SHOOTER DIALOGUE ----------------
  const rawText = activeQuestion ? activeQuestion.prompt : activeLine?.text ?? '';
  const visibleText = rawText.slice(0, revealedChars);
  const isTyping = revealedChars < rawText.length;
  const isNarration = activeLine?.speaker === 'Narration';
  const isAlexSpeaker =
    activeLine?.speaker === 'Alex' ||
    activeLine?.speaker === 'ALEX' ||
    isNarration ||
    questionFeedback === 'wrong_alex';
  const isWrongAlex = questionFeedback === 'wrong_alex';

  const stageCharacter: CharacterId | undefined = isWrongAlex
    ? 'Alex'
    : !activeLine?.hideSprite
      ? activeLine?.character
      : undefined;

  const stageEmotion: CharacterEmotion = isWrongAlex
    ? hp <= 1
      ? 'hurt_collapse'
      : 'hurt_chest'
    : activeLine?.emotion ?? 'normal';

  const showAlexRightBox =
    !isWrongAlex &&
    Boolean(activeLine?.isConversation) &&
    !activeLine?.hideSprite &&
    Boolean(stageCharacter) &&
    stageCharacter !== 'Alex';

  const isLowTime =
    Boolean(activeQuestion) &&
    questionFeedback === 'none' &&
    remainingSec > 0 &&
    remainingSec <= 10;

  return (
    <motion.main
      key={shakeTrigger}
      animate={
        shakeTrigger > 0
          ? { x: [0, -14, 14, -10, 10, -4, 0], y: [0, 5, -5, 2, 0] }
          : { x: 0, y: 0 }
      }
      transition={{ duration: 0.42 }}
      className="relative flex h-screen w-full flex-col justify-between overflow-hidden bg-slate-950 text-slate-100 select-none"
    >
      <StageBackdrop stage="tribunal" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-br from-sky-950/60 via-blue-950/48 to-slate-950/82"
      />
      <div className="thh-grid-overlay pointer-events-none absolute inset-0 z-[2]" />

      {/* Continuous Linear Scrolling "CLASS TRIAL" Watermark Behind Speaker */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-[44%] z-[3] -translate-y-1/2 overflow-hidden select-none opacity-25"
      >
        <div className="border-y border-amber-500/55 py-1">
          <div className="trial-marquee-track font-display text-3xl font-black tracking-[0.26em] text-amber-400 italic uppercase sm:text-4xl">
            <span className="pr-10 whitespace-nowrap">
              CLASS TRIAL · CLASS TRIAL · CLASS TRIAL · CLASS TRIAL ·
            </span>
            <span className="pr-10 whitespace-nowrap">
              CLASS TRIAL · CLASS TRIAL · CLASS TRIAL · CLASS TRIAL ·
            </span>
          </div>
        </div>
      </div>

      {/* Smooth Fade Out of White Light when transitioning from Final Break into Post-Rhythm dialogue */}
      {stagePhase === 'POST_RHYTHM_SCRIPT' && (
        <motion.div
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ duration: reducedMotion ? 0.2 : 0.9, ease: 'easeOut' }}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-40 bg-white"
        />
      )}

      {/* Low-Time Red Vignette & CRT Glow */}
      {(isLowTime || isWrongAlex) && (
        <div
          aria-hidden="true"
          className="low-time-glow pointer-events-none absolute inset-0 z-[4]"
          style={{
            background:
              'radial-gradient(circle at 50% 45%, rgba(220,38,38,0.14) 0%, rgba(185,28,28,0.58) 80%, rgba(127,29,29,0.82) 100%)',
          }}
        />
      )}

      {activeLine?.fx === 'crt_glow' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[3] bg-[radial-gradient(circle_at_45%_42%,rgba(16,185,129,0.24),transparent_62%)]"
        />
      )}

      <AnimatePresence>
        {damageFlash && (
          <motion.div
            initial={{ opacity: 0.72 }}
            animate={{ opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.58 }}
            className="pointer-events-none fixed inset-0 z-40 bg-rose-600/55"
          />
        )}
        {whiteFlashActive && (
          <motion.div
            initial={{ opacity: 0.9 }}
            animate={{ opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.42 }}
            className="pointer-events-none fixed inset-0 z-40 bg-white"
          />
        )}
      </AnimatePresence>

      {/* TOP HUD */}
      <header className="relative z-20 mx-auto flex w-full max-w-6xl shrink-0 flex-wrap items-start justify-between gap-3 px-4 pt-3 sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="-skew-x-12 border-2 border-sky-300/85 bg-slate-950/92 px-4 py-1.5 shadow-xl">
            <div className="skew-x-12 flex items-center gap-2.5">
              <span className="bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 px-2 py-0.5 font-mono text-[11px] font-black tracking-wider text-slate-950 uppercase">
                CHAPTER {chapterNumber}
              </span>
              <span className="font-display text-xs font-extrabold tracking-wide text-white uppercase sm:text-sm">
                {trialTitle.replace(`CHAPTER ${chapterNumber} — `, '')}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playSelect();
              setLogOpen(true);
            }}
            className="aa-notched-sm inline-flex items-center gap-1 border border-sky-400/50 bg-slate-950/88 px-3 py-1.5 font-display text-xs font-bold text-sky-200 uppercase hover:border-amber-300 hover:text-amber-300"
          >
            <ScrollText className="h-3.5 w-3.5" />
            Log
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playSelect();
              setExitConfirmOpen(true);
            }}
            className="aa-notched-sm inline-flex items-center gap-1 border border-slate-600 bg-slate-950/88 px-3 py-1.5 font-display text-xs font-bold text-slate-300 uppercase hover:border-rose-400 hover:text-rose-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Exit
          </button>
        </div>

        {/* Hearts + Question Countdown Timer */}
        <div className="flex flex-col items-end gap-1.5">
          <div className="flex items-center gap-3">
            <div
              aria-label={`Lives remaining: ${hp} of ${MAX_HEARTS}`}
              className="aa-notched-sm flex items-center gap-1.5 border border-slate-700 bg-slate-950/92 px-3 py-1.5 shadow-md"
            >
              {[1, 2, 3].map((unit) => (
                <div
                  key={unit}
                  ref={unit === 1 ? lastHeartRef : undefined}
                  className={unit <= hp ? 'scale-100' : 'scale-90 opacity-30'}
                >
                  <PixelHeart empty={unit > hp} className="h-6 w-7" />
                </div>
              ))}
            </div>

            {activeQuestion && (
              <span
                className={`min-w-[3.2rem] text-right font-mono text-lg font-extrabold tabular-nums ${
                  isLowTime || isWrongAlex ? 'text-rose-400' : 'text-amber-300'
                }`}
              >
                {remainingSec}s
              </span>
            )}
          </div>

          {activeQuestion && (
            <div className="h-3 w-56 overflow-hidden rounded-full border border-amber-400/50 bg-slate-950/95 p-0.5 sm:w-80">
              <div
                ref={progressBarRef}
                className={`h-full w-full origin-left rounded-full transition-colors will-change-transform ${
                  isLowTime || isWrongAlex
                    ? 'bg-gradient-to-r from-rose-600 to-red-700'
                    : 'bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500'
                }`}
              />
            </div>
          )}
        </div>
      </header>

      {/* CENTER STAGE: Waist-Anchored Sprite + Alex Side Inset + Slanted Question Options */}
      <div
        onClick={
          activeQuestion && questionFeedback === 'none'
            ? undefined
            : handleAdvanceDialogue
        }
        className={`relative z-10 mx-auto flex min-h-0 w-full max-w-6xl flex-1 justify-center px-4 sm:px-6 ${
          stageCharacter === 'AXIOM' ? 'items-center pb-4' : 'items-end'
        } ${activeQuestion && questionFeedback === 'none' ? '' : 'cursor-pointer'}`}
      >
        {stageCharacter && (
          <motion.div
            key={`trial-char-${stageCharacter}-${primaryCharAnimKey}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24 }}
            className={`pointer-events-none flex items-end justify-center ${
              stageCharacter === 'AXIOM' ? '' : '-mb-20 sm:-mb-24 md:-mb-28'
            } ${
              activeQuestion
                ? 'md:-translate-x-24'
                : showAlexRightBox
                  ? 'sm:-translate-x-10'
                  : ''
            }`}
          >
            <CharacterSprite
              character={stageCharacter}
              emotion={stageEmotion}
              size="xl"
            />
          </motion.div>
        )}

        {/* Alex Right Inset Portrait during Conversations */}
        <AnimatePresence>
          {showAlexRightBox && !activeQuestion && (
            <motion.div
              key="trial-alex-inset"
              initial={{ opacity: 0, x: 32 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 32 }}
              className="pointer-events-none absolute right-2 bottom-[-10px] z-20 sm:right-6 md:right-8"
            >
              <div className="relative h-[180px] w-[136px] -rotate-2 overflow-hidden border-[3px] border-sky-300/80 bg-gradient-to-b from-slate-900 via-sky-950 to-slate-950 shadow-[0_14px_34px_rgba(0,0,0,0.75)] sm:h-[245px] sm:w-[186px]">
                <div className="thh-grid-overlay pointer-events-none absolute inset-0 opacity-45" />
                <div className="absolute inset-x-0 top-0 z-10 h-1.5 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500" />
                <div className="relative z-10 flex h-full w-full items-start justify-center overflow-hidden pt-2">
                  <div className="origin-top scale-[1.3]">
                    <CharacterSprite
                      character="Alex"
                      emotion={activeLine?.alexEmotion ?? 'normal'}
                      size="lg"
                    />
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Right-Aligned Question Choice Plates */}
        {activeQuestion && (
          <div className="z-20 mb-3 flex w-full flex-col gap-2 md:absolute md:right-2 md:bottom-4 md:mb-0 md:w-[410px] lg:w-[465px]">
            {activeQuestion.options.map((opt, idx) => {
              const chosen = selectedChoice === idx;
              const revealing = questionFeedback !== 'none';
              const focused = !revealing && focusedChoiceIdx === idx;

              let btnCls =
                'border-slate-600 bg-slate-900/92 text-slate-100 hover:border-amber-300 hover:bg-gradient-to-r hover:from-yellow-300 hover:via-amber-400 hover:to-orange-500 hover:text-slate-950';
              if (focused) {
                btnCls =
                  'border-amber-300 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 text-slate-950 -translate-x-1 shadow-[0_6px_22px_rgba(245,158,11,0.4)]';
              }
              if (questionFeedback === 'correct') {
                if (chosen) {
                  btnCls = 'border-emerald-300 bg-emerald-600 text-white';
                } else {
                  btnCls = 'border-slate-800 bg-slate-950/60 text-slate-500';
                }
              } else if (questionFeedback === 'wrong_alex') {
                if (chosen) {
                  btnCls = 'border-rose-400 bg-rose-700 text-white';
                } else {
                  btnCls = 'border-slate-800 bg-slate-950/60 text-slate-500';
                }
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={revealing}
                  onMouseEnter={() => {
                    if (!revealing) setFocusedChoiceIdx(idx);
                  }}
                  onClick={() => handleSelectQuestionChoice(idx)}
                  className={`relative w-full -skew-x-6 border-2 px-4 py-2.5 text-left shadow-lg transition-all duration-150 ${btnCls}`}
                >
                  <div className="skew-x-6 flex items-center justify-between gap-3">
                    <span className="font-display text-sm font-bold leading-snug sm:text-[15px]">
                      {opt}
                    </span>
                    {questionFeedback === 'correct' && chosen && (
                      <span className="shrink-0 bg-slate-950/30 px-2 py-0.5 font-mono text-[10px] font-black uppercase">
                        CORRECT
                      </span>
                    )}
                    {questionFeedback === 'wrong_alex' && chosen && (
                      <span className="shrink-0 bg-slate-950/30 px-2 py-0.5 font-mono text-[10px] font-black uppercase">
                        WRONG
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* BOTTOM DIALOGUE BOX */}
      <footer className="relative z-30 w-full shrink-0 px-3 pt-1 pb-3 sm:px-6 sm:pb-4">
        <div className="mx-auto max-w-5xl">
          <div className="flex items-end justify-between pl-2 sm:pl-4">
            <div
              className={`-skew-x-12 border-2 border-b-0 px-5 py-1 shadow-md ${
                isWrongAlex
                  ? 'border-rose-300 bg-rose-600 text-white'
                  : activeLine?.speaker === 'AXIOM'
                    ? 'border-emerald-300 bg-emerald-500 text-slate-950'
                    : isAlexSpeaker
                      ? 'border-yellow-200 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 text-slate-950'
                      : 'border-amber-300 bg-slate-950 text-amber-300'
              }`}
            >
              <span className="skew-x-12 inline-block font-display text-sm font-black tracking-wide uppercase sm:text-base">
                {isWrongAlex || isAlexSpeaker ? 'ALEX' : activeLine?.speaker ?? 'ALEX'}
              </span>
            </div>
          </div>

          <div
            onClick={
              activeQuestion && questionFeedback === 'none'
                ? () => {
                    if (isTyping) {
                      setRevealState({ itemId: activeItemId, count: rawText.length });
                    }
                  }
                : handleAdvanceDialogue
            }
            className="relative cursor-pointer overflow-hidden border-2 border-amber-400/75 bg-[#0B0E14]/92 px-5 py-4 shadow-[0_-8px_32px_rgba(0,0,0,0.5)] backdrop-blur-md sm:px-7 sm:py-5"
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
              className={`min-h-[3.3rem] pr-9 pl-2 text-base font-medium leading-relaxed sm:text-lg md:text-xl ${
                isNarration && !isWrongAlex ? 'italic text-slate-200' : 'text-slate-50'
              }`}
            >
              {isWrongAlex
                ? selectedChoice === -1
                  ? 'Oh no, I ran out of time!'
                  : "No! That's not it!"
                : visibleText}
            </p>

            {(!activeQuestion || questionFeedback === 'none') &&
              !isTyping &&
              !activeQuestion && (
                <motion.div
                  aria-hidden="true"
                  animate={
                    reducedMotion
                      ? { opacity: 1 }
                      : { x: [0, 4, 0], opacity: [0.75, 1, 0.75] }
                  }
                  transition={{ repeat: Infinity, duration: 0.95 }}
                  className="pointer-events-none absolute right-5 bottom-3 text-amber-300"
                >
                  <ChevronsRight className="h-5 w-5 stroke-[2.75]" />
                </motion.div>
              )}
          </div>
        </div>
      </footer>

      {/* CLASS TRIAL BEGIN! Banner */}
      <AnimatePresence>
        {stagePhase === 'INTRO_BANNER' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setStagePhase('TRIBUNAL_SCRIPT')}
            className="fixed inset-0 z-50 flex cursor-pointer items-center justify-center bg-slate-950/92 backdrop-blur-sm"
          >
            <motion.div
              initial={{ x: '-110%', skewX: -12 }}
              animate={{ x: '0%', skewX: -12 }}
              transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
              className="flex w-full max-w-5xl items-center justify-center border-y-4 border-amber-300 bg-gradient-to-r from-slate-950 via-orange-700 to-slate-950 px-6 py-8 text-center shadow-[0_0_60px_rgba(249,115,22,0.6)]"
            >
              <div className="skew-x-12">
                <div className="font-mono text-xs font-bold tracking-[0.28em] text-amber-300 uppercase">
                  CHAPTER {chapterNumber} — PART 3
                </div>
                <h2 className="mt-1 font-display text-4xl font-black tracking-tight text-white italic uppercase sm:text-6xl">
                  CLASS TRIAL
                </h2>
                <div className="mt-2 inline-block bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 px-6 py-1 font-display text-xl font-black tracking-widest text-slate-950 uppercase sm:text-3xl">
                  BEGIN!
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* TRIAL ENDED! Banner before Universal 3s Fade to Black + 3s Pause */}
      <AnimatePresence>
        {stagePhase === 'TRIAL_ENDED_BANNER' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setStagePhase('SLOW_FADE_BLACK')}
            className="fixed inset-0 z-50 flex cursor-pointer items-center justify-center bg-slate-950/92 backdrop-blur-sm"
          >
            <motion.div
              initial={{ x: '110%', skewX: -12 }}
              animate={{ x: '0%', skewX: -12 }}
              transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
              className="flex w-full max-w-5xl items-center justify-center border-y-4 border-yellow-300 bg-gradient-to-r from-slate-950 via-amber-600 to-orange-700 px-6 py-8 text-center shadow-[0_0_65px_rgba(245,158,11,0.6)]"
            >
              <div className="skew-x-12">
                <div className="font-mono text-xs font-bold tracking-[0.28em] text-yellow-200 uppercase">
                  CHAPTER {chapterNumber} — PART 3 COMPLETE
                </div>
                <h2 className="mt-1 font-display text-4xl font-black tracking-tight text-white italic uppercase sm:text-6xl">
                  TRIAL ENDED!
                </h2>
                <div className="mt-2 inline-block bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 px-6 py-1 font-display text-lg font-black tracking-widest text-slate-950 uppercase sm:text-2xl">
                  DELIVERING VERDICT...
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dialogue Log Modal */}
      {logOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm">
          <div className="aa-notched-plate flex max-h-[82vh] w-full max-w-2xl flex-col overflow-hidden border-2 border-amber-400/80 bg-[#140C08] text-slate-100 shadow-2xl">
            <div className="flex items-center justify-between border-b border-amber-500/35 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 px-6 py-3 text-slate-950">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4" />
                <h2 className="font-display text-base font-black uppercase">
                  Tribunal Log
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close Log"
                onClick={() => {
                  soundEngine.playBack();
                  setLogOpen(false);
                }}
                className="rounded p-1 hover:bg-black/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 space-y-2.5 overflow-y-auto p-5">
              {dialogueBacklog.map((entry) => {
                const narr = entry.speaker === 'Narration';
                return (
                  <div
                    key={entry.id}
                    className="rounded-lg border border-slate-800 bg-slate-950/75 px-4 py-3"
                  >
                    <div
                      className={`mb-1 font-display text-xs font-black tracking-wider uppercase ${
                        entry.speaker === 'AXIOM' ? 'text-emerald-400' : 'text-amber-300'
                      }`}
                    >
                      {narr || entry.speaker === 'Alex' || entry.speaker === 'ALEX'
                        ? 'ALEX'
                        : entry.speaker}
                    </div>
                    <p
                      className={`text-sm leading-relaxed ${
                        narr ? 'italic text-slate-300' : 'text-slate-200'
                      }`}
                    >
                      {entry.text}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Exit Confirmation Modal */}
      {exitConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm">
          <div className="aa-notched-plate w-full max-w-md border-2 border-rose-500/70 bg-[#140B0E] p-6 text-slate-100 shadow-2xl">
            <h2 className="font-display text-lg font-extrabold uppercase text-amber-300">
              Exit Logic Tribunal?
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              Return to Story Mode menu? Unsaved progress in the trial will be lost.
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playBack();
                  setExitConfirmOpen(false);
                }}
                className="aa-notched-sm border border-slate-600 px-4 py-2 font-display text-xs font-bold uppercase text-slate-200"
              >
                Keep Playing
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playBack();
                  setExitConfirmOpen(false);
                  onExitToStoryMenu();
                }}
                className="aa-notched-sm bg-rose-700 px-5 py-2 font-display text-xs font-extrabold uppercase text-white hover:bg-rose-600"
              >
                Exit Trial
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Heart Break Overlay */}
      {heartBreakStage !== null && (
        <HeartBreakOverlay
          stage={heartBreakStage}
          isEndless={false}
          anchorRect={heartAnchorRect}
          reducedMotion={reducedMotion}
          onChoiceYes={handleHeartChoiceYes}
          onChoiceNo={handleHeartChoiceNo}
        />
      )}
    </motion.main>
  );
}
