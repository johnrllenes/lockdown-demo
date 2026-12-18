import { motion } from 'motion/react';
import {
  BookOpen,
  Compass,
  Gavel,
  HelpCircle,
  LayoutGrid,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { soundEngine } from '../lib/audio';

export type HelpContextId =
  | 'title'
  | 'menu'
  | 'story'
  | 'lessons'
  | 'board'
  | 'trial_setup'
  | 'trial_active'
  | 'trial_summary'
  | 'options';

interface HelpGuideEntry {
  id: HelpContextId;
  screenTitle: string;
  icon: typeof Compass;
  whatToDo: string[];
  controls: { keys: string; action: string }[];
}

const HELP_GUIDES: HelpGuideEntry[] = [
  {
    id: 'title',
    screenTitle: 'Title Screen',
    icon: Compass,
    whatToDo: [
      'Click anywhere on the screen or press any key to fire into the Main Menu.',
    ],
    controls: [
      { keys: 'Any Key / Click', action: 'Enter Main Menu' },
      { keys: 'F1', action: 'Open or close Help' },
    ],
  },
  {
    id: 'menu',
    screenTitle: 'Main Menu',
    icon: Compass,
    whatToDo: [
      'Choose Story Mode to start Chapter 0: Hello, World or open saved games.',
      'Open Review Lessons to read the 6 Logic Notebook modules and earn green checkmarks on Warm-Up checks.',
      'Launch Logic Board to build sticky-note propositions, bend colored yarn connectives, and inspect truth tables.',
      'Enter Practice Trials to test your logic skills in Classic or Endless courtroom trials.',
      'Open Options to configure Theme, Color filters, Text Speed, Audio, and Save backups.',
    ],
    controls: [
      { keys: '↑ / ↓', action: 'Highlight menu option' },
      { keys: 'Enter / Space', action: 'Open selected screen' },
      { keys: 'Esc', action: 'Return to Title Screen' },
      { keys: 'F1', action: 'Toggle Help' },
    ],
  },
  {
    id: 'lessons',
    screenTitle: 'Review Lessons',
    icon: BookOpen,
    whatToDo: [
      'Use the colored sticky-note tabs along the top of the notebook to switch between the 6 General Mathematics logic modules.',
      'Flip through the pages of each module: Core Concepts, Truth Tables, Everyday Worked Examples, and Warm-Up Check.',
      'Warm-Up answers lock in once chosen. Click "New Question Set" for fresh questions, and score 3/3 to complete a chapter.',
      'Click Evaluator in the top-right to toggle p and q truth values live.',
    ],
    controls: [
      { keys: '← / →', action: 'Flip to previous or next page' },
      { keys: '[ / ]', action: 'Switch between module tabs' },
      { keys: 'P / Q', action: 'Toggle p or q inside Quick Evaluator' },
      { keys: 'Esc', action: 'Close Evaluator or return to Main Menu' },
    ],
  },
  {
    id: 'board',
    screenTitle: 'Logic Board',
    icon: LayoutGrid,
    whatToDo: [
      'Pin & Edit Notes: Click "Add Proposition" to pin a claim (you can also type ~p or ~q for negation), drag notes around the corkboard, click T/F badges to flip truth values, or click ¬ to negate/restore positive.',
      'Wire & Bend Yarn Strings: Select ¬, ∧, ∨, →, or ↔ and click notes to connect them. Drag a string’s center puck to bend it, or click × to remove it.',
      'Truth Table & Validity: Open the bottom Truth Table drawer to inspect variables, negated columns (like ¬q / ~q), direct formulas, and whether the board is Logically Valid when all premises are True.',
    ],
    controls: [
      { keys: 'Arrow Keys', action: 'Move selected sticky note (Shift for fine steps)' },
      { keys: 'T', action: 'Flip True / False on selected note' },
      { keys: 'Del / Backspace', action: 'Remove selected note' },
      { keys: 'Esc', action: 'Cancel wiring tool, deselect note, or return' },
    ],
  },
  {
    id: 'trial_active',
    screenTitle: 'Practice Trials',
    icon: Gavel,
    whatToDo: [
      'Setup: Pick a Logic Topic (including Rules of Inference & Replacement), Difficulty, and Mode (Classic gives 3 hearts; Endless ends on your first miss).',
      'Courtroom: Read the testimony carefully before the live timer bar empties, then pick the logically accurate response.',
      'Verdict: Inspect your Testimonial grade (A–F) and click Details for full question-by-question explanations.',
    ],
    controls: [
      { keys: '↑ / ↓', action: 'Move focus between choices or topics' },
      { keys: '1 – 4', action: 'Instantly select answer choice 1 to 4' },
      { keys: 'Enter / Space', action: 'Confirm selection or advance dialogue' },
      { keys: 'Esc', action: 'Open exit confirmation or return' },
    ],
  },
  {
    id: 'story',
    screenTitle: 'Story Mode & Logic Tribunal',
    icon: Sparkles,
    whatToDo: [
      'Dialogue & Difficulty: Choose Easy, Normal, or Hard before starting a New Game. Click the dialogue box or press Enter / Space / → to advance lines, press S to toggle Skip, or open Menu for Log, Save, Options, and Exit.',
      'Story Notebook (Lesson 1): Read every page of Module 1 inside Story Mode to unlock Continue Story (press Esc anytime to open Story Menu).',
      'Chapter 1 Logic Tribunal: Answer courtroom questions before the timer runs out. Missing a question rewinds to the preceding discussion so you can retry with your remaining hearts.',
      'PANIC ATTACK: Shoot incoming yellow chatter statements emerging from the center before they reach you (Click / Space). When bright-red FALSE propositions or non-propositions emerge, click LOGIC SHOOT! (or Enter / Shift) to arm Super Shooter and shatter them!',
    ],
    controls: [
      { keys: 'Enter / Space', action: 'Advance dialogue, arm Logic Shoot, or fire' },
      { keys: '1 – 4 / ↑ ↓', action: 'Answer Tribunal questions' },
      { keys: 'Shift / E', action: 'Toggle LOGIC SHOOT! Super Shooter' },
      { keys: 'S / Esc', action: 'Toggle Skip or open Story Menu / Pause' },
    ],
  },
  {
    id: 'options',
    screenTitle: 'Options',
    icon: SlidersHorizontal,
    whatToDo: [
      'Graphics: Toggle Dark/Light mode, Color vision filters, High Contrast, Larger Text, Reduced Motion, and Text Speed.',
      'Audio: Enable/disable sound effects, adjust volume, and test cues.',
      'Save: Export a JSON backup of your progress, import a save file, or reset local records.',
      'About This Game: View General Mathematics curriculum competencies and academic credits.',
    ],
    controls: [
      { keys: '← / →', action: 'Switch between Graphics, Audio, Save, and About tabs' },
      { keys: 'F1', action: 'Open or close Help' },
      { keys: 'Esc', action: 'Close dialog or return to Main Menu' },
    ],
  },
];

function mapContextToGuide(ctx: HelpContextId): HelpContextId {
  if (ctx === 'trial_setup' || ctx === 'trial_summary') return 'trial_active';
  return ctx;
}

interface UniversalHelpModalProps {
  open: boolean;
  currentContext: HelpContextId;
  onClose: () => void;
}

export function UniversalHelpModal({
  open,
  currentContext,
  onClose,
}: UniversalHelpModalProps) {
  if (!open) return null;

  const targetId = mapContextToGuide(currentContext);
  const activeGuide =
    HELP_GUIDES.find((g) => g.id === targetId) ?? HELP_GUIDES[0];
  const ActiveIcon = activeGuide.icon;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Help"
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/82 p-4 backdrop-blur-sm"
    >
      <motion.div
        initial={{ scale: 0.94, y: 18 }}
        animate={{ scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 24 }}
        className="aa-notched-plate flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden border-2 border-amber-400/70 bg-[#FAF6ED] text-slate-900 shadow-2xl dark:bg-[#140B0E] dark:text-slate-100"
      >
        {/* Top Modal Header */}
        <div className="flex items-center justify-between gap-3 border-b border-amber-500/35 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 px-6 py-3.5 text-slate-950">
          <div className="flex items-center gap-2.5">
            <HelpCircle className="h-5 w-5 shrink-0" />
            <h2 className="font-display text-base font-black tracking-wide uppercase sm:text-lg">
              Help
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close Help"
            onClick={() => {
              soundEngine.playBack();
              onClose();
            }}
            className="rounded p-1 text-slate-900 transition-colors hover:bg-black/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Screen-Scoped Help Content ONLY */}
        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          <div className="flex items-center gap-2.5 border-b border-amber-600/20 pb-3 dark:border-amber-400/20">
            <ActiveIcon className="h-5 w-5 text-orange-700 dark:text-amber-300" />
            <h3 className="font-display text-xl font-extrabold uppercase">
              {activeGuide.screenTitle}
            </h3>
          </div>

          <div>
            <div className="mb-2 font-mono text-xs font-extrabold tracking-widest text-orange-700 uppercase dark:text-amber-300">
              How This Screen Works
            </div>
            <ul className="space-y-2.5 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
              {activeGuide.whatToDo.map((tip, i) => (
                <li
                  key={i}
                  className="rounded-lg border border-amber-600/20 bg-white/85 p-3.5 dark:border-slate-800 dark:bg-slate-950/65"
                >
                  {tip}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className="mb-2 font-mono text-xs font-extrabold tracking-widest text-orange-700 uppercase dark:text-amber-300">
              Controls &amp; Shortcuts
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {activeGuide.controls.map((c, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-300/80 bg-white/90 px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-950/75"
                >
                  <strong className="font-mono font-black text-orange-700 dark:text-amber-300 whitespace-nowrap">
                    {c.keys}
                  </strong>
                  <span className="text-right text-slate-700 dark:text-slate-300">
                    {c.action}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-amber-600/25 bg-white/75 px-6 py-3 dark:border-amber-400/20 dark:bg-slate-950/75">
          <span className="font-mono text-xs text-slate-600 dark:text-slate-400">
            Press <strong className="font-black text-slate-900 dark:text-amber-300">F1</strong> or{' '}
            <strong className="font-black text-slate-900 dark:text-amber-300">Esc</strong> to close
          </span>
          <button
            type="button"
            onClick={() => {
              soundEngine.playSelect();
              onClose();
            }}
            className="aa-notched-sm border border-yellow-200 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 px-5 py-2 font-display text-xs font-extrabold text-slate-950 uppercase shadow hover:brightness-105"
          >
            Got It
          </button>
        </div>
      </motion.div>
    </div>
  );
}
