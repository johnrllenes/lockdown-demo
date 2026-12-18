import type { ReactNode } from 'react';
import { ArrowLeft, HelpCircle, Menu as MenuIcon } from 'lucide-react';
import { motion } from 'motion/react';

interface UnifiedHeaderProps {
  title: string;
  backLabel: string;
  onBack: () => void;
  backIcon?: 'arrow' | 'menu';
  completedModulesCount?: number;
  bestPercent?: number;
  rightExtra?: ReactNode;
  hideHelpButton?: boolean;
}

export function UnifiedHeader({
  title,
  backLabel,
  onBack,
  backIcon = 'arrow',
  rightExtra,
  hideHelpButton = false,
}: UnifiedHeaderProps) {
  const triggerUniversalHelp = () => {
    window.dispatchEvent(new CustomEvent('open-universal-help'));
  };

  return (
    <motion.header
      initial={{ y: -36 }}
      animate={{ y: 0 }}
      transition={{ type: 'spring', stiffness: 260, damping: 24 }}
      className="relative z-20 flex flex-wrap items-center justify-between gap-3 border-b border-amber-500/40 bg-white/88 pr-4 backdrop-blur-md dark:border-orange-500/30 dark:bg-[#140A0C]/85 sm:pr-6"
    >
      <div className="flex items-center gap-3">
        <motion.div
          initial={{ x: -56 }}
          animate={{ x: 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 24 }}
          className="thh-strip-skew -skew-x-6 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 px-6 py-2.5 pr-10 shadow-lg sm:px-8 sm:pr-12"
        >
          <span className="block skew-x-6 font-display text-lg font-extrabold tracking-wider text-slate-950 uppercase sm:text-2xl whitespace-nowrap">
            {title}
          </span>
        </motion.div>

        <motion.button
          type="button"
          whileHover={{ x: -2 }}
          whileTap={{ scale: 0.96 }}
          onClick={onBack}
          className="aa-notched-sm group inline-flex items-center gap-1.5 border border-amber-500/55 bg-white px-3 py-1.5 font-display text-xs font-bold tracking-wide text-slate-800 uppercase transition-colors hover:border-orange-500 hover:text-orange-700 dark:border-amber-400/50 dark:bg-slate-950/90 dark:text-slate-200 dark:hover:border-amber-300 dark:hover:text-amber-300 whitespace-nowrap shrink-0"
        >
          {backIcon === 'menu' ? (
            <MenuIcon className="h-3.5 w-3.5 icon-outline-fill" />
          ) : (
            <ArrowLeft className="h-3.5 w-3.5 icon-outline-fill" />
          )}
          {backLabel}
        </motion.button>
      </div>

      <div className="flex items-center gap-2.5 py-2">
        {rightExtra}
        {!hideHelpButton && (
          <button
            type="button"
            onClick={triggerUniversalHelp}
            title="Help (F1)"
            className="aa-notched-sm inline-flex items-center gap-1.5 border border-amber-500/45 bg-white/90 px-3 py-1.5 font-mono text-xs font-semibold text-slate-800 transition-colors hover:border-orange-500 hover:text-orange-700 dark:border-amber-400/35 dark:bg-slate-950/85 dark:text-amber-200 dark:hover:border-amber-300 whitespace-nowrap shrink-0"
          >
            <HelpCircle className="h-3.5 w-3.5 text-orange-600 dark:text-amber-300" />
            <span>Help</span>
          </button>
        )}
      </div>
    </motion.header>
  );
}
