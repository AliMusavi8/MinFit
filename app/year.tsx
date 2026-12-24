import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Alert, FlatList, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import dayjs, { Dayjs } from 'dayjs';
import { DEFAULT_SECONDARY_HABIT_NAME, getStreak, saveCheckinHistories } from '../src/lib/storage';
import { CalendarFilter } from '../src/components/CalendarFilter';
import { countMatchingDays, cycleDay, dayLabel, DayFilter, getDayState, Histories, matchesFilter } from '../src/lib/calendar';
import { alpha, createThemedStyles, useHabitTheme, fonts, radius, spacing } from '../src/lib/theme';
import { LiquidFill } from '../src/components/LiquidFill';

const DAY_HEADERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

interface CalendarCell {
  day: number | null;
  date: string | null;
}

interface MonthData {
  key: string;
  title: string;
  weeks: CalendarCell[][];
}

interface MonthRow {
  key: string;
  months: MonthData[];
}

function getMonthCells(month: Dayjs): CalendarCell[][] {
  const cells: CalendarCell[] = [];

  for (let index = 0; index < month.startOf('month').day(); index += 1) {
    cells.push({ day: null, date: null });
  }

  for (let day = 1; day <= month.daysInMonth(); day += 1) {
    cells.push({ day, date: month.date(day).format('YYYY-MM-DD') });
  }

  while (cells.length < 42) {
    cells.push({ day: null, date: null });
  }

  return Array.from({ length: 6 }, (_, index) => cells.slice(index * 7, index * 7 + 7));
}

function getMonthRows(year: number): MonthRow[] {
  const months = Array.from({ length: 12 }, (_, monthIndex) => {
    const month = dayjs().year(year).month(monthIndex).startOf('month');
    return {
      key: month.format('YYYY-MM'),
      title: month.format('MMM').toUpperCase(),
      weeks: getMonthCells(month),
    };
  });

  return Array.from({ length: 6 }, (_, rowIndex) => ({
    key: String(rowIndex),
    months: months.slice(rowIndex * 2, rowIndex * 2 + 2),
  }));
}

