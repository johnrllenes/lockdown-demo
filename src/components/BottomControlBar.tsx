import { Fragment } from 'react';
import { motion } from 'motion/react';

export interface ControlHint {
  keys: string;
  action: string;
}

interface BottomControlBarProps {
  leftCaption?: string;
  controls: ControlHint[];
  exiting?: boolean;
}

export function BottomControlBar({
  leftCaption,
  controls,
  exiting = false,
}: BottomControlBarProps) {
  return (
    <motion.footer
      initial={{ y: 24 }}
      animate={exiting ? { y: 56, opacity: 0 } : { y: 0, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 260, damping: 24 }}
      className="relative z-20 mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-amber-500/45 bg-white/92 px-6 py-3 text-sm text-slate-800 backdrop-blur-sm dark:border-orange-500/35 dark:bg-[#120A05]/92 dark:text-slate-100"
    >
      <div className="min-w-0 flex-1 text-xs sm:text-sm">
        {leftCaption ? (
          <motion.span
            key={leftCaption}
            initial={{ x: 8, opacity: 0.7 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.16 }}
            className="block truncate"
          >
            {leftCaption}
          </motion.span>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs text-slate-600 dark:text-amber-100/80">
        {controls.map((item, idx) => (
          <Fragment key={`${item.keys}-${idx}`}>
            {idx > 0 && (
              <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">
                ·
              </span>
            )}
            <span className="whitespace-nowrap">
              <strong className="font-black text-slate-950 dark:text-amber-300">
                {item.keys}
              </strong>{' '}
              {item.action}
            </span>
          </Fragment>
        ))}
      </div>
    </motion.footer>
  );
}
