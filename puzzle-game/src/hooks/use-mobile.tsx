import React, { useState, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { WordScramblePuzzle } from '@/lib/puzzleEngine';
import { Lightbulb, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface WordScrambleGameProps {
  puzzle: WordScramblePuzzle;
  onComplete: (timeTaken: number, hintsUsed: number) => void;
  savedState?: { guess: string; hints: number; timer: number; revealedLetters: number[] };
  onProgressChange?: (state: { guess: string; hints: number; timer: number; revealedLetters: number[] }) => void;
}

export const WordScrambleGame: React.FC<WordScrambleGameProps> = ({
  puzzle,
  onComplete,
  savedState,
  onProgressChange,
}) => {
  const [guess, setGuess] = useState(savedState?.guess ?? '');
  const [hintsUsed, setHintsUsed] = useState(savedState?.hints ?? 0);
  const [revealedLetters, setRevealedLetters] = useState<number[]>(savedState?.revealedLetters ?? []);
  const [timer, setTimer] = useState(savedState?.timer ?? 0);
  const [isComplete, setIsComplete] = useState(false);
  const [started, setStarted] = useState(!!savedState?.guess);
  const [shake, setShake] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isComplete) return;
    const interval = setInterval(() => {
      if (started) setTimer((t) => t + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [started, isComplete]);

  useEffect(() => {
    if (started && onProgressChange) {
      onProgressChange({ guess, hints: hintsUsed, timer, revealedLetters });
    }
  }, [guess, hintsUsed, timer, revealedLetters]);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (isComplete) return;
    if (!started) setStarted(true);
    const val = e.target.value.toUpperCase().replace(/[^A-Z]/g, '');
    if (val.length <= puzzle.answer.length) {
      setGuess(val);
    }
  }, [started, isComplete, puzzle.answer.length]);

  const handleSubmit = useCallback(() => {
    if (guess === puzzle.answer) {
      setIsComplete(true);
      onComplete(timer, hintsUsed);
    } else {
      setShake(true);
      setTimeout(() => setShake(false), 500);
    }
  }, [guess, puzzle.answer, timer, hintsUsed, onComplete]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSubmit();
  }, [handleSubmit]);

  const handleHint = useCallback(() => {
    if (hintsUsed >= 3 || isComplete) return;
    // Reveal next unrevealed letter
    for (let i = 0; i < puzzle.answer.length; i++) {
      if (!revealedLetters.includes(i)) {
        setRevealedLetters((prev) => [...prev, i]);
        setHintsUsed((h) => h + 1);
        // Auto-fill that position
        const arr = guess.padEnd(puzzle.answer.length, ' ').split('');
        arr[i] = puzzle.answer[i];
        setGuess(arr.join('').replace(/ /g, ''));
        break;
      }
    }
  }, [hintsUsed, isComplete, puzzle.answer, revealedLetters, guess]);

  const formatTime = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;
  const diffLabels = ['', 'Easy', 'Medium', 'Hard'];

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className={`flex flex-col items-center gap-6 ${isComplete ? 'animate-completion-burst' : ''}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between w-full max-w-[320px]">
        <span className="text-xs font-sans text-muted-foreground uppercase tracking-wider">
          {diffLabels[puzzle.difficulty]}
        </span>
        <span className="font-display font-semibold tabular-nums text-foreground">
          {formatTime(timer)}
        </span>
      </div>

      {/* Scrambled letters */}
      <div className="flex gap-2 flex-wrap justify-center">
        {puzzle.scrambled.split('').map((letter, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08, duration: 0.3 }}
            className="puzzle-cell w-12 h-12 sm:w-14 sm:h-14 rounded-lg bg-primary text-primary-foreground
                       text-lg shadow-md"
          >
            {letter}
          </motion.div>
        ))}
      </div>

      {/* Hint clue */}
      <AnimatePresence>
        {showHint && (
          <motion.p
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="text-sm text-muted-foreground font-sans italic"
          >
            💡 {puzzle.hint}
          </motion.p>
        )}
      </AnimatePresence>

      <button
        onClick={() => setShowHint(!showHint)}
        className="text-xs text-primary underline-offset-2 hover:underline font-sans"
      >
        {showHint ? 'Hide clue' : 'Show clue'}
      </button>

      {/* Answer input */}
      {!isComplete && (
        <motion.div
          animate={shake ? { x: [0, -8, 8, -6, 6, 0] } : {}}
          transition={{ duration: 0.4 }}
          className="flex flex-col items-center gap-3 w-full max-w-[320px]"
        >
          {/* Letter boxes */}
          <div className="flex gap-1.5 justify-center">
            {Array.from({ length: puzzle.answer.length }, (_, i) => {
              const letter = guess[i] || '';
              const isRevealed = revealedLetters.includes(i);
              return (
                <div
                  key={i}
                  className={`
                    puzzle-cell w-10 h-12 sm:w-12 sm:h-14 rounded-md border-2 text-lg
                    ${isRevealed
                      ? 'border-primary/50 bg-secondary text-primary'
                      : letter
                        ? 'border-foreground/30 bg-card text-foreground'
                        : 'border-border bg-card'
                    }
                  `}
                >
                  {letter}
                </div>
              );
            })}
          </div>

          <input
            ref={inputRef}
            type="text"
            value={guess}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            className="sr-only"
            autoFocus
          />

          <div className="flex gap-2 w-full">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => inputRef.current?.focus()}
            >
              Type Answer
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={guess.length !== puzzle.answer.length}
              className="flex-1"
            >
              Check
            </Button>
          </div>

          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleHint} disabled={hintsUsed >= 3} className="gap-1.5">
              <Lightbulb className="w-3.5 h-3.5" />
              Hint ({3 - hintsUsed})
            </Button>
            <Button variant="ghost" size="sm" onClick={() => { setGuess(''); setRevealedLetters([]); }} className="gap-1.5">
              <RotateCcw className="w-3.5 h-3.5" />
              Clear
            </Button>
          </div>
        </motion.div>
      )}

      {/* Completion */}
      {isComplete && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center space-y-1"
        >
          <div className="text-2xl font-display font-bold text-primary">🎉 Correct!</div>
          <div className="text-lg font-display font-semibold">{puzzle.answer}</div>
          <div className="text-sm text-muted-foreground font-sans">
            Time: {formatTime(timer)} · Hints: {hintsUsed}
          </div>
        </motion.div>
      )}
    </motion.div>
  );
};