export default function YearScreen() {
  const styles = useStyles();
  const { colors } = useHabitTheme();
  const [filter, setFilter] = useState<DayFilter>('all');
  const [secondaryHabitName, setSecondaryHabitName] = useState(DEFAULT_SECONDARY_HABIT_NAME);
  const [loaded, setLoaded] = useState(false);
  const router = useRouter();
  const [histories, setHistories] = useState<Histories>({ primary: [], secondary: [] });
  const { primary: checkinHistory, secondary: secondaryCheckinHistory } = histories;
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const originalHistories = useRef(histories);
  const today = dayjs();
  const year = today.year();
  const todayString = today.format('YYYY-MM-DD');
  const monthRows = useMemo(() => getMonthRows(year), [year]);

  useFocusEffect(useCallback(() => {
    let isActive = true;
    setIsEditing(false);
    setLoaded(false);
    getStreak().then((storedStreak) => {
      if (isActive) {
        setSecondaryHabitName(storedStreak.secondaryHabitName);
        setLoaded(true);
        setHistories({ primary: storedStreak.checkinHistory, secondary: storedStreak.secondaryCheckinHistory });
      }
    });
    return () => { isActive = false; };
  }, []));

  const historySet = useMemo(() => new Set(checkinHistory), [checkinHistory]);
  const secondaryHistorySet = useMemo(
    () => new Set(secondaryCheckinHistory),
    [secondaryCheckinHistory],
  );
  const visibleFilter = isEditing ? 'all' : filter;
  const count = countMatchingDays(historySet, secondaryHistorySet, String(year), visibleFilter);

  const handleEditPress = () => {
    Alert.alert(
      'Edit consistency?',
      'Are you sure you want to make changes to your habit history?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Continue',
          onPress: () => {
            originalHistories.current = histories;
            setIsEditing(true);
          },
        },
      ],
    );
  };

  const handleConfirm = async () => {
    setIsSaving(true);
    try {
      const updated = await saveCheckinHistories(checkinHistory, secondaryCheckinHistory);
      setHistories({ primary: updated.checkinHistory, secondary: updated.secondaryCheckinHistory });
      setIsEditing(false);
    } catch {
      Alert.alert('Could not save changes', 'Your consistency changes could not be saved. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDiscard = () => {
    setHistories(originalHistories.current);
    setIsEditing(false);
  };

  const handleBackPress = () => {
    if (isEditing) handleDiscard();
    router.back();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Back to home"
          activeOpacity={0.7}
          style={styles.backButton}
          onPress={handleBackPress}
        >
          <Svg width={26} height={26} viewBox="0 0 24 24" fill="none">
            <Path
              d="M15 18l-6-6 6-6"
              stroke={colors.primary}
              strokeWidth={2.4}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </Svg>
        </TouchableOpacity>
        <View style={styles.headerTitle}>
          <Text style={styles.title}>YEARLY CONSISTENCY</Text>
          <Text accessibilityLiveRegion="polite" style={styles.subtitle}>
            {year} · {count} {visibleFilter === 'all' ? 'ACTIVE' : 'MATCHING'} {count === 1 ? 'DAY' : 'DAYS'}
          </Text>
        </View>
        {loaded && !isEditing && (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Edit consistency"
            activeOpacity={0.7}
            style={styles.editButton}
            onPress={handleEditPress}
          >
            <Text style={styles.editButtonText}>EDIT</Text>
          </TouchableOpacity>
        )}
      </View>

      {isEditing ? (
        <View style={styles.editNotice}>
          <Text style={styles.editNoticeText}>TAP A DAY TO CYCLE THROUGH</Text>
          <Text style={styles.editNoticeText}>MISSED &gt; PURPLE &gt; GREEN &gt; BOTH</Text>
        </View>
      ) : (
        <View style={styles.filters}>
          <CalendarFilter value={filter} onChange={setFilter} secondaryHabitName={secondaryHabitName} />
        </View>
      )}
      <FlatList
        data={monthRows}
        extraData={[visibleFilter, isEditing, histories]}
        keyExtractor={(row) => row.key}
        contentContainerStyle={[styles.content, isEditing && styles.contentEditing]}
        initialNumToRender={2}
        maxToRenderPerBatch={2}
        windowSize={3}
        removeClippedSubviews={false}
        showsVerticalScrollIndicator={false}
        renderItem={({ item: row }) => (
          <View style={styles.monthRow}>
            {row.months.map((month) => (
              <View key={month.key} style={styles.monthCard}>
                <Text style={styles.monthTitle}>{month.title}</Text>
                <View style={styles.weekRow}>
                  {DAY_HEADERS.map((label, index) => (
                    <Text key={index} style={styles.dayHeader}>{label}</Text>
                  ))}
                </View>

                {month.weeks.map((week, weekIndex) => (
                  <View key={weekIndex} style={styles.weekRow}>
                    {week.map((cell, dayIndex) => {
                      if (!cell.date || cell.day === null) {
                        return <View key={dayIndex} style={styles.dayCell} />;
                      }

                      const dateString = cell.date;
                      const primaryIsCheckedIn = historySet.has(dateString);
                      const secondaryIsCheckedIn = secondaryHistorySet.has(dateString);
                      const state = getDayState(primaryIsCheckedIn, secondaryIsCheckedIn);
                      const muted = !matchesFilter(state, visibleFilter);
                      const hasCheckin = !muted && state !== 'none';
                      const isComplete = state === 'both';
                      const isToday = dateString === todayString;
                      const isFuture = dateString > todayString;
                      const missed = !muted && !hasCheckin && !isFuture && (!isToday || isEditing);
                      const highlightToday = !muted && isToday && !hasCheckin && !isEditing;
                      const label = dateString + ', ' + (isFuture ? 'future' : dayLabel(state, secondaryHabitName));
                      const dayStyle = [
                        styles.dayCell,
                        missed && styles.missedDay,
                        (muted || isFuture) && styles.futureDay,
                        isEditing && !isFuture && styles.editableDay,
                      ];
                      const dayContent = (
                        <>
                          {highlightToday && (
                            <View collapsable={false} pointerEvents="none" style={styles.today} />
                          )}
                          {hasCheckin && (
                            <LiquidFill borderRadius={4} state={state} />
                          )}
                          <View collapsable={false} pointerEvents="none" style={styles.dayForeground}>
                            <Text
                              style={[
                                styles.dayText,
                                hasCheckin && isComplete && styles.checkedDayText,
                                hasCheckin && !isComplete && styles.halfDayText,
                                missed && styles.missedDayText,
                                highlightToday && styles.todayText,
                              ]}
                            >
                              {cell.day}
                            </Text>
                          </View>
                        </>
                      );

                      if (!isEditing || isFuture) {
                        return (
                          <View
                            key={dayIndex}
                            accessible={!muted}
                            aria-hidden={muted}
                            accessibilityLabel={label}
                            style={dayStyle}
                          >
                            {dayContent}
                          </View>
                        );
                      }

                      return (
                        <TouchableOpacity
                          key={dayIndex}
                          accessibilityRole="button"
                          accessibilityLabel={label}
                          accessibilityHint="Cycle through secondary only, Fitness only, both and neither"
                          disabled={isSaving}
                          activeOpacity={0.65}
                          onPress={() => setHistories((current) => cycleDay(current, dateString))}
                          style={dayStyle}
                        >
                          {dayContent}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                ))}
              </View>
            ))}
          </View>
        )}
      />

      {isEditing && (
        <View style={styles.editActions}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Discard consistency changes"
            activeOpacity={0.75}
            disabled={isSaving}
            style={[styles.editAction, styles.discardButton, isSaving && styles.editActionDisabled]}
            onPress={handleDiscard}
          >
            <Text style={[styles.editActionText, styles.discardButtonText]}>DISCARD</Text>
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Confirm consistency changes"
            activeOpacity={0.75}
            disabled={isSaving}
            style={[styles.editAction, styles.confirmButton, isSaving && styles.editActionDisabled]}
            onPress={() => { void handleConfirm(); }}
          >
            <Text style={[styles.editActionText, styles.confirmButtonText]}>
              {isSaving ? 'SAVING…' : 'CONFIRM'}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

const useStyles = createThemedStyles((colors) => ({
  safeArea: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  headerTitle: {
    flex: 1,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.borderSelf,
  },
  editButton: {
    minWidth: 54,
    height: 36,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: alpha(colors.primary, 0.28),
    backgroundColor: alpha(colors.primary, 0.05),
  },
  editButtonText: {
    color: colors.primary,
    fontFamily: fonts.bold,
    fontSize: 9,
    letterSpacing: 1,
  },
  editNotice: {
    alignSelf: 'center',
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: alpha(colors.primary, 0.08),
    borderWidth: 1,
    borderColor: alpha(colors.primary, 0.18),
  },
  editNoticeText: {
    textAlign: 'center',
    color: colors.primary,
    fontFamily: fonts.bold,
    fontSize: 9,
    letterSpacing: 0.8,
  },
  title: {
    color: colors.text,
    fontFamily: fonts.bold,
    fontSize: 15,
    letterSpacing: 1.5,
  },
  subtitle: {
    marginTop: 3,
    color: colors.textMuted,
    fontFamily: fonts.medium,
    fontSize: 10,
    letterSpacing: 0.8,
  },
  filters: { paddingHorizontal: spacing.md },
  content: { paddingHorizontal: spacing.md, paddingBottom: spacing.xl },
  contentEditing: {
    paddingBottom: 120,
  },
  editActions: {
    position: 'absolute',
    right: spacing.md,
    bottom: spacing.md,
    left: spacing.md,
    flexDirection: 'row',
    gap: spacing.md,
  },
  editAction: {
    flex: 1,
    height: 48,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  discardButton: {
    backgroundColor: colors.danger,
    borderColor: colors.danger,
  },
  confirmButton: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  editActionDisabled: {
    opacity: 0.55,
  },
  editActionText: {
    fontFamily: fonts.bold,
    fontSize: 11,
    letterSpacing: 1.2,
  },
  discardButtonText: {
    color: '#ffffff',
  },
  confirmButtonText: {
    color: colors.bg,
  },
  monthRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  monthCard: {
    width: '49%',
    padding: spacing.sm,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.borderSelf,
  },
  monthTitle: {
    marginBottom: spacing.sm,
    color: colors.textSecondary,
    fontFamily: fonts.bold,
    fontSize: 10,
    letterSpacing: 1,
  },
  weekRow: { flexDirection: 'row', gap: 3, marginBottom: 3 },
  dayHeader: {
    flex: 1,
    textAlign: 'center',
    color: colors.textMuted,
    fontFamily: fonts.medium,
    fontSize: 6,
  },
  dayCell: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editableDay: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
  },
  missedDay: { backgroundColor: colors.danger },
  today: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  futureDay: { backgroundColor: 'rgba(255, 255, 255, 0.04)' },
  dayForeground: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
    elevation: 1,
  },
  dayText: { color: colors.textMuted, fontFamily: fonts.medium, fontSize: 7 },
  checkedDayText: { color: colors.bg, fontFamily: fonts.bold },
  halfDayText: {
    color: '#ffffff',
    fontFamily: fonts.bold,
    textShadowColor: '#000000',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 2,
  },
  missedDayText: { color: '#ffffff', fontFamily: fonts.bold },
  todayText: { color: colors.primary, fontFamily: fonts.bold },
}));
