import assert from 'node:assert/strict';
import test from 'node:test';
import { countMatchingDays, cycleDay, getDayState, matchesFilter } from '../src/lib/calendar.ts';

test('each half-day filter excludes full days and the other half', () => {
  for (const [fitness, second, expected] of [
    [false, false, 'none'],
    [true, false, 'primary'],
    [false, true, 'secondary'],
    [true, true, 'both'],
  ]) {
    const state = getDayState(fitness, second);
    assert.equal(state, expected);
    assert.ok(matchesFilter(state, 'all'));
    for (const filter of ['primary', 'secondary', 'both']) {
      assert.equal(matchesFilter(state, filter), expected === filter);
    }
  }
});

test('active and filtered totals count distinct dates in the selected month or year', () => {
  const fitness = new Set(['2024-02-28', '2024-02-29', '2024-03-01']);
  const second = new Set(['2023-02-27', '2024-02-27', '2024-02-29']);
  const totals = (period) => ['all', 'primary', 'secondary', 'both'].map(
    (filter) => countMatchingDays(fitness, second, period, filter),
  );
  assert.deepEqual(totals('2024-02'), [3, 1, 1, 1]);
  assert.deepEqual(totals('2024'), [4, 2, 1, 1]);
  assert.deepEqual(totals('2025'), [0, 0, 0, 0]);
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
