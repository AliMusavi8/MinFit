// ─── MinFit — Streak Hook ───────────────────────────────

import { useState, useCallback } from 'react';
import { Alert } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { HabitId, StreakData } from '../types';
import * as storage from '../lib/storage';
import { hasCheckedInToday, getLiveStreak } from '../lib/streak';

const INITIAL_STREAK: StreakData = {
  currentStreak: 0,
  longestStreak: 0,
  lastCheckinDate: null,
  checkinHistory: [],
  secondaryCurrentStreak: 0,
  secondaryLongestStreak: 0,
  secondaryLastCheckinDate: null,
  secondaryCheckinHistory: [],
  secondaryHabitName: storage.DEFAULT_SECONDARY_HABIT_NAME,
};

export function useStreak() {
  const [streak, setStreak] = useState<StreakData>(INITIAL_STREAK);
  const [loading, setLoading] = useState(true);

  useFocusEffect(useCallback(() => {
    let isActive = true;
    storage.getStreak().then((data) => {
      if (isActive) {
        setStreak(data);
        setLoading(false);
      }
    }).catch(() => {
      if (isActive) {
        setLoading(false);
        Alert.alert('Could not load streaks', 'Your saved data was left untouched. Reopen Home to retry.');
      }
    });
    return () => { isActive = false; };
  }, []));

  const checkin = useCallback(async (habit: HabitId = 'primary') => {
    const updated = await storage.recordCheckin(habit);
    setStreak(updated);
    return updated;
  }, []);

  const reset = useCallback(async () => {
    const fresh = await storage.resetStreak();
    setStreak(fresh);
  }, []);

  return {
    streak,
    loading,
    checkin,
    reset,
    isCheckedInToday: hasCheckedInToday(streak),
    secondaryIsCheckedInToday: hasCheckedInToday(streak, 'secondary'),
    liveStreak: getLiveStreak(streak),
    secondaryLiveStreak: getLiveStreak(streak, 'secondary'),
  };
}
