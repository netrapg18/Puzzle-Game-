import dayjs from 'dayjs';
import type { DailyActivity } from './db';

export function calculateStreak(activities: DailyActivity[]): number {
  const activityMap = new Map<string, boolean>();
  activities.forEach((a) => {
    if (a.solved) activityMap.set(a.date, true);
  });

  let streak = 0;
  let current = dayjs();

  // Check if today is solved, if not check yesterday as the potential streak start
  if (!activityMap.has(current.format('YYYY-MM-DD'))) {
    current = current.subtract(1, 'day');
    if (!activityMap.has(current.format('YYYY-MM-DD'))) {
      return 0;
    }
  }

  while (activityMap.has(current.format('YYYY-MM-DD'))) {
    streak++;
    current = current.subtract(1, 'day');
  }

  return streak;
}

export function getLongestStreak(activities: DailyActivity[]): number {
  const solved = activities
    .filter((a) => a.solved)
    .map((a) => a.date)
    .sort();

  if (solved.length === 0) return 0;

  let longest = 1;
  let current = 1;

  for (let i = 1; i < solved.length; i++) {
    const prev = dayjs(solved[i - 1]);
    const curr = dayjs(solved[i]);
    if (curr.diff(prev, 'day') === 1) {
      current++;
      longest = Math.max(longest, current);
    } else {
      current = 1;
    }
  }

  return longest;
}
