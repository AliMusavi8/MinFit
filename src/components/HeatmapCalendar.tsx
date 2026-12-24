import React, { useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, LayoutAnimation } from 'react-native';
import dayjs from 'dayjs';
import { dayLabel, getMonth, getDayState, type DayState } from '../lib/calendar';
import { alpha, createHabitStyles, habitColors, fonts, spacing, radius, useHabitTheme } from '../lib/theme';
import { LiquidFill } from './LiquidFill';

interface HeatmapCalendarProps {
  checkinHistory: string[];
  secondaryHabitName: string;
  secondaryCheckinHistory?: string[];
  weeks?: number;
  onExpand?: () => void;
  onCollapse?: () => void;
  onViewYear?: () => void;
  onLayoutChange?: (height: number, isExpanded: boolean) => void;
}

const DAY_HEADERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export function HeatmapCalendar({
  checkinHistory,
  secondaryHabitName,
  secondaryCheckinHistory = [],
  onExpand,
  onCollapse,
  onViewYear,
  onLayoutChange,
}: HeatmapCalendarProps) {
  const { activeHabit } = useHabitTheme();
  const styles = calendarStyles[activeHabit];
  const [isExpanded, setIsExpanded] = useState(false);
  const today = dayjs();
  const todayString = today.format('YYYY-MM-DD');
  const monthKey = todayString.slice(0, 7);
  const weeksList = useMemo(() => {
    if (!isExpanded) return [];
    const primary = new Set(checkinHistory);
    const secondary = new Set(secondaryCheckinHistory);
    const { weeks } = getMonth(dayjs(monthKey + '-01'));
    return weeks.map((week) => week.map(({ day, date }) => ({
      day,
      dateStr: date,
      state: date ? getDayState(primary.has(date), secondary.has(date)) : 'none' as const,
      isToday: date === todayString,
      isFuture: date !== null && date > todayString,
    })));
  }, [isExpanded, todayString, monthKey, checkinHistory, secondaryCheckinHistory]);

  const toggleExpanded = () => {
    LayoutAnimation.configureNext({
      duration: 180,
      create: {
        type: LayoutAnimation.Types.easeInEaseOut,
        property: LayoutAnimation.Properties.opacity,
      },
      update: {
        type: LayoutAnimation.Types.easeInEaseOut,
      },
      delete: {
        type: LayoutAnimation.Types.easeInEaseOut,
        property: LayoutAnimation.Properties.opacity,
      },
    });
    if (isExpanded) {
      onCollapse?.();
    } else {
      onExpand?.();
    }
    setIsExpanded(!isExpanded);
  };

  const renderMonthGrid = () => {
    const fitsLastWeek = weeksList[weeksList.length - 1][5].day === null;
    const yearButton = onViewYear && (
      <View style={styles.yearSlot}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="View yearly consistency"
          activeOpacity={0.7}
          style={styles.yearButton}
          onPress={onViewYear}
        >
          <Text adjustsFontSizeToFit numberOfLines={1} style={styles.yearButtonText}>12 MONTHS</Text>
        </TouchableOpacity>
      </View>
    );

    return (
      <View style={styles.monthSection}>
        {/* Day headers */}
        <View style={styles.dayHeaderRow}>
          {DAY_HEADERS.map((label, i) => (
            <View key={i} style={styles.dayHeaderCell}>
              <Text style={styles.dayHeaderText}>{label}</Text>
            </View>
          ))}
        </View>

        {/* Calendar grid */}
        {weeksList.map((week, wi) => {
          const showButton = yearButton && fitsLastWeek && wi === weeksList.length - 1;
          const days = showButton ? week.slice(0, -2) : week;
          return (
            <View key={wi} style={styles.weekRow}>
              {days.map((cell, ci) => cell.day === null
                ? <View key={ci} style={styles.cellWrapper} />
                : <CalendarDay
                    key={ci}
                    {...cell}
                    secondaryHabitName={secondaryHabitName}
                    styles={cell.state === 'both' || (cell.state === 'none' && (cell.isToday || cell.isFuture))
                      ? styles
                      : calendarStyles.primary}
                  />
              )}
              {showButton && yearButton}
            </View>
          );
        })}

        {yearButton && !fitsLastWeek && (
          <View style={styles.weekRow}>
            <View style={styles.yearSpacer} />
            {yearButton}
          </View>
        )}
      </View>
    );
  };

  return (
    <View
      style={styles.container}
      onLayout={(event) => onLayoutChange?.(event.nativeEvent.layout.height, isExpanded)}
    >
      {/* Header */}
      <View style={[styles.headerRow, { marginBottom: isExpanded ? spacing.lg : 0 }]}>
        <View style={styles.titleContainer}>
          <View style={styles.titleColumn}>
            <Text style={styles.titleText}>MONTHLY</Text>
            <Text style={styles.titleText}>CONSISTENCY</Text>
          </View>
          <View style={styles.monthColumn}>
            <Text style={styles.monthText}>{today.format('MMMM')}</Text>
            <Text style={styles.yearText}>{today.year()}</Text>
          </View>
        </View>
        <TouchableOpacity
          style={[
            styles.expandButton,
            isExpanded && styles.collapseButton,
          ]}
          accessibilityRole="button"
          accessibilityState={{ expanded: isExpanded }}
          onPress={toggleExpanded}
        >
          <Text style={[
            styles.expandButtonText,
            isExpanded && styles.collapseButtonText,
          ]}>
            {isExpanded ? 'COLLAPSE' : 'EXPAND'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Render Current Month Grid if Expanded */}
      {isExpanded && renderMonthGrid()}
    </View>
  );
}

interface CalendarDayProps {
  styles: typeof calendarStyles.primary;
  day: number | null;
  dateStr: string | null;
  state: DayState;
  isToday: boolean;
  isFuture: boolean;
  secondaryHabitName: string;
}

