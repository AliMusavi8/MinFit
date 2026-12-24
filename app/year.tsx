import React, { startTransition, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import dayjs from 'dayjs';
import { DEFAULT_SECONDARY_HABIT_NAME, getStreak, saveCheckinHistories } from '../src/lib/storage';
import { CalendarControls, CalendarView } from '../src/components/CalendarControls';
import { YearMonth } from '../src/components/YearMonth';
import { cycleDay, DayFilter, getMonths, groupMatchingDays, Histories, MonthData } from '../src/lib/calendar';
import { alpha, createThemedStyles, useHabitTheme, fonts, radius, spacing } from '../src/lib/theme';

const VISIBLE_MONTHS = 3;
const LAST_START = 12 - VISIBLE_MONTHS;
const OVERVIEW_GAP = 6;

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
  const months = useMemo(() => getMonths(year), [year]);
  const [view, setView] = useState<CalendarView>('three');
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const monthHeight = viewport.height / VISIBLE_MONTHS;
  const compact = view === 'all' && !isEditing;
  const list = useRef<FlatList<MonthData>>(null);
  const [overviewReady, setOverviewReady] = useState(false);
  const ready = loaded && monthHeight > 0;

  // Mount the overview once in idle time. Switching views then only changes
  // visibility, keeping the detailed list and its scroll position intact.
  useEffect(() => {
    if (!ready || overviewReady || isEditing) return;
    const prepare = () => startTransition(() => setOverviewReady(true));
    if (typeof requestIdleCallback === 'undefined') {
      const timer = setTimeout(prepare, 0);
      return () => clearTimeout(timer);
    }
    const handle = requestIdleCallback(prepare);
    return () => cancelIdleCallback(handle);
  }, [ready, overviewReady, isEditing]);

  // Keep the scroll position through view changes and edits without re-rendering on scroll.
  const firstMonth = useRef(Math.floor(today.month() / VISIBLE_MONTHS) * VISIBLE_MONTHS);
  const editDay = useCallback((date: string) => {
    setHistories((current) => cycleDay(current, date));
  }, []);

  useFocusEffect(useCallback(() => {
    let isActive = true;
    setIsEditing(false);
    getStreak().then((storedStreak) => {
      if (isActive) {
        startTransition(() => {
          setSecondaryHabitName(storedStreak.secondaryHabitName);
          setLoaded(true);
          const { checkinHistory: primary, secondaryCheckinHistory: secondary } = storedStreak;
          setHistories((previous) => previous.primary === primary && previous.secondary === secondary
            ? previous
            : { primary, secondary });
        });
      }
    }).catch(() => {
      if (isActive) {
        setLoaded(false);
        Alert.alert('Could not load streaks', 'Reopen the calendar to retry before editing your history.');
      }
    });
    return () => {
      isActive = false;
    };
  }, []));

  const visibleFilter = isEditing ? 'all' : filter;
  const { byMonth, count } = useMemo(
    () => groupMatchingDays(new Set(checkinHistory), new Set(secondaryCheckinHistory), String(year), visibleFilter),
    [checkinHistory, secondaryCheckinHistory, year, visibleFilter],
  );

  const monthProps = {
    filtered: visibleFilter !== 'all',
    today: todayString,
    secondaryHabitName,
    disabled: isSaving,
    onDayPress: isEditing ? editDay : undefined,
  };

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
        <CalendarControls
          filter={filter}
          onFilterChange={setFilter}
          view={view}
          onViewChange={setView}
          secondaryHabitName={secondaryHabitName}
        />
      )}

      <View
        style={styles.viewport}
        onLayout={({ nativeEvent: { layout: { width, height } } }) => {
          setViewport((old) => old.width === width && old.height === height ? old : { width, height });
        }}
      >
        {ready && !isEditing && (overviewReady || compact) && (
          <View
            style={[styles.overview, !compact && styles.hidden]}
            pointerEvents={compact ? 'auto' : 'none'}
            aria-hidden={!compact}
          >
            {months.map((month, index) => (
              <TouchableOpacity
                key={month.key}
                disabled={!compact}
                accessibilityRole="button"
                accessibilityLabel={`View ${month.title} in detail`}
                activeOpacity={0.75}
                onPress={() => {
                  firstMonth.current = Math.min(index, LAST_START);
                  list.current?.scrollToIndex({ index: firstMonth.current, animated: false });
                  setView('three');
                }}
                style={styles.overviewMonth}
              >
                <YearMonth
                  {...monthProps}
                  month={month}
                  days={byMonth.get(month.key)}
                  compact
                  width={(viewport.width - 2 * spacing.sm) / 3 - OVERVIEW_GAP}
                  height={(viewport.height - spacing.sm) / 4 - OVERVIEW_GAP}
                />
              </TouchableOpacity>
            ))}
          </View>
        )}
        {ready && (
          <FlatList
            ref={list}
            style={[styles.monthList, compact && styles.hidden]}
            pointerEvents={compact ? 'none' : 'auto'}
            aria-hidden={compact}
            key={monthHeight}
            data={months}
            initialNumToRender={VISIBLE_MONTHS}
            initialScrollIndex={firstMonth.current}
            getItemLayout={(_, index) => ({ index, length: monthHeight, offset: index * monthHeight })}
            snapToInterval={monthHeight}
            decelerationRate="fast"
            windowSize={3}
            maxToRenderPerBatch={2}
            onScroll={({ nativeEvent }) => {
              const index = Math.round(nativeEvent.contentOffset.y / monthHeight);
              firstMonth.current = Math.max(0, Math.min(index, LAST_START));
            }}
            renderItem={({ item }) => (
              <View style={[styles.monthSlot, { height: monthHeight }]}>
                <YearMonth
                  {...monthProps}
                  month={item}
                  days={byMonth.get(item.key)}
                  compact={false}
                  width={viewport.width - 2 * spacing.md}
                  height={monthHeight - spacing.sm}
                />
              </View>
            )}
          />
        )}
      </View>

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
  viewport: { flex: 1 },
  monthList: { marginHorizontal: spacing.md },
  monthSlot: { paddingBottom: spacing.sm },
  hidden: { opacity: 0, zIndex: -1 },
  overview: {
    ...StyleSheet.absoluteFill,
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: spacing.sm,
    paddingBottom: spacing.sm,
  },
  overviewMonth: { width: '33.333%', height: '25%', padding: OVERVIEW_GAP / 2 },
  editActions: {
    flexDirection: 'row',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
  },
  editAction: {
    flex: 1,
    height: 44,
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
}));
