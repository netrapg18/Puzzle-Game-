import dayjs from 'dayjs';

// Simple seeded PRNG (mulberry32)
function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function dateToSeed(dateStr: string): number {
  let hash = 0;
  const key = dateStr + '_bluestock_puzzle_2026';
  for (let i = 0; i < key.length; i++) {
    const char = key.charCodeAt(i);
    hash = ((hash << 5) - hash + char) | 0;
  }
  return Math.abs(hash);
}

// ---- PUZZLE TYPE 1: 4x4 Mini Sudoku ----
export interface SudokuPuzzle {
  type: 'sudoku';
  grid: (number | null)[][]; // null = empty cell
  solution: number[][];
  difficulty: number;
}

function generateSudoku4x4(rng: () => number): SudokuPuzzle {
  // Generate a valid 4x4 solution by permuting a base grid
  const base = [
    [1, 2, 3, 4],
    [3, 4, 1, 2],
    [2, 1, 4, 3],
    [4, 3, 2, 1],
  ];

  // Shuffle rows within bands and columns within stacks
  const solution = base.map((r) => [...r]);

  // Swap row 0/1
  if (rng() > 0.5) [solution[0], solution[1]] = [solution[1], solution[0]];
  // Swap row 2/3
  if (rng() > 0.5) [solution[2], solution[3]] = [solution[3], solution[2]];
  // Swap col 0/1
  if (rng() > 0.5) {
    for (let r = 0; r < 4; r++) [solution[r][0], solution[r][1]] = [solution[r][1], solution[r][0]];
  }
  // Swap col 2/3
  if (rng() > 0.5) {
    for (let r = 0; r < 4; r++) [solution[r][2], solution[r][3]] = [solution[r][3], solution[r][2]];
  }

  // Remap digits
  const perm = [1, 2, 3, 4].sort(() => rng() - 0.5);
  const mapping: Record<number, number> = {};
  [1, 2, 3, 4].forEach((v, i) => (mapping[v] = perm[i]));
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      solution[r][c] = mapping[solution[r][c]];
    }
  }

  // Remove cells based on difficulty
  const diffRoll = rng();
  const difficulty = diffRoll < 0.3 ? 1 : diffRoll < 0.7 ? 2 : 3;
  const removeCounts = { 1: 6, 2: 8, 3: 10 };
  const removeCount = removeCounts[difficulty as 1 | 2 | 3];

  const grid: (number | null)[][] = solution.map((r) => [...r]);
  const positions = Array.from({ length: 16 }, (_, i) => i).sort(() => rng() - 0.5);

  for (let i = 0; i < removeCount; i++) {
    const pos = positions[i];
    const r = Math.floor(pos / 4);
    const c = pos % 4;
    grid[r][c] = null;
  }

  return { type: 'sudoku', grid, solution, difficulty };
}

export function validateSudoku(grid: (number | null)[][], solution: number[][]): boolean {
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (grid[r][c] !== solution[r][c]) return false;
    }
  }
  return true;
}

// ---- PUZZLE TYPE 2: Word Scramble ----
export interface WordScramblePuzzle {
  type: 'wordscramble';
  scrambled: string;
  answer: string;
  hint: string;
  difficulty: number;
}

