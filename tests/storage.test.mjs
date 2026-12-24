import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import dayjs from 'dayjs';
import ts from 'typescript';

// Compile the app modules once. Each test gets a fresh storage cache and no native bridge.
function compile(name) {
  const source = readFileSync(new URL(`../src/lib/${name}.ts`, import.meta.url), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  });
  const run = new Function('exports', 'require', outputText);
  return (imports) => {
    const exports = {};
    run(exports, (id) => {
      assert.ok(Object.hasOwn(imports, id), `Unexpected import ${id}`);
      return imports[id];
    });
    return exports;
  };
}

const streak = compile('streak')({ dayjs });
const loadStorage = compile('storage');
const key = '@flownote/streak';

function openStorage(t, saved) {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 11, 24, 12) });
  const data = new Map([[key, JSON.stringify(saved)]]);
  const set = t.mock.fn((key, value) => { data.set(key, value); });
  const storage = loadStorage({
    './streak': streak,
    '@react-native-async-storage/async-storage': {
      async getItem(key) { return data.get(key) ?? null; },
      async setItem(key, value) { set(key, value); },
      async multiSet(rows) { for (const [key, value] of rows) set(key, value); },
      async multiRemove(keys) { for (const key of keys) data.delete(key); },
    },
  });
  return { storage, data, set };
}

const single = {
  currentStreak: 2,
  longestStreak: 2,
  lastCheckinDate: '2026-12-23',
  checkinHistory: ['2026-12-22', '2026-12-23'],
};
const dual = {
  ...single,
  secondaryCurrentStreak: 1,
  secondaryLongestStreak: 2,
  secondaryLastCheckinDate: '2026-12-23',
  secondaryCheckinHistory: ['2026-12-16', '2026-12-17', '2026-12-23'],
  secondaryHabitName: 'Reading',
};

test('upgrading keeps both habits through check-ins and a backup restore', async (t) => {
  const { storage, data, set } = openStorage(t, dual);
  const original = await storage.getStreak();
  assert.deepEqual(original, dual);
  assert.equal(set.mock.callCount(), 0);

  const primary = {
    ...dual,
    currentStreak: 3,
    longestStreak: 3,
    lastCheckinDate: '2026-12-24',
    checkinHistory: [...single.checkinHistory, '2026-12-24'],
  };
  await storage.recordCheckin();
  assert.deepEqual(await storage.getStreak(), primary);
  await storage.recordCheckin('secondary');
  const both = {
    ...primary,
    secondaryCurrentStreak: 2,
    secondaryLastCheckinDate: '2026-12-24',
    secondaryCheckinHistory: [...dual.secondaryCheckinHistory, '2026-12-24'],
  };
  assert.deepEqual(JSON.parse(data.get(key)), both);
  assert.deepEqual(original, dual);

  const backup = JSON.stringify(await storage.createMinFitBackup());
  await storage.clearMinFitData();
  assert.deepEqual((await storage.getStreak()).checkinHistory, []);
  await storage.restoreMinFitBackup(JSON.parse(backup));
  assert.deepEqual(await storage.getStreak(), both);
});

test('legacy single-habit data gains empty secondary fields without a write', async (t) => {
  const { storage, data, set } = openStorage(t, single);
  assert.deepEqual(await storage.getStreak(), {
    ...single,
    secondaryCurrentStreak: 0,
    secondaryLongestStreak: 0,
    secondaryLastCheckinDate: null,
    secondaryCheckinHistory: [],
    secondaryHabitName: 'SECOND HABIT',
  });
  assert.equal(set.mock.callCount(), 0);
  assert.equal(data.get(key), JSON.stringify(single));
});

test('cached streak refreshes when storage changes or a new local day begins', async (t) => {
  const { storage, data } = openStorage(t, dual);
  const first = await storage.getStreak();
  assert.equal(await storage.getStreak(), first);
  data.set(key, JSON.stringify({ ...dual, secondaryHabitName: 'Yoga' }));
  const renamed = await storage.getStreak();
  assert.equal(renamed.secondaryHabitName, 'Yoga');
  t.mock.timers.tick(24 * 60 * 60 * 1000);
  const tomorrow = await storage.getStreak();
  assert.notEqual(tomorrow, renamed);
  assert.deepEqual(tomorrow, renamed);
});

test('read failures and damaged records cannot turn into empty saves', async (t) => {
  const { storage, data, set } = openStorage(t, dual);
  await storage.getStreak();
  const read = t.mock.method(data, 'get', () => { throw new Error('Storage unavailable'); });
  await assert.rejects(storage.recordCheckin(), /Storage unavailable/);
  read.mock.restore();
  assert.equal(data.get(key), JSON.stringify(dual));

  for (const raw of ['', '{', 'null', '{}', JSON.stringify({ ...dual, checkinHistory: null })]) {
    data.set(key, raw);
    await assert.rejects(storage.recordCheckin('secondary'));
    await assert.rejects(storage.saveSecondaryHabitName('Yoga'));
    await assert.rejects(storage.saveCheckinHistories([], []));
    assert.equal(data.get(key), raw);
  }
  assert.equal(set.mock.callCount(), 0);
});

test('the first check-in works without a prior screen load and duplicate taps do not write again', async (t) => {
  const { storage, data, set } = openStorage(t, dual);
  const updated = await storage.recordCheckin();
  assert.deepEqual(updated.secondaryCheckinHistory, dual.secondaryCheckinHistory);
  assert.deepEqual(updated.checkinHistory, [...single.checkinHistory, '2026-12-24']);
  await storage.recordCheckin();
  assert.equal(set.mock.callCount(), 1);
  data.delete(key);
  const fresh = await storage.recordCheckin('secondary');
  assert.deepEqual(fresh.checkinHistory, []);
  assert.deepEqual(fresh.secondaryCheckinHistory, ['2026-12-24']);
});
