import React, { useState, useCallback, useEffect } from 'react';
import { motion } from 'framer-motion';
import type { SudokuPuzzle } from '@/lib/puzzleEngine';
import { validateSudoku } from '@/lib/puzzleEngine';
import { Lightbulb } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface SudokuGameProps {
  puzzle: SudokuPuzzle;
  onComplete: (timeTaken: number, hintsUsed: number) => void;
  savedState?: { grid: (number | null)[][]; hints: number; timer: number };
  onProgressChange?: (state: { grid: (number | null)[][]; hints: number; timer: number }) => void;
}

export const SudokuGame: React.FC<SudokuGameProps> = ({
  puzzle,
  onComplete,
  savedState,
  onProgressChange,
}) => {
  const [grid, setGrid] = useState<(number | null)[][]>(
    savedState?.grid ?? puzzle.grid.map((r) => [...r])
  );
  const [selectedCell, setSelectedCell] = useState<[number, number] | null>(null);
  const [errors, setErrors] = useState<Set<string>>(new Set());
  const [hintsUsed, setHintsUsed] = useState(savedState?.hints ?? 0);
  const [timer, setTimer] = useState(savedState?.timer ?? 0);
  const [isComplete, setIsComplete] = useState(false);
  const [started, setStarted] = useState(!!savedState);

  useEffect(() => {
    if (isComplete) return;
    const interval = setInterval(() => {
      if (started) {
        setTimer((t) => t + 1);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [started, isComplete]);

  useEffect(() => {
    if (started && onProgressChange) {
      onProgressChange({ grid, hints: hintsUsed, timer });
    }
  }, [grid, hintsUsed, timer]);

  const handleCellClick = useCallback((r: number, c: number) => {
    if (puzzle.grid[r][c] !== null) return; // Can't edit given cells
    setSelectedCell([r, c]);
    if (!started) setStarted(true);
  }, [puzzle.grid, started]);

  const handleNumberInput = useCallback((num: number) => {
    if (!selectedCell || isComplete) return;
    const [r, c] = selectedCell;
    if (puzzle.grid[r][c] !== null) return;

    const newGrid = grid.map((row) => [...row]);
    newGrid[r][c] = num === 0 ? null : num;
    setGrid(newGrid);

    // Check errors
    const newErrors = new Set<string>();
    if (num !== 0 && num !== puzzle.solution[r][c]) {
      newErrors.add(`${r}-${c}`);
    }
    setErrors(newErrors);

    // Check completion
    const allFilled = newGrid.every((row) => row.every((cell) => cell !== null));
    if (allFilled && validateSudoku(newGrid, puzzle.solution)) {
      setIsComplete(true);
      onComplete(timer, hintsUsed);
    }
  }, [selectedCell, grid, puzzle, timer, hintsUsed, isComplete, onComplete]);

  const handleHint = useCallback(() => {
    if (hintsUsed >= 3 || isComplete) return;
    // Find first empty cell and fill it
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (grid[r][c] === null) {
          const newGrid = grid.map((row) => [...row]);
          newGrid[r][c] = puzzle.solution[r][c];
          setGrid(newGrid);
          setHintsUsed((h) => h + 1);
          setSelectedCell(null);

          const allFilled = newGrid.every((row) => row.every((cell) => cell !== null));
          if (allFilled && validateSudoku(newGrid, puzzle.solution)) {
            setIsComplete(true);
            onComplete(timer, hintsUsed + 1);
          }
          return;
        }
      }
    }
  }, [grid, puzzle, hintsUsed, timer, isComplete, onComplete]);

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
      <div className="flex items-center justify-between w-full max-w-[280px]">
        <span className="text-xs font-sans text-muted-foreground uppercase tracking-wider">
          {diffLabels[puzzle.difficulty]}
        </span>
        <span className="font-display font-semibold tabular-nums text-foreground">
          {formatTime(timer)}
        </span>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-4 gap-0 border-2 border-foreground/20 rounded-lg overflow-hidden">
        {grid.map((row, r) =>
          row.map((cell, c) => {
            const isGiven = puzzle.grid[r][c] !== null;
            const isSelected = selectedCell?.[0] === r && selectedCell?.[1] === c;
            const hasError = errors.has(`${r}-${c}`);
            const borderR = c === 1 ? 'border-r-2 border-r-foreground/20' : '';
            const borderB = r === 1 ? 'border-b-2 border-b-foreground/20' : '';

            return (
              <motion.button
                key={`${r}-${c}`}
                whileTap={{ scale: 0.94 }}
                onClick={() => handleCellClick(r, c)}
                className={`
                  puzzle-cell w-16 h-16 sm:w-[72px] sm:h-[72px] text-xl border border-border
                  ${borderR} ${borderB}
                  ${isGiven ? 'bg-secondary text-foreground font-bold' : 'bg-card'}
                  ${isSelected ? 'bg-brand-light-blue ring-2 ring-primary ring-inset' : ''}
                  ${hasError ? 'bg-destructive/10 text-destructive' : ''}
                  ${!isGiven && !isSelected ? 'text-primary font-semibold' : ''}
                `}
              >
                {cell || ''}
              </motion.button>
            );
          })
        )}
      </div>

      {/* Number pad */}
      {!isComplete && (
        <div className="flex gap-2">
          {[1, 2, 3, 4].map((num) => (
            <motion.button
              key={num}
              whileTap={{ scale: 0.94 }}
              onClick={() => handleNumberInput(num)}
              className="puzzle-cell w-14 h-14 rounded-lg bg-card border border-border text-lg
                         hover:bg-secondary active:bg-primary active:text-primary-foreground
                         shadow-sm hover:shadow-md transition-shadow"
            >
              {num}
            </motion.button>
          ))}
          <motion.button
            whileTap={{ scale: 0.94 }}
            onClick={() => handleNumberInput(0)}
            className="puzzle-cell w-14 h-14 rounded-lg bg-card border border-border text-sm
                       text-muted-foreground hover:bg-secondary shadow-sm"
          >
            ✕
          </motion.button>
        </div>
      )}

      {/* Hint button */}
      {!isComplete && (
        <Button
          variant="outline"
          size="sm"
          onClick={handleHint}
          disabled={hintsUsed >= 3}
          className="gap-2"
        >
          <Lightbulb className="w-4 h-4" />
          Hint ({3 - hintsUsed} left)
        </Button>
      )}

      {/* Completion */}
      {isComplete && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center space-y-1"
        >
          <div className="text-2xl font-display font-bold text-primary">🎉 Solved!</div>
          <div className="text-sm text-muted-foreground font-sans">
            Time: {formatTime(timer)} · Hints: {hintsUsed}
          </div>
        </motion.div>
      )}
    </motion.div>
  );
};
