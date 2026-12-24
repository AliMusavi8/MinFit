import React, { useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, LayoutAnimation } from 'react-native';
import dayjs from 'dayjs';
import { dayLabel, getMonth, getDayState } from '../lib/calendar';
import { alpha, createThemedStyles, habitColors, fonts, spacing, radius } from '../lib/theme';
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
  const styles = useStyles();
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
      duration: 320,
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
        {weeksList.map((week, wi) => (
          <View key={wi} style={styles.weekRow}>
            {week.map((cell, ci) => {
              const active = cell.state !== 'none';
              const missed = !active && !cell.isToday && !cell.isFuture;
              const highlightToday = cell.isToday && !active;
              const showYearButton = Boolean(
                onViewYear
                && wi === weeksList.length - 1
                && ci === week.length - 1
                && cell.day === null
                && week[ci - 1]?.day === null
              );

              return (
                <View key={ci} style={styles.cellWrapper}>
                  {cell.day !== null ? (
                    <>
                      {active && (
                        <View style={[
                          styles.cellGlow,
                          cell.state === 'secondary' && styles.secondaryGlow,
                          cell.state === 'both' && styles.bothGlow,
                        ]} />
                      )}
                      <View
                        accessible
                        accessibilityLabel={cell.dateStr + ', ' + (cell.isFuture ? 'future' : dayLabel(cell.state, secondaryHabitName))}
                        style={[
                          styles.cell,
                          cell.isFuture && !active && styles.cellFuture,
                          missed && styles.cellMissed,
                        ]}
                      >
                        {highlightToday && (
                          <View collapsable={false} pointerEvents="none" style={styles.cellToday} />
                        )}
                        {active && (
                          <LiquidFill borderRadius={8} state={cell.state} />
                        )}
                        <View collapsable={false} pointerEvents="none" style={styles.cellForeground}>
                          <Text
                            style={[
                              styles.cellText,
                              active && cell.state === 'both' && styles.cellTextActive,
                              active && cell.state !== 'both' && styles.cellTextHalf,
                              highlightToday && styles.cellTextToday,
                              cell.isFuture && !active && styles.cellTextFuture,
                              missed && styles.cellTextMissed,
                            ]}
                          >
                            {cell.day}
                          </Text>
                        </View>
                      </View>
                    </>
                  ) : showYearButton ? (
                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityLabel="View yearly consistency"
                      activeOpacity={0.7}
                      style={styles.yearButton}
                      onPress={onViewYear}
                    >
                      <Text style={styles.yearButtonText}>12 MONTHS</Text>
                    </TouchableOpacity>
                  ) : (
                    <View style={styles.cellEmpty} />
                  )}
                </View>
              );
            })}
          </View>
        ))}

        {onViewYear && weeksList[weeksList.length - 1][5].day !== null && (
          <View style={styles.weekRow}>
            {DAY_HEADERS.map((_, index) => (
              <View key={index} style={styles.cellWrapper}>
                {index === 6 ? (
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel="View yearly consistency"
                    activeOpacity={0.7}
                    style={styles.yearButton}
                    onPress={onViewYear}
                  >
                    <Text style={styles.yearButtonText}>12 MONTHS</Text>
                  </TouchableOpacity>
                ) : (
                  <View style={styles.cellEmpty} />
                )}
              </View>
            ))}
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

const CELL_SIZE = 36;

const useStyles = createThemedStyles((colors) => ({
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
    width: CELL_SIZE,
    height: CELL_SIZE,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellGlow: {
    position: 'absolute',
    width: CELL_SIZE + 6,
    height: CELL_SIZE + 6,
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
  cellEmpty: {
    width: CELL_SIZE,
    height: CELL_SIZE,
  },
  yearButton: {
    width: CELL_SIZE * 2 + spacing.sm,
    height: CELL_SIZE,
    transform: [{ translateX: -(CELL_SIZE + spacing.sm) / 2 }],
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: alpha(colors.primary, 0.06),
    borderWidth: 1,
    borderColor: alpha(colors.primary, 0.35),
  },
  yearButtonText: {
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
