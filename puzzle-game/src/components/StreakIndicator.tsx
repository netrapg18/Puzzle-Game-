import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Flame } from 'lucide-react';

interface StreakIndicatorProps {
  streak: number;
  justCompleted?: boolean;
}

export const StreakIndicator: React.FC<StreakIndicatorProps> = ({ streak, justCompleted }) => {
  return (
    <div className="flex items-center gap-2">
      <AnimatePresence mode="wait">
        <motion.div
          key={streak}
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.5, opacity: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className={`
            flex items-center gap-1.5 px-3 py-1.5 rounded-full font-display font-semibold text-sm
            ${streak > 0
              ? 'bg-accent text-accent-foreground animate-pulse-glow'
              : 'bg-muted text-muted-foreground'
            }
          `}
        >
          <Flame className={`w-4 h-4 ${streak > 0 ? 'text-accent-foreground' : 'text-muted-foreground'}`} />
          <span className="tabular-nums">{streak}</span>
          <span className="text-xs opacity-80">day{streak !== 1 ? 's' : ''}</span>
        </motion.div>
      </AnimatePresence>
      {justCompleted && (
        <motion.span
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0 }}
          className="text-xs text-accent font-medium"
        >
          🔥 Keep it up!
        </motion.span>
      )}
    </div>
  );
};