const CalendarDay = React.memo(function CalendarDay({ styles, secondaryHabitName, ...dayInfo }: CalendarDayProps) {
  const active = dayInfo.state !== 'none';
  const missed = !active && !dayInfo.isToday && !dayInfo.isFuture;
  const highlightToday = dayInfo.isToday && !active;

  return (
    <View style={styles.cellWrapper}>
      {active && (
        <View style={[
          styles.cellGlow,
          dayInfo.state === 'secondary' && styles.secondaryGlow,
          dayInfo.state === 'both' && styles.bothGlow,
        ]} />
      )}
      <View
        accessible
        accessibilityLabel={dayInfo.dateStr + ', ' + (dayInfo.isFuture ? 'future' : dayLabel(dayInfo.state, secondaryHabitName))}
        style={[
          styles.cell,
          dayInfo.isFuture && !active && styles.cellFuture,
          missed && styles.cellMissed,
        ]}
      >
        {highlightToday && (
          <View collapsable={false} pointerEvents="none" style={styles.cellToday} />
        )}
        {active && (
          <LiquidFill borderRadius={8} state={dayInfo.state} />
        )}
        <View collapsable={false} pointerEvents="none" style={styles.cellForeground}>
          <Text
            style={[
              styles.cellText,
              active && dayInfo.state === 'both' && styles.cellTextActive,
              active && dayInfo.state !== 'both' && styles.cellTextHalf,
              highlightToday && styles.cellTextToday,
              dayInfo.isFuture && !active && styles.cellTextFuture,
              missed && styles.cellTextMissed,
            ]}
          >
            {dayInfo.day}
          </Text>
        </View>
      </View>
    </View>
  );
});

const CELL_SIZE = 36;

const calendarStyles = createHabitStyles((colors) => ({
  container: {
    marginHorizontal: spacing.lg,
    backgroundColor: colors.surfaceSubtle,
    borderRadius: radius.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.borderSelf,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  titleColumn: {
    flexDirection: 'column',
  },
  titleText: {
    fontSize: 12,
    fontFamily: fonts.bold,
    color: colors.text,
    letterSpacing: 1.5,
    lineHeight: 15,
  },
  monthColumn: {
    flexDirection: 'column',
    justifyContent: 'center',
  },
  monthText: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: '500',
    fontFamily: fonts.medium,
    lineHeight: 14,
  },
  yearText: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: '500',
    fontFamily: fonts.medium,
    lineHeight: 14,
  },
  expandButton: {
    backgroundColor: alpha(colors.primary, 0.04),
    borderWidth: 1,
    borderColor: alpha(colors.primary, 0.25),
    borderRadius: radius.md,
    width: 84,
    height: 38,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  collapseButton: {
    backgroundColor: 'rgba(220, 20, 60, 0.06)',
    borderColor: 'rgba(220, 20, 60, 0.3)',
  },
  expandButtonText: {
    color: colors.primary,
    fontSize: 9,
    fontWeight: '700',
    fontFamily: fonts.bold,
    letterSpacing: 1,
    textAlign: 'center',
  },
  collapseButtonText: {
    color: colors.danger,
  },
  monthSection: {
    marginBottom: spacing.md,
  },
  dayHeaderRow: {
    flexDirection: 'row',
    marginBottom: spacing.sm,
  },
  dayHeaderCell: {
    flex: 1,
    alignItems: 'center',
  },
  dayHeaderText: {
    fontSize: 10,
    color: colors.textMuted,
    textTransform: 'uppercase',
    fontWeight: '500',
    fontFamily: fonts.medium,
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: spacing.xs + 2,
  },
  cellWrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cell: {
    width: '90%',
    maxWidth: CELL_SIZE,
    aspectRatio: 1,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellGlow: {
    position: 'absolute',
    width: '100%',
    maxWidth: CELL_SIZE + 6,
    aspectRatio: 1,
    borderRadius: 10,
    backgroundColor: alpha(habitColors.primary, 0.14),
  },
  secondaryGlow: {
    backgroundColor: alpha(habitColors.secondary, 0.14),
  },
  bothGlow: { backgroundColor: 'rgba(255, 255, 255, 0.12)' },
  cellToday: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  cellFuture: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
  },
  cellMissed: {
    backgroundColor: colors.danger,
    shadowColor: colors.danger,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.45,
    shadowRadius: 6,
    elevation: 4,
  },
  yearSpacer: { flex: 5 },
  yearSlot: {
    flex: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  yearButton: {
    width: '95%',
    maxWidth: CELL_SIZE * 2 + spacing.sm,
    height: CELL_SIZE,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: alpha(colors.primary, 0.06),
    borderWidth: 1,
    borderColor: alpha(colors.primary, 0.35),
  },
  yearButtonText: {
    width: '100%',
    textAlign: 'center',
    includeFontPadding: false,
    color: colors.primary,
    fontSize: 11,
    fontFamily: fonts.bold,
    letterSpacing: 0.4,
  },
  cellForeground: {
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
  cellText: {
    fontSize: 11,
    fontWeight: '600',
    fontFamily: fonts.semibold,
    color: '#3E3E4E', // Muted dark grey for future days
  },
  cellTextActive: {
    color: colors.bg,
    fontWeight: '700',
  },
  cellTextHalf: {
    color: '#ffffff',
    fontWeight: '700',
    textShadowColor: '#000000',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 3,
  },
  cellTextToday: {
    color: colors.primary,
    fontWeight: '700',
  },
  cellTextFuture: {
    color: colors.textMuted,
  },
  cellTextMissed: {
    color: '#ffffff', // High contrast white text on crimson red
    fontWeight: '700',
  },
}));
