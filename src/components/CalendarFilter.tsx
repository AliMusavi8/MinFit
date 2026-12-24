import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { dayLabel, DayFilter } from '../lib/calendar';
import { alpha, createThemedStyles, fonts, radius, spacing } from '../lib/theme';
import { LiquidFill } from './LiquidFill';

interface CalendarFilterProps {
  value: DayFilter;
  onChange: (value: DayFilter) => void;
  secondaryHabitName: string;
}

export function CalendarFilter({ value, onChange, secondaryHabitName }: CalendarFilterProps) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      {(['all', 'both', 'primary', 'secondary'] as const).map((option) => {
        const selected = value === option;
        const label = option === 'all' ? 'All' : dayLabel(option, secondaryHabitName);
        return (
          <TouchableOpacity
            key={option}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={option === 'all' ? 'Show all days' : `Show days with ${label}`}
            onPress={() => onChange(option)}
            style={[styles.button, selected && styles.selected]}
          >
            {option !== 'all' && (
              <View style={styles.icon}>
                <LiquidFill borderRadius={3} state={option} />
              </View>
            )}
            <Text style={[styles.label, selected && styles.selectedLabel]}>
              {option === 'both' ? 'Both' : label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const useStyles = createThemedStyles((colors) => ({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  button: {
    flexDirection: 'row',
    flexGrow: 1,
    flexBasis: '48%',
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingHorizontal: 6,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  selected: {
    backgroundColor: alpha(colors.primary, 0.12),
    borderColor: colors.primary,
  },
  label: { color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 12, flexShrink: 1, textAlign: 'center' },
  selectedLabel: { color: colors.primary, fontFamily: fonts.bold },
  icon: { width: 12, height: 12 },
}));
