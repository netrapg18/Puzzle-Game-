import { openDB, type DBSchema, type IDBPDatabase } from 'idb';

export interface DailyActivity {
  date: string; // YYYY-MM-DD
  solved: boolean;
  score: number;
  timeTaken: number;
  difficulty: number;
  puzzleType: string;
  synced: boolean;
}

export interface PuzzleProgress {
  date: string;
  puzzleType: string;
  state: string; // JSON stringified state
  hints: number;
  timerSeconds: number;
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
  unlockedAt: string | null;
}

interface PuzzleDB extends DBSchema {
  dailyActivity: {
    key: string;
    value: DailyActivity;
    indexes: { 'by-date': string; 'by-synced': string };
  };
  puzzleProgress: {
    key: string;
    value: PuzzleProgress;
  };
  achievements: {
    key: string;
    value: Achievement;
  };
}

let dbPromise: Promise<IDBPDatabase<PuzzleDB>> | null = null;

function getDB() {
  if (!dbPromise) {
    dbPromise = openDB<PuzzleDB>('bluestock-puzzles', 1, {
      upgrade(db) {
        const activityStore = db.createObjectStore('dailyActivity', { keyPath: 'date' });
        activityStore.createIndex('by-date', 'date');
        activityStore.createIndex('by-synced', 'synced');
        db.createObjectStore('puzzleProgress', { keyPath: 'date' });
        db.createObjectStore('achievements', { keyPath: 'id' });
      },
    });
  }
  return dbPromise;
}

export async function saveDailyActivity(activity: DailyActivity) {
  const db = await getDB();
  await db.put('dailyActivity', activity);
}

export async function getDailyActivity(date: string): Promise<DailyActivity | undefined> {
  const db = await getDB();
  return db.get('dailyActivity', date);
}

export async function getAllActivity(): Promise<DailyActivity[]> {
  const db = await getDB();
  return db.getAll('dailyActivity');
}

export async function savePuzzleProgress(progress: PuzzleProgress) {
  const db = await getDB();
  await db.put('puzzleProgress', progress);
}

export async function getPuzzleProgress(date: string): Promise<PuzzleProgress | undefined> {
  const db = await getDB();
  return db.get('puzzleProgress', date);
}

export async function saveAchievement(achievement: Achievement) {
  const db = await getDB();
  await db.put('achievements', achievement);
}

export async function getAllAchievements(): Promise<Achievement[]> {
  const db = await getDB();
  return db.getAll('achievements');
}
