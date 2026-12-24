import type { HabitId } from '../types';

export type DayState = 'none' | HabitId | 'both';
export type DayFilter = 'all' | HabitId | 'both';

export function getDayState(primary: boolean, secondary: boolean): DayState {
  if (primary && secondary) return 'both';
  if (primary) return 'primary';
  if (secondary) return 'secondary';
  return 'none';
}

export function matchesFilter(state: DayState, filter: DayFilter) {
  return filter === 'all' || state === filter;
}

// Count distinct check-in dates for a local year (YYYY) or month (YYYY-MM).
export function countMatchingDays(
  primary: ReadonlySet<string>,
  secondary: ReadonlySet<string>,
  period: string,
  filter: DayFilter,
) {
  let count = 0;
  for (const date of new Set([...primary, ...secondary])) {
    if (date.startsWith(period + '-') && matchesFilter(getDayState(primary.has(date), secondary.has(date)), filter)) {
      count++;
    }
  }
  return count;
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