const wordBank: { word: string; hint: string; difficulty: number }[] = [
  { word: 'MARKET', hint: 'Where stocks are traded', difficulty: 1 },
  { word: 'PROFIT', hint: 'Revenue minus costs', difficulty: 1 },
  { word: 'INVEST', hint: 'Put money to work', difficulty: 1 },
  { word: 'TRADER', hint: 'One who buys and sells securities', difficulty: 2 },
  { word: 'EQUITY', hint: 'Ownership in a company', difficulty: 2 },
  { word: 'GROWTH', hint: 'Increase in value over time', difficulty: 2 },
  { word: 'OPTION', hint: 'Right to buy or sell at a set price', difficulty: 2 },
  { word: 'YIELD', hint: 'Return on investment', difficulty: 1 },
  { word: 'ASSETS', hint: 'Things of value owned', difficulty: 1 },
  { word: 'BROKER', hint: 'Intermediary for trades', difficulty: 2 },
  { word: 'FISCAL', hint: 'Related to government revenue', difficulty: 3 },
  { word: 'LEDGER', hint: 'Record of financial transactions', difficulty: 2 },
  { word: 'MERGER', hint: 'Two companies becoming one', difficulty: 2 },
  { word: 'CREDIT', hint: 'Ability to borrow money', difficulty: 1 },
  { word: 'DEBIT', hint: 'An entry recording a sum owed', difficulty: 1 },
  { word: 'STOCKS', hint: 'Shares of company ownership', difficulty: 1 },
  { word: 'MARGIN', hint: 'Borrowed money to invest', difficulty: 3 },
  { word: 'MUTUAL', hint: '___ fund - pooled investment', difficulty: 2 },
  { word: 'REFUND', hint: 'Money returned', difficulty: 1 },
  { word: 'WEALTH', hint: 'Abundance of possessions', difficulty: 2 },
  { word: 'BUDGET', hint: 'Financial plan for spending', difficulty: 1 },
  { word: 'SHARES', hint: 'Units of ownership in a company', difficulty: 1 },
  { word: 'BONDS', hint: 'Fixed income investment securities', difficulty: 2 },
  { word: 'FOREX', hint: 'Foreign exchange market', difficulty: 3 },
  { word: 'HEDGE', hint: 'Strategy to offset potential losses', difficulty: 3 },
  { word: 'INDEX', hint: 'Benchmark measuring market performance', difficulty: 2 },
  { word: 'RALLY', hint: 'Sustained increase in prices', difficulty: 2 },
  { word: 'AUDIT', hint: 'Official examination of accounts', difficulty: 2 },
  { word: 'TRUST', hint: 'Arrangement for managing assets', difficulty: 1 },
  { word: 'QUOTA', hint: 'Limited quantity allowed', difficulty: 3 },
];

function scrambleWord(word: string, rng: () => number): string {
  const arr = word.split('');
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  // Make sure it's actually scrambled
  if (arr.join('') === word) {
    [arr[0], arr[1]] = [arr[1], arr[0]];
  }
  return arr.join('');
}

function generateWordScramble(rng: () => number): WordScramblePuzzle {
  const idx = Math.floor(rng() * wordBank.length);
  const { word, hint, difficulty } = wordBank[idx];
  return {
    type: 'wordscramble',
    scrambled: scrambleWord(word, rng),
    answer: word,
    hint,
    difficulty,
  };
}

// ---- Daily Puzzle Generator ----
export type Puzzle = SudokuPuzzle | WordScramblePuzzle;

export function getDailyPuzzle(dateStr?: string): Puzzle {
  const date = dateStr || dayjs().format('YYYY-MM-DD');
  const seed = dateToSeed(date);
  const rng = mulberry32(seed);

  // Alternate puzzle types by day
  const dayOfYear = dayjs(date).dayOfYear?.() ?? dayjs(date).diff(dayjs(date).startOf('year'), 'day');
  const puzzleType = dayOfYear % 2 === 0 ? 'sudoku' : 'wordscramble';

  if (puzzleType === 'sudoku') {
    return generateSudoku4x4(rng);
  } else {
    return generateWordScramble(rng);
  }
}

// Score calculation
export function calculateScore(
  timeTaken: number,
  difficulty: number,
  hintsUsed: number
): number {
  const baseScore = 100;
  const timeMultiplier = Math.max(0.3, 1 - timeTaken / 300); // 5 min max
  const hintPenalty = hintsUsed * 15;
  const difficultyBonus = difficulty * 20;
  return Math.round(baseScore * timeMultiplier + difficultyBonus - hintPenalty);
}
