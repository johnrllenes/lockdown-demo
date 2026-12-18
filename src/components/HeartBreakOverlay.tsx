import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { soundEngine } from '../lib/audio';
import { GlassShatterOverlay } from './GlassShatterOverlay';
import { PixelHeart } from './PixelHeart';

export type HeartBreakStage =
  | 'ISOLATE_BLACK'
  | 'SHATTERING'
  | 'MOVING_CENTER'
  | 'PROMPT_RETRY'
  | 'REPAIRING'
  | 'REFILLING'
  | 'FADING_TO_TITLE';

export interface HeartAnchorRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface HeartBreakOverlayProps {
  stage: HeartBreakStage;
  isEndless: boolean;
  anchorRect: HeartAnchorRect | null;
  reducedMotion?: boolean;
  onChoiceYes: () => void;
  onChoiceNo: () => void;
}

const FAIL_LINES = [
  "I... I couldn't do it.",
  "They're all judging my failure.",
  "I can't prove anything at all!",
  'This must be the end for me.',
];

export function HeartBreakOverlay({
  stage,
  isEndless,
  anchorRect,
  reducedMotion = false,
  onChoiceYes,
  onChoiceNo,
}: HeartBreakOverlayProps) {
  const [selectedChoice, setSelectedChoice] = useState<'yes' | 'no'>('yes');
  const [repairFlash, setRepairFlash] = useState(false);
  const [heartSubPhase, setHeartSubPhase] = useState<'broken' | 'fusing' | 'returning'>('broken');

  // Sequenced PROMPT_RETRY presentation:
  // 1) Fade in alex_fail_bc6ea061.jpeg first
  // 2) Pause, then typewrite each failure line letter-by-letter dramatically
  // 3) Reveal Try again? [Yes] No choices once typing completes
  const [imgVisible, setImgVisible] = useState(false);
  const [typedLineIdx, setTypedLineIdx] = useState(0);
  const [typedCharCount, setTypedCharCount] = useState(0);
  const [typingDone, setTypingDone] = useState(false);

  const centerSlotRef = useRef<HTMLDivElement | null>(null);
  const [centerCoords, setCenterCoords] = useState<{ cx: number; cy: number }>({
    cx: typeof window !== 'undefined' ? window.innerWidth / 2 : 640,
    cy: typeof window !== 'undefined' ? window.innerHeight * 0.56 : 420,
  });

  const measureCenterSlot = useCallback(() => {
    if (!centerSlotRef.current) return;
    const rect = centerSlotRef.current.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      setCenterCoords({
        cx: rect.left + rect.width / 2,
        cy: rect.top + rect.height / 2,
      });
    }
  }, []);

  useLayoutEffect(() => {
    measureCenterSlot();
    window.addEventListener('resize', measureCenterSlot);
    return () => window.removeEventListener('resize', measureCenterSlot);
  }, [measureCenterSlot, stage]);

  // Sequence image fade -> line-by-line dramatic typewriter -> choices
  useEffect(() => {
    if (stage !== 'PROMPT_RETRY') {
      if (stage !== 'FADING_TO_TITLE') {
        setImgVisible(false);
        setTypedLineIdx(0);
        setTypedCharCount(0);
        setTypingDone(false);
      }
      return;
    }

    setSelectedChoice('yes');
    setHeartSubPhase('broken');
    setRepairFlash(false);

    if (reducedMotion) {
      setImgVisible(true);
      setTypedLineIdx(FAIL_LINES.length);
      setTypedCharCount(0);
      setTypingDone(true);
      return;
    }

    setImgVisible(true);
    setTypedLineIdx(0);
    setTypedCharCount(0);
    setTypingDone(false);

    let cancelled = false;
    let timerId: number | null = null;
    let lineIdx = 0;
    let charIdx = 0;

    const step = () => {
      if (cancelled) return;
      const line = FAIL_LINES[lineIdx];
      if (!line) {
        setTypedLineIdx(FAIL_LINES.length);
        setTypingDone(true);
        return;
      }

      charIdx += 1;
      setTypedLineIdx(lineIdx);
      setTypedCharCount(charIdx);

      const ch = line[charIdx - 1];
      if (ch && ch !== ' ' && charIdx % 2 === 1) {
        soundEngine.playDialogueBlip(280);
      }

      if (charIdx >= line.length) {
        lineIdx += 1;
        charIdx = 0;
        if (lineIdx >= FAIL_LINES.length) {
          timerId = window.setTimeout(() => {
            if (!cancelled) {
              setTypedLineIdx(FAIL_LINES.length);
              setTypingDone(true);
            }
          }, 360);
        } else {
          timerId = window.setTimeout(step, 340);
        }
      } else {
        const delay = ch === '.' || ch === '!' ? 85 : 44;
        timerId = window.setTimeout(step, delay);
      }
    };

    // Pause cleanly while alex_fail_bc6ea061.jpeg fades in first
    timerId = window.setTimeout(step, 620);

    return () => {
      cancelled = true;
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, [stage, reducedMotion]);

  useEffect(() => {
    if (stage === 'REPAIRING') {
      setHeartSubPhase('fusing');
      setRepairFlash(true);
      const t1 = window.setTimeout(() => {
        setRepairFlash(false);
      }, 360);
      const t2 = window.setTimeout(() => {
        setHeartSubPhase('returning');
      }, reducedMotion ? 160 : 480);
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
      };
    }
  }, [stage, reducedMotion]);

  const finishTypingEarly = useCallback(() => {
    setTypedLineIdx(FAIL_LINES.length);
    setTypedCharCount(0);
    setTypingDone(true);
  }, []);

  // Keyboard navigation during "Try again? [Yes] No"
  useEffect(() => {
    if (stage !== 'PROMPT_RETRY') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      if (!typingDone) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          finishTypingEarly();
        }
        return;
      }
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        soundEngine.playMenuHover();
        setSelectedChoice('yes');
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        soundEngine.playMenuHover();
        setSelectedChoice('no');
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (selectedChoice === 'yes') {
          onChoiceYes();
        } else {
          onChoiceNo();
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        setSelectedChoice('no');
        onChoiceNo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stage, typingDone, selectedChoice, finishTypingEarly, onChoiceYes, onChoiceNo]);

  const fallbackX = typeof window !== 'undefined' ? window.innerWidth - 180 : 900;
  const fallbackY = 42;
  const startCx = anchorRect ? anchorRect.left + anchorRect.width / 2 : fallbackX;
  const startCy = anchorRect ? anchorRect.top + anchorRect.height / 2 : fallbackY;
  const baseWidth = anchorRect?.width && anchorRect.width > 0 ? anchorRect.width : 32;
  const baseHeight = anchorRect?.height && anchorRect.height > 0 ? anchorRect.height : 28;

  const impactXPct =
    typeof window !== 'undefined' && window.innerWidth > 0
      ? Math.max(4, Math.min(96, (startCx / window.innerWidth) * 100))
      : 86;
  const impactYPct =
    typeof window !== 'undefined' && window.innerHeight > 0
      ? Math.max(4, Math.min(96, (startCy / window.innerHeight) * 100))
      : 8;

  const atCenter =
    !isEndless &&
    (stage === 'MOVING_CENTER' ||
      stage === 'PROMPT_RETRY' ||
      stage === 'FADING_TO_TITLE' ||
      (stage === 'REPAIRING' && heartSubPhase === 'fusing'));

  const targetCx = atCenter ? centerCoords.cx : startCx;
  const targetCy = atCenter ? centerCoords.cy : startCy;
  const targetScale = atCenter ? 1.65 : 1;

  const isHeartBroken =
    stage === 'SHATTERING' ||
    stage === 'MOVING_CENTER' ||
    stage === 'PROMPT_RETRY' ||
    stage === 'FADING_TO_TITLE';

  const showPromptUi = !isEndless && stage === 'PROMPT_RETRY';
  const isFadingOut = stage === 'FADING_TO_TITLE';
  const hideHeartOpacity =
    stage === 'FADING_TO_TITLE' || stage === 'REFILLING' ? 0 : 1;
  const backdropOpacity = stage === 'REFILLING' ? 0 : 1;

  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={{ opacity: backdropOpacity }}
      transition={{ duration: reducedMotion ? 0.16 : 0.42, ease: 'easeOut' }}
      onClick={() => {
        if (stage === 'PROMPT_RETRY' && !typingDone) {
          finishTypingEarly();
        }
      }}
      className="fixed inset-0 z-[60] flex flex-col items-center justify-center overflow-hidden bg-black px-4 py-6 text-white select-none"
    >
      {/* Center Reference Layout (Exact UI from reference image) */}
      <div className="flex w-full max-w-3xl flex-col items-center text-center">
        {/* alex_fail_bc6ea061.jpeg Illustration Fades In First Above the Heart */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: showPromptUi && imgVisible ? 1 : 0 }}
          transition={{
            duration: reducedMotion ? 0.18 : isFadingOut ? 0.85 : 0.58,
            ease: 'easeOut',
          }}
          className={showPromptUi ? 'pointer-events-auto' : 'pointer-events-none'}
        >
          <img
            src="/assets/aistudio/alex_fail_bc6ea061.jpeg"
            alt="Alex fallen on the courtroom floor"
            className="mx-auto max-h-[38vh] w-auto max-w-[90vw] object-contain shadow-[0_0_40px_rgba(0,0,0,0.9)] sm:max-h-[43vh]"
          />
        </motion.div>

        {/* Dedicated Reserved Center Slot Where the Broken Heart Docks */}
        <div
          ref={centerSlotRef}
          aria-hidden="true"
          className="my-5 h-12 w-14 shrink-0 sm:my-6"
        />

        {/* Monospace Undertale-Style Failure Monologue & Try Again Prompt */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: showPromptUi ? 1 : 0 }}
          transition={{
            duration: reducedMotion ? 0.18 : isFadingOut ? 0.85 : 0.35,
          }}
          className={`space-y-5 font-mono ${
            showPromptUi ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
        >
          <div className="min-h-[6.5rem] space-y-1 text-sm leading-relaxed tracking-wide text-white sm:text-base">
            {FAIL_LINES.map((line, idx) => {
              const visible =
                idx < typedLineIdx
                  ? line
                  : idx === typedLineIdx
                    ? line.slice(0, typedCharCount)
                    : '';
              return (
                <p key={idx} className="min-h-[1.5em]">
                  {visible}
                </p>
              );
            })}
          </div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: showPromptUi && typingDone ? 1 : 0 }}
            transition={{ duration: reducedMotion ? 0.14 : isFadingOut ? 0.75 : 0.35 }}
            className={`flex flex-wrap items-center justify-center gap-4 pt-1 text-base sm:text-lg ${
              typingDone ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
          >
            <span className="font-bold text-white">Try again?</span>

            <button
              type="button"
              disabled={!typingDone || isFadingOut}
              onMouseEnter={() => {
                if (selectedChoice !== 'yes') {
                  soundEngine.playMenuHover();
                  setSelectedChoice('yes');
                }
              }}
              onClick={onChoiceYes}
              className={`cursor-pointer px-2 py-1 font-bold transition-colors focus-visible:outline-2 focus-visible:outline-amber-300 ${
                selectedChoice === 'yes'
                  ? 'text-yellow-300'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {selectedChoice === 'yes' ? '[Yes]' : 'Yes'}
            </button>

            <button
              type="button"
              disabled={!typingDone || isFadingOut}
              onMouseEnter={() => {
                if (selectedChoice !== 'no') {
                  soundEngine.playMenuHover();
                  setSelectedChoice('no');
                }
              }}
              onClick={onChoiceNo}
              className={`cursor-pointer px-2 py-1 font-bold transition-colors focus-visible:outline-2 focus-visible:outline-amber-300 ${
                selectedChoice === 'no'
                  ? 'text-yellow-300'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {selectedChoice === 'no' ? '[No]' : 'No'}
            </button>
          </motion.div>
        </motion.div>
      </div>

      {/* Isolated Moving/Breaking/Repairing Last Heart */}
      <motion.div
        initial={{
          left: startCx,
          top: startCy,
          scale: 1,
          x: '-50%',
          y: '-50%',
          opacity: 1,
        }}
        animate={{
          left: targetCx,
          top: targetCy,
          scale: targetScale,
          x:
            stage === 'SHATTERING'
              ? ['-50%', '-56%', '-44%', '-54%', '-48%', '-50%']
              : '-50%',
          y:
            stage === 'SHATTERING'
              ? ['-50%', '-54%', '-46%', '-52%', '-50%']
              : '-50%',
          opacity: hideHeartOpacity,
        }}
        transition={{
          left: { duration: reducedMotion ? 0.18 : 0.55, ease: [0.16, 1, 0.3, 1] },
          top: { duration: reducedMotion ? 0.18 : 0.55, ease: [0.16, 1, 0.3, 1] },
          scale: { duration: reducedMotion ? 0.18 : 0.5, ease: [0.16, 1, 0.3, 1] },
          x: { duration: 0.24 },
          y: { duration: 0.24 },
          opacity: { duration: stage === 'FADING_TO_TITLE' ? 0.85 : 0.28 },
        }}
        style={{ width: baseWidth, height: baseHeight }}
        className="pointer-events-none fixed z-[70] flex items-center justify-center"
      >
        {/* Warm Fusion Halo When Heart Repairs Itself */}
        {repairFlash && (
          <motion.div
            initial={{ scale: 0.4, opacity: 0.95 }}
            animate={{ scale: 2.8, opacity: 0 }}
            transition={{ duration: 0.42, ease: 'easeOut' }}
            className="absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.95)_0%,rgba(253,224,71,0.75)_45%,transparent_75%)]"
          />
        )}

        <PixelHeart
          broken={isHeartBroken}
          className="h-full w-full drop-shadow-[0_0_12px_rgba(239,26,26,0.7)]"
        />
      </motion.div>

      {/* Bright White Restoration Flash When Heart Reaches Top-Right & Refills */}
      {stage === 'REFILLING' && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.96, 0] }}
          transition={{ duration: reducedMotion ? 0.2 : 0.48, ease: 'easeOut' }}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[80] bg-white"
        />
      )}

      {/* Glass Shatter Explosion Centered on the Breaking Last Heart */}
      {stage === 'SHATTERING' && (
        <GlassShatterOverlay
          impactX={impactXPct}
          impactY={impactYPct}
          reducedMotion={reducedMotion}
          zIndexClass="z-[75]"
        />
      )}
    </motion.div>
  );
}
