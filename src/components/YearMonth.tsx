import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { dayLabel, DayFilter, getDayState, matchesFilter, MonthData } from '../lib/calendar';
import { createThemedStyles, fonts, radius, spacing } from '../lib/theme';
import { LiquidFill } from './LiquidFill';

const DAY_HEADERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

interface YearMonthProps {
  month: MonthData;
  compact: boolean;
  primary: ReadonlySet<string>;
  secondary: ReadonlySet<string>;
  today: string;
  filter: DayFilter;
  secondaryHabitName: string;
  onDayPress?: (date: string) => void;
  disabled: boolean;
}

export function YearMonth({
  month, compact, primary, secondary, today, filter, secondaryHabitName, onDayPress, disabled,
}: YearMonthProps) {
  const styles = useStyles();
  const editing = !compact && !!onDayPress;
  const rowStyle = [styles.row, compact && styles.compactGap];

  return (
    <View
      style={[styles.card, compact && styles.compactCard]}
      aria-hidden={compact}
      pointerEvents={compact ? 'none' : 'auto'}
    >
      <Text maxFontSizeMultiplier={1.1} style={[styles.title, compact && styles.compactTitle]}>
        {(compact ? month.title.slice(0, 3) : month.title).toUpperCase()}
      </Text>
      <View aria-hidden style={rowStyle}>
        {DAY_HEADERS.map((label, index) => (
          <Text key={index} maxFontSizeMultiplier={1.1} style={[styles.header, compact && styles.compactHeader]}>
            {label}
          </Text>
        ))}
      </View>

      {month.weeks.map((week, weekIndex) => (
        <View key={weekIndex} style={[rowStyle, styles.week]}>
          {week.map(({ date, day }, column) => {
            if (!date) return <View key={column} style={styles.cell} />;

            const state = getDayState(primary.has(date), secondary.has(date));
            const muted = !matchesFilter(state, filter);
            const future = date > today;
            const checked = !muted && state !== 'none';
            const highlight = !muted && date === today && !checked && !editing;
            const missed = !muted && !future && !checked && !highlight;
            const label = date + ', ' + (future ? 'future' : dayLabel(state, secondaryHabitName));
            const cellStyle = [
              styles.cell,
              compact && styles.compactCell,
              missed && styles.missed,
              (muted || future) && styles.inactive,
              highlight && styles.today,
              editing && !future && styles.editable,
            ];
            const content = (
              <>
                {checked && <LiquidFill borderRadius={compact ? 2 : 4} state={state} />}
                <Text
                  maxFontSizeMultiplier={1.1}
                  style={[
                    styles.number,
                    compact && styles.compactNumber,
                    checked && (state === 'both' ? styles.completeText : styles.partialText),
                    missed && styles.missedText,
                    highlight && styles.todayText,
                  ]}
                >
                  {day}
                </Text>
              </>
            );

            if (!editing || future) {
              return (
                <View
                  key={column}
                  accessible={!compact && !muted}
                  aria-hidden={muted}
                  accessibilityLabel={compact ? undefined : label}
                  style={cellStyle}
                >
                  {content}
                </View>
              );
            }

            return (
              <TouchableOpacity
                key={column}
                accessibilityRole="button"
                accessibilityLabel={label}
                accessibilityHint={`Cycle through ${secondaryHabitName} only, Fitness only, both and neither`}
                disabled={disabled}
                activeOpacity={0.65}
                onPress={() => onDayPress(date)}
                style={cellStyle}
              >
                {content}
              </TouchableOpacity>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const useStyles = createThemedStyles((colors) => ({
  card: {
    flex: 1,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    gap: 3,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.borderSelf,
  },
  compactCard: { padding: spacing.xs, gap: 2, borderRadius: radius.md },
  title: {
    color: colors.textSecondary,
    fontFamily: fonts.bold,
    fontSize: 12,
    lineHeight: 15,
    letterSpacing: 1,
  },
  compactTitle: { fontSize: 10, lineHeight: 13, textAlign: 'center' },
  row: { flexDirection: 'row', gap: 3 },
  compactGap: { gap: 2 },
  week: { flex: 1 },
  header: {
    flex: 1,
    textAlign: 'center',
    color: colors.textMuted,
    fontFamily: fonts.medium,
    fontSize: 9,
    lineHeight: 11,
  },
  compactHeader: { fontSize: 7, lineHeight: 9 },
  cell: {
    flex: 1,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactCell: { borderRadius: 2 },
  editable: { borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.18)' },
  missed: { backgroundColor: colors.danger },
  today: { borderWidth: 1, borderColor: colors.primary },
  inactive: { backgroundColor: 'rgba(255, 255, 255, 0.04)' },
  number: { color: colors.textMuted, fontFamily: fonts.medium, fontSize: 11, lineHeight: 13, zIndex: 1 },
  compactNumber: { fontSize: 6, lineHeight: 8 },
  completeText: { color: colors.bg, fontFamily: fonts.bold },
  partialText: {
    color: '#ffffff',
    fontFamily: fonts.bold,
    textShadowColor: '#000000',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 2,
  },
  missedText: { color: '#ffffff', fontFamily: fonts.bold },
  todayText: { color: colors.primary, fontFamily: fonts.bold },
}));
