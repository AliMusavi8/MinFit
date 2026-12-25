import dayjs, { type Dayjs } from 'dayjs';
import type { HabitId } from '../types';

interface CalendarCell {
  day: number | null;
  date: string | null;
}

export interface MonthData {
  key: string;
  title: string;
  weeks: CalendarCell[][];
}

export function getMonth(firstDay: Dayjs): MonthData {
  const key = firstDay.format('YYYY-MM');
  const offset = firstDay.day();
  const days = firstDay.daysInMonth();
  const weeks = Array.from({ length: Math.ceil((offset + days) / 7) }, (_, week) =>
    Array.from({ length: 7 }, (_, column) => {
      const day = week * 7 + column - offset + 1;
      return day < 1 || day > days
        ? { day: null, date: null }
        : { day, date: key + '-' + String(day).padStart(2, '0') };
    }),
  );
  return { key, title: firstDay.format('MMMM'), weeks };
}

export function getMonths(year: number): MonthData[] {
  const january = dayjs().year(year).startOf('year');
  return Array.from({ length: 12 }, (_, index) => getMonth(january.month(index)));
}

export type DayState = 'none' | HabitId | 'both';
export type DayFilter = 'all' | HabitId | 'both';

export function getDayState(primary: boolean, secondary: boolean): DayState {
  if (primary && secondary) return 'both';
  if (primary) return 'primary';
  if (secondary) return 'secondary';
  return 'none';
}

export function matchesFilter(state: DayState, filter: DayFilter) {
  return filter === 'all' || state === 'both' || state === filter;
}

// Build the month grids and their total from the same distinct dates.
export function groupMatchingDays(
  primary: ReadonlySet<string>,
  secondary: ReadonlySet<string>,
  period: string,
  filter: DayFilter,
) {
  const byMonth = new Map<string, Map<string, DayState>>();
  let count = 0;
  for (const date of new Set([...primary, ...secondary])) {
    if (!date.startsWith(period + '-')) continue;
    const state = getDayState(primary.has(date), secondary.has(date));
    if (!matchesFilter(state, filter)) continue;
    const key = date.slice(0, 7);
    let days = byMonth.get(key);
    if (!days) {
      days = new Map();
      byMonth.set(key, days);
    }
    days.set(date, state);
    count++;
  }
  return { byMonth, count };
}

export function dayLabel(state: DayState, secondaryHabitName: string) {
  switch (state) {
    case 'primary': return 'Fitness only';
    case 'secondary': return `${secondaryHabitName} only`;
    case 'both': return `Fitness and ${secondaryHabitName}`;
    case 'none': return 'No check-ins';
  }
}

export type Histories = Record<HabitId, string[]>;

// A tap toggles the top half. When it turns off, also toggle the bottom half.
export function cycleDay(histories: Histories, date: string): Histories {
  const { primary, secondary } = histories;
  const toggle = (days: string[]) => days.includes(date)
    ? days.filter((day) => day !== date)
    : [...days, date];

  return {
    primary: secondary.includes(date) ? toggle(primary) : primary,
    secondary: toggle(secondary),
  };
}
