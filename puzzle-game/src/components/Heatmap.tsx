import React, { useMemo, useState } from 'react';
import dayjs from 'dayjs';
import { motion } from 'framer-motion';
import type { DailyActivity } from '@/lib/db';

interface HeatmapProps {
  activities: DailyActivity[];
}

const CELL_SIZE = 13;
const CELL_GAP = 3;
const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAY_LABELS = ['', 'Mon', '', 'Wed', '', 'Fri', ''];

function getIntensity(activity?: DailyActivity): number {
  if (!activity || !activity.solved) return 0;
  if (activity.score >= 140) return 4;
  if (activity.difficulty >= 3) return 3;
  if (activity.difficulty >= 2) return 2;
  return 1;
}

const intensityColors: Record<number, string> = {
  0: 'bg-heat-0',
  1: 'bg-heat-1',
  2: 'bg-heat-2',
  3: 'bg-heat-3',
  4: 'bg-heat-4',
};

export const Heatmap: React.FC<HeatmapProps> = ({ activities }) => {
  const [tooltip, setTooltip] = useState<{ date: string; activity?: DailyActivity; x: number; y: number } | null>(null);

  const activityMap = useMemo(() => {
    const map = new Map<string, DailyActivity>();
    activities.forEach((a) => map.set(a.date, a));
    return map;
  }, [activities]);

  const { days, weeks, monthPositions } = useMemo(() => {
    const year = dayjs().year();
    const startOfYear = dayjs(`${year}-01-01`);
    const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
    const totalDays = isLeap ? 366 : 365;
    const today = dayjs();

    const allDays: { date: dayjs.Dayjs; dayOfWeek: number }[] = [];
    for (let i = 0; i < totalDays; i++) {
      const d = startOfYear.add(i, 'day');
      if (d.isAfter(today)) break;
      allDays.push({ date: d, dayOfWeek: d.day() });
    }

    // Organize into weeks (columns)
    const weekCols: { date: dayjs.Dayjs; dayOfWeek: number }[][] = [];
    let currentWeek: { date: dayjs.Dayjs; dayOfWeek: number }[] = [];

    // Pad first week
    const firstDow = allDays[0]?.dayOfWeek ?? 0;
    for (let i = 0; i < firstDow; i++) {
      currentWeek.push(null as any);
    }

    allDays.forEach((d) => {
      if (d.dayOfWeek === 0 && currentWeek.length > 0) {
        weekCols.push(currentWeek);
        currentWeek = [];
      }
      currentWeek.push(d);
    });
    if (currentWeek.length > 0) weekCols.push(currentWeek);

    // Month label positions
    const monthPos: { month: number; weekIdx: number }[] = [];
    let lastMonth = -1;
    weekCols.forEach((week, wi) => {
      const firstValid = week.find((d) => d);
      if (firstValid) {
        const m = firstValid.date.month();
        if (m !== lastMonth) {
          monthPos.push({ month: m, weekIdx: wi });
          lastMonth = m;
        }
      }
    });

    return { days: allDays, weeks: weekCols, monthPositions: monthPos };
  }, []);

  const todayStr = dayjs().format('YYYY-MM-DD');

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      className="relative"
    >
      <div className="overflow-x-auto pb-2">
        <div className="inline-flex flex-col gap-1 min-w-fit">
          {/* Month labels */}
          <div className="flex ml-8" style={{ gap: CELL_GAP }}>
            {weeks.map((_, wi) => {
              const mp = monthPositions.find((m) => m.weekIdx === wi);
              return (
                <div
                  key={wi}
                  style={{ width: CELL_SIZE, minWidth: CELL_SIZE }}
                  className="text-[10px] text-muted-foreground font-sans"
                >
                  {mp ? MONTH_LABELS[mp.month] : ''}
                </div>
              );
            })}
          </div>

          {/* Grid */}
          <div className="flex gap-0">
            {/* Day labels */}
            <div className="flex flex-col mr-1" style={{ gap: CELL_GAP }}>
              {DAY_LABELS.map((label, i) => (
                <div
                  key={i}
                  style={{ height: CELL_SIZE }}
                  className="text-[10px] text-muted-foreground flex items-center justify-end pr-1 font-sans w-7"
                >
                  {label}
                </div>
              ))}
            </div>

            {/* Weeks */}
            <div className="flex" style={{ gap: CELL_GAP }}>
              {weeks.map((week, wi) => (
                <div key={wi} className="flex flex-col" style={{ gap: CELL_GAP }}>
                  {Array.from({ length: 7 }, (_, dow) => {
                    const cell = week.find((d) => d && d.dayOfWeek === dow);
                    if (!cell) {
                      return (
                        <div
                          key={dow}
                          style={{ width: CELL_SIZE, height: CELL_SIZE }}
                        />
                      );
                    }
                    const dateStr = cell.date.format('YYYY-MM-DD');
                    const activity = activityMap.get(dateStr);
                    const intensity = getIntensity(activity);
                    const isToday = dateStr === todayStr;

                    return (
                      <div
                        key={dow}
                        style={{ width: CELL_SIZE, height: CELL_SIZE }}
                        className={`
                          rounded-[3px] cursor-pointer transition-all duration-150
                          ${intensityColors[intensity]}
                          ${isToday ? 'ring-2 ring-brand-orange ring-offset-1 ring-offset-background' : ''}
                          hover:ring-2 hover:ring-foreground/20
                        `}
                        onMouseEnter={(e) => {
                          const rect = e.currentTarget.getBoundingClientRect();
                          setTooltip({ date: dateStr, activity, x: rect.left + rect.width / 2, y: rect.top });
                        }}
                        onMouseLeave={() => setTooltip(null)}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          {/* Legend */}
          <div className="flex items-center gap-2 mt-2 ml-8">
            <span className="text-[10px] text-muted-foreground font-sans">Less</span>
            {[0, 1, 2, 3, 4].map((level) => (
              <div
                key={level}
                style={{ width: CELL_SIZE, height: CELL_SIZE }}
                className={`rounded-[3px] ${intensityColors[level]}`}
              />
            ))}
            <span className="text-[10px] text-muted-foreground font-sans">More</span>
          </div>
        </div>
      </div>

      {/* Tooltip */}
      {tooltip && (
        <div
          className="fixed z-50 px-3 py-2 rounded-lg bg-foreground text-background text-xs font-sans shadow-lg pointer-events-none"
          style={{
            left: tooltip.x,
            top: tooltip.y - 8,
            transform: 'translate(-50%, -100%)',
          }}
        >
          <div className="font-medium">{dayjs(tooltip.date).format('MMM D, YYYY')}</div>
          {tooltip.activity?.solved ? (
            <>
              <div>Score: {tooltip.activity.score}</div>
              <div>Time: {tooltip.activity.timeTaken}s</div>
            </>
          ) : (
            <div className="text-muted-foreground">No activity</div>
          )}
        </div>
      )}
    </motion.div>
  );
};
