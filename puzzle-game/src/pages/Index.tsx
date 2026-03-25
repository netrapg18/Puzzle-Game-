import React, { useState, useEffect, useCallback, useMemo } from 'react';
import dayjs from 'dayjs';
import dayOfYear from 'dayjs/plugin/dayOfYear';
import { motion } from 'framer-motion';
import { CalendarDays, Zap, Trophy, Wifi, WifiOff } from 'lucide-react';
import logo from '@/assets/logo.jpg';

import { getDailyPuzzle, calculateScore, type Puzzle } from '@/lib/puzzleEngine';
import { calculateStreak, getLongestStreak } from '@/lib/streakEngine';
import {
  getAllActivity,
  getDailyActivity,
  saveDailyActivity,
  savePuzzleProgress,
  getPuzzleProgress,
  type DailyActivity,
} from '@/lib/db';

import { SudokuGame } from '@/components/SudokuGame';
import { WordScrambleGame } from '@/components/WordScrambleGame';
import { Heatmap } from '@/components/Heatmap';
import { StreakIndicator } from '@/components/StreakIndicator';

dayjs.extend(dayOfYear);

const Index: React.FC = () => {
  const today = dayjs().format('YYYY-MM-DD');
  const puzzle = useMemo(() => getDailyPuzzle(today), [today]);

  const [activities, setActivities] = useState<DailyActivity[]>([]);
  const [todayActivity, setTodayActivity] = useState<DailyActivity | null>(null);
  const [streak, setStreak] = useState(0);
  const [longestStreak, setLongestStreak] = useState(0);
  const [justCompleted, setJustCompleted] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [savedProgress, setSavedProgress] = useState<any>(null);
  const [totalSolved, setTotalSolved] = useState(0);

  // Load data from IndexedDB
  useEffect(() => {
    async function load() {
      const all = await getAllActivity();
      setActivities(all);
      setStreak(calculateStreak(all));
      setLongestStreak(getLongestStreak(all));
      setTotalSolved(all.filter((a) => a.solved).length);

      const todayAct = await getDailyActivity(today);
      if (todayAct) setTodayActivity(todayAct);

      const progress = await getPuzzleProgress(today);
      if (progress) {
        try {
          setSavedProgress(JSON.parse(progress.state));
        } catch { /* ignore */ }
      }
    }
    load();
  }, [today]);

  // Online/offline listener
  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  const handleComplete = useCallback(
    async (timeTaken: number, hintsUsed: number) => {
      const score = calculateScore(timeTaken, puzzle.difficulty ?? 1, hintsUsed);
      const activity: DailyActivity = {
        date: today,
        solved: true,
        score,
        timeTaken,
        difficulty: puzzle.difficulty ?? 1,
        puzzleType: puzzle.type,
        synced: false,
      };

      await saveDailyActivity(activity);
      setTodayActivity(activity);
      setJustCompleted(true);

      const all = await getAllActivity();
      setActivities(all);
      setStreak(calculateStreak(all));
      setLongestStreak(getLongestStreak(all));
      setTotalSolved(all.filter((a) => a.solved).length);

      setTimeout(() => setJustCompleted(false), 3000);
    },
    [today, puzzle]
  );

  const handleProgressChange = useCallback(
    async (state: any) => {
      await savePuzzleProgress({
        date: today,
        puzzleType: puzzle.type,
        state: JSON.stringify(state),
        hints: state.hints ?? 0,
        timerSeconds: state.timer ?? 0,
      });
    },
    [today, puzzle.type]
  );

  const isSolved = todayActivity?.solved ?? false;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <motion.header
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="sticky top-0 z-40 bg-card/80 backdrop-blur-md border-b border-border"
      >
        <div className="container flex items-center justify-between h-14 px-4">
          <div className="flex items-center gap-2">
            <img src={logo} alt="Bluestock" className="h-7 object-contain" />
          </div>
          <div className="flex items-center gap-3">
            <StreakIndicator streak={streak} justCompleted={justCompleted} />
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5 text-accent" />}
            </div>
          </div>
        </div>
      </motion.header>

      <main className="container px-4 py-6 space-y-8 max-w-2xl mx-auto">
        {/* Today's date */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          className="text-center space-y-1"
        >
          <div className="flex items-center justify-center gap-2 text-muted-foreground text-sm font-sans">
            <CalendarDays className="w-4 h-4" />
            {dayjs().format('dddd, MMMM D, YYYY')}
          </div>
          <h2 className="text-2xl font-display font-bold text-foreground">
            {isSolved ? "Today's Puzzle Complete ✓" : "Today's Puzzle"}
          </h2>
          <p className="text-sm text-muted-foreground font-sans capitalize">
            {puzzle.type === 'sudoku' ? 'Mini Sudoku 4×4' : 'Word Scramble'} ·{' '}
            {['', 'Easy', 'Medium', 'Hard'][puzzle.difficulty ?? 1]}
          </p>
        </motion.div>

        {/* Puzzle area */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="bg-card rounded-2xl p-6 shadow-sm border border-border"
        >
          {isSolved ? (
            <div className="text-center space-y-3 py-8">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', damping: 12 }}
                className="text-5xl"
              >
                🏆
              </motion.div>
              <div className="font-display font-bold text-xl text-foreground">Well done!</div>
              <div className="text-sm text-muted-foreground font-sans space-y-1">
                <div>Score: <span className="font-semibold text-foreground">{todayActivity!.score}</span></div>
                <div>Time: <span className="font-semibold text-foreground">{todayActivity!.timeTaken}s</span></div>
              </div>
              <p className="text-xs text-muted-foreground font-sans pt-2">
                Come back tomorrow for a new puzzle!
              </p>
            </div>
          ) : puzzle.type === 'sudoku' ? (
            <SudokuGame
              puzzle={puzzle}
              onComplete={handleComplete}
              savedState={savedProgress}
              onProgressChange={handleProgressChange}
            />
          ) : (
            <WordScrambleGame
              puzzle={puzzle as any}
              onComplete={handleComplete}
              savedState={savedProgress}
              onProgressChange={handleProgressChange}
            />
          )}
        </motion.section>

        {/* Stats row */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="grid grid-cols-3 gap-3"
        >
          {[
            { icon: <Zap className="w-4 h-4" />, label: 'Current', value: streak },
            { icon: <Trophy className="w-4 h-4" />, label: 'Best', value: longestStreak },
            { icon: <CalendarDays className="w-4 h-4" />, label: 'Total', value: totalSolved },
          ].map((stat, i) => (
            <div
              key={i}
              className="bg-card rounded-xl p-4 border border-border text-center space-y-1 shadow-sm"
            >
              <div className="flex items-center justify-center text-primary">{stat.icon}</div>
              <div className="text-2xl font-display font-bold tabular-nums text-foreground">
                {stat.value}
              </div>
              <div className="text-[11px] text-muted-foreground font-sans uppercase tracking-wider">
                {stat.label}
              </div>
            </div>
          ))}
        </motion.div>

        {/* Heatmap */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="bg-card rounded-2xl p-5 shadow-sm border border-border space-y-3"
        >
          <h3 className="font-display font-semibold text-foreground text-sm">Activity</h3>
          <Heatmap activities={activities} />
        </motion.section>

        {/* Footer */}
        <footer className="text-center py-4">
          <p className="text-xs text-muted-foreground font-sans">
            Bluestock Fintech · Daily Puzzle Challenge
          </p>
        </footer>
      </main>
    </div>
  );
};

export default Index;
