import React from 'react';
import { PixelRatio, Text, TouchableOpacity, View } from 'react-native';
import { dayLabel, DayState, MonthData } from '../lib/calendar';
import { createThemedStyles, fonts, habitColors, radius } from '../lib/theme';
import { LiquidFill } from './LiquidFill';

const DAY_HEADERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

interface YearMonthProps {
  month: MonthData;
  width: number;
  height: number;
  compact: boolean;
  days?: ReadonlyMap<string, DayState>;
  today: string;
  filtered: boolean;
  secondaryHabitName: string;
  onDayPress?: (date: string) => void;
  disabled: boolean;
}

export const YearMonth = React.memo(function YearMonth({
  month, width, height, compact, days, today, filtered, secondaryHabitName, onDayPress, disabled,
}: YearMonthProps) {
  const styles = useStyles();
  const editing = !compact && !!onDayPress;
  const padding = compact ? 2 : 5;
  const gap = compact ? 1 : 2;
  const headerHeight = compact ? 9 : 12;
  const titleSpace = compact ? 14 : 52;
  const inset = 2 * (padding + 1); // Include the card border.
  const gridWidth = width - inset - (compact ? 0 : titleSpace);
  const gridHeight = height - inset - (compact ? titleSpace : 0);

  // Allow six weeks in every grid so day sizes stay consistent across months.
  const available = Math.min((gridWidth - 6 * gap) / 7, (gridHeight - headerHeight - 6 * gap) / 6);
  const scale = PixelRatio.get();
  const side = Math.max(1, Math.floor(available * scale) / scale);
  const square = { width: side, height: side };
  const row = compact ? styles.row : [styles.row, { justifyContent: 'center' as const, gap }];
  const rowStyle = [row, { height: side }];
  const headerStyle = [styles.header, { width: side, fontSize: compact ? 7 : 9, lineHeight: headerHeight }];
  const numberStyle = [styles.number, {
    fontSize: Math.min(compact ? 8 : 13, side * 0.54),
    lineHeight: side,
  }];
  const titleStyle = compact ? { height: titleSpace, fontSize: 10 } : { width: titleSpace, fontSize: 13 };

  return (
    <View
      style={[styles.card, { width, height, padding }, compact && styles.compactCard]}
      aria-hidden={compact}
      pointerEvents={compact ? 'none' : 'auto'}
    >
      <Text accessibilityLabel={month.title} maxFontSizeMultiplier={1.1} style={[styles.title, titleStyle]}>
        {month.title.slice(0, 3).toUpperCase()}
      </Text>
      <View style={{ width: gridWidth, gap, height: compact ? headerHeight + 6 * (side + gap) : undefined }}>
        <View aria-hidden style={[row, { height: headerHeight }]}>
          {DAY_HEADERS.map((label, index) => (
            <Text key={index} allowFontScaling={false} style={headerStyle}>
              {label}
            </Text>
          ))}
        </View>

        {month.weeks.map((week, weekIndex) => (
          <View key={weekIndex} style={rowStyle}>
            {week.map(({ date, day }, column) => {
              if (!date) return <View key={column} style={square} />;

              const state = days?.get(date) ?? 'none';
              const muted = filtered && state === 'none';
              const future = date > today;
              const checked = state !== 'none';
              const highlight = !muted && date === today && !checked && !editing;
              const missed = !muted && !future && !checked && !highlight;
              const label = compact ? undefined : date + ', ' + (future ? 'future' : dayLabel(state, secondaryHabitName));
              const cellStyle = [
                square,
                styles.cell,
                compact && styles.compactCell,
                missed && styles.missed,
                (muted || future) && styles.inactive,
                checked && !editing && (state === 'primary' ? styles.emptyHalf : styles.secondary),
                highlight && styles.today,
                editing && !future && styles.editable,
              ];
              const textStyle = [
                numberStyle,
                checked && (state === 'both' ? styles.completeText : styles.partialText),
                missed && styles.missedText,
                highlight && styles.todayText,
              ];
              const accessibility = {
                accessible: !compact && !muted,
                'aria-hidden': muted,
                accessibilityLabel: label,
              };
              const interactive = editing && !future;
              if (!interactive && !checked && !highlight) {
                return (
                  <Text key={column} {...accessibility} allowFontScaling={false} style={[cellStyle, textStyle]}>
                    {day}
                  </Text>
                );
              }

              const content = (
                <>
                  {/* Read-only cells already clip the bottom half to the square. */}
                  {checked && (editing
                    ? <LiquidFill borderRadius={4} state={state} />
                    : <View pointerEvents="none" style={[styles.bottomHalf, state === 'secondary' ? styles.emptyHalf : styles.primary]} />
                  )}
                  <Text allowFontScaling={false} style={[textStyle, { lineHeight: side - (interactive || highlight ? 2 : 0) }]}>
                    {day}
                  </Text>
                </>
              );

              if (!interactive) {
                return (
                  <View key={column} {...accessibility} style={cellStyle}>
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
    </View>
  );
});

const useStyles = createThemedStyles((colors) => ({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.borderSelf,
  },
  compactCard: { flexDirection: 'column', borderRadius: radius.md },
  title: {
    color: colors.textSecondary,
    fontFamily: fonts.bold,
    letterSpacing: 1,
    textAlign: 'center',
    includeFontPadding: false,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  header: {
    textAlign: 'center',
    includeFontPadding: false,
    color: colors.textMuted,
    fontFamily: fonts.medium,
  },
  cell: {
    borderRadius: 4,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomHalf: { position: 'absolute', top: '50%', bottom: 0, left: 0, right: 0 },
  primary: { backgroundColor: habitColors.primary },
  secondary: { backgroundColor: habitColors.secondary },
  emptyHalf: { backgroundColor: '#343438' },
  compactCell: { borderRadius: 2 },
  editable: { borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.18)' },
  missed: { backgroundColor: colors.danger },
  today: { borderWidth: 1, borderColor: colors.primary },
  inactive: { backgroundColor: 'rgba(255, 255, 255, 0.04)' },
  number: { color: colors.textMuted, fontFamily: fonts.medium, textAlign: 'center', includeFontPadding: false },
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
