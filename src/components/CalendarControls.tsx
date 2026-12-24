import React, { useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { dayLabel, DayFilter, DayState } from '../lib/calendar';
import { createThemedStyles, fonts, radius, spacing, useHabitTheme } from '../lib/theme';
import { LiquidFill } from './LiquidFill';

export type CalendarView = 'three' | 'all';

interface CalendarControlsProps {
  filter: DayFilter;
  onFilterChange: (value: DayFilter) => void;
  view: CalendarView;
  onViewChange: (value: CalendarView) => void;
  secondaryHabitName: string;
}

export function CalendarControls({
  filter, onFilterChange, view, onViewChange, secondaryHabitName,
}: CalendarControlsProps) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      <Dropdown<DayFilter>
        caption="Filter"
        value={filter}
        onChange={onFilterChange}
        options={{
          all: { label: 'All days' },
          primary: { label: dayLabel('primary', secondaryHabitName), icon: 'primary' },
          secondary: { label: dayLabel('secondary', secondaryHabitName), icon: 'secondary' },
          both: { label: 'Both habits', icon: 'both' },
        }}
      />
      <Dropdown<CalendarView>
        caption="View"
        value={view}
        onChange={onViewChange}
        options={{ three: { label: '3 months' }, all: { label: 'All months' } }}
      />
    </View>
  );
}

interface DropdownProps<T extends string> {
  caption: string;
  value: T;
  onChange: (value: T) => void;
  options: Record<T, { label: string; icon?: DayState }>;
}

function Dropdown<T extends string>({ caption, value, onChange, options }: DropdownProps<T>) {
  const styles = useStyles();
  const { colors } = useHabitTheme();
  const { height, width } = useWindowDimensions();
  const trigger = useRef<View>(null);
  const [anchor, setAnchor] = useState<{ left: number; top: number; bottom: number } | null>(null);
  const close = () => setAnchor(null);
  const open = () => trigger.current?.measureInWindow((x, y, _, h) => {
    setAnchor({ left: x, top: y, bottom: y + h });
  });
  const above = anchor && anchor.top > height - anchor.bottom;
  const menuWidth = Math.min(width - 2 * spacing.md, caption === 'Filter' ? 252 : 164);

  function renderLabel(key: T, compact = false) {
    const { icon, label } = options[key];
    return (
      <>
        {icon && <View style={styles.icon}><LiquidFill borderRadius={3} state={icon} /></View>}
        <Text
          numberOfLines={compact ? 1 : undefined}
          adjustsFontSizeToFit={compact}
          minimumFontScale={0.75}
          style={styles.label}
        >
          {label}
        </Text>
      </>
    );
  }

  return (
    <>
      <Pressable
        ref={trigger}
        accessibilityRole="button"
        accessibilityLabel={`${caption}, ${options[value].label}`}
        accessibilityState={{ expanded: !!anchor }}
        onPress={open}
        style={[styles.trigger, caption === 'Filter' && styles.filter, anchor && styles.active]}
      >
        <Text style={styles.caption}>{caption.toUpperCase()}</Text>
        <View style={styles.value}>
          {renderLabel(value, true)}
          <Svg width={14} height={14} viewBox="0 0 16 16">
            <Path d={anchor ? 'M3 10l5-5 5 5' : 'M3 6l5 5 5-5'} stroke={colors.textSecondary} strokeWidth={1.6} fill="none" />
          </Svg>
        </View>
      </Pressable>
      {anchor && (
        <Modal transparent onRequestClose={close}>
          <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={close} />
          <ScrollView
            accessibilityViewIsModal
            onAccessibilityEscape={close}
            style={[styles.menu, {
              width: menuWidth,
              left: Math.min(anchor.left, width - spacing.md - menuWidth),
              maxHeight: (above ? anchor.top : height - anchor.bottom) - spacing.lg,
            }, above ? { bottom: height - anchor.top + 6 } : { top: anchor.bottom + 6 }]}
          >
            {(Object.keys(options) as T[]).map((key) => (
              <Pressable
                key={key}
                accessibilityRole="button"
                accessibilityState={{ selected: key === value }}
                accessibilityLabel={options[key].label}
                onPress={() => { close(); onChange(key); }}
                style={({ pressed }) => [styles.option, (pressed || key === value) && styles.selected]}
              >
                {renderLabel(key)}
                {key === value && (
                  <Svg width={16} height={16} viewBox="0 0 16 16">
                    <Path d="M2 8l4 4 8-8" stroke={colors.primary} strokeWidth={2} fill="none" />
                  </Svg>
                )}
              </Pressable>
            ))}
          </ScrollView>
        </Modal>
      )}
    </>
  );
}

const useStyles = createThemedStyles((colors) => ({
  row: { flexDirection: 'row', gap: spacing.sm },
  trigger: {
    flex: 1, gap: spacing.xs, paddingHorizontal: 12, paddingVertical: spacing.sm,
    borderRadius: radius.md, borderWidth: 1, borderColor: colors.borderLight,
    backgroundColor: colors.surfaceSubtle,
  },
  filter: { flex: 1.35 },
  active: { borderColor: colors.primary },
  caption: { color: colors.textSecondary, fontFamily: fonts.medium, fontSize: 10, letterSpacing: 1.2 },
  value: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  icon: { width: 12, height: 12 },
  label: { flex: 1, color: colors.text, fontFamily: fonts.medium, fontSize: 14 },
  menu: {
    position: 'absolute', backgroundColor: colors.surfaceContainerHigh,
    borderRadius: radius.md, borderWidth: 1, borderColor: colors.outlineVariant,
  },
  option: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 48,
    paddingHorizontal: 12, paddingVertical: spacing.sm,
  },
  selected: { backgroundColor: colors.primaryMuted },
}));
