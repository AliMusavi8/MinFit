import assert from 'node:assert/strict';
import test from 'node:test';
import { groupMatchingDays, cycleDay, getDayState, getMonths, matchesFilter } from '../src/lib/calendar.ts';

test('each habit filter includes shared days and excludes days with just the other habit', () => {
  for (const [fitness, second, expected] of [
    [false, false, 'none'],
    [true, false, 'primary'],
    [false, true, 'secondary'],
    [true, true, 'both'],
  ]) {
    const state = getDayState(fitness, second);
    assert.equal(state, expected);
    assert.ok(matchesFilter(state, 'all'));
    assert.equal(matchesFilter(state, 'primary'), fitness);
    assert.equal(matchesFilter(state, 'secondary'), second);
    assert.equal(matchesFilter(state, 'both'), fitness && second);
  }
});

test('active and filtered totals count distinct dates in the selected month or year', () => {
  const fitness = new Set(['2024-02-28', '2024-02-29', '2024-03-01']);
  const second = new Set(['2023-02-27', '2024-02-27', '2024-02-29']);
  const totals = (period) => ['all', 'primary', 'secondary', 'both'].map(
    (filter) => groupMatchingDays(fitness, second, period, filter).count,
  );
  assert.deepEqual(totals('2024-02'), [3, 2, 2, 1]);
  assert.deepEqual(totals('2024'), [4, 3, 2, 1]);
  assert.deepEqual(totals('2025'), [0, 0, 0, 0]);
  for (const filter of ['primary', 'secondary', 'both', 'all']) {
    const { byMonth } = groupMatchingDays(fitness, second, '2024', filter);
    assert.equal(byMonth.get('2024-02').get('2024-02-29'), 'both');
  }
  const { byMonth } = groupMatchingDays(fitness, second, '2024', 'both');
  assert.deepEqual([...byMonth.keys()], ['2024-02']);
  assert.deepEqual([...byMonth.get('2024-02')], [['2024-02-29', 'both']]);
});

test('successive taps cycle through both halves without changing other dates or the saved snapshot', () => {
  const date = '2026-12-24';
  const original = { primary: ['2026-12-23'], secondary: ['2026-12-22'] };
  let current = original;
  for (const expected of ['secondary', 'primary', 'both', 'none']) {
    current = cycleDay(current, date);
    assert.equal(getDayState(current.primary.includes(date), current.secondary.includes(date)), expected);
  }
  assert.deepEqual(current, original);
  assert.deepEqual(original, { primary: ['2026-12-23'], secondary: ['2026-12-22'] });
});

test('both month layouts cover the entire year with Sunday-first weeks and no empty rows', () => {
  for (const [year, days] of [[2024, 366], [2026, 365], [2100, 365]]) {
    const months = getMonths(year);
    assert.equal(months.length, 12);
    const dates = [];
    for (const { weeks } of months) {
      for (const week of weeks) {
        assert.equal(week.length, 7);
        assert.ok(week.some((cell) => cell.date));
        week.forEach(({ date }, column) => {
          if (!date) return;
          assert.equal(new Date(date).getUTCDay(), column);
          dates.push(date);
        });
      }
    }
    assert.equal(dates.length, days);
    assert.equal(new Set(dates).size, days);
    assert.equal(dates[0], year + '-01-01');
    assert.equal(dates.at(-1), year + '-12-31');
  }
  assert.equal(getMonths(2026)[4].weeks.length, 6);
  assert.equal(getMonths(2026)[1].weeks.length, 4);
});
