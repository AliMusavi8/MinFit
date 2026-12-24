import React, { startTransition, useEffect, useState } from 'react';
import { BackHandler, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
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

type Menu = 'Filter' | 'View';
type Option = { label: string; icon?: DayState };

export function CalendarControls({
  filter, onFilterChange, view, onViewChange, secondaryHabitName,
}: CalendarControlsProps) {
  const styles = useStyles();
  const { colors } = useHabitTheme();
  const [menu, setMenu] = useState<Menu | null>(null);
  const [menuTop, setMenuTop] = useState(0);
  const close = () => setMenu(null);
  const filters: Record<DayFilter, Option> = {
    all: { label: 'All days' },
    primary: { label: dayLabel('primary', secondaryHabitName), icon: 'primary' },
    secondary: { label: dayLabel('secondary', secondaryHabitName), icon: 'secondary' },
    both: { label: 'Both habits', icon: 'both' },
  };
  const views: Record<CalendarView, Option> = {
    three: { label: '3 months' }, all: { label: 'All months' },
  };

  useEffect(() => {
    if (!menu) return;
    if (Platform.OS === 'web') {
      const escape = (event: KeyboardEvent) => {
        if (event.key === 'Escape') setMenu(null);
      };
      window.addEventListener('keydown', escape);
      return () => window.removeEventListener('keydown', escape);
    }
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      setMenu(null);
      return true;
    });
    return () => back.remove();
  }, [menu]);

  function renderLabel({ icon, label }: Option, compact = false) {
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

  function trigger(caption: Menu, option: Option) {
    const active = menu === caption;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${caption}, ${option.label}`}
        accessibilityState={{ expanded: active }}
        onPress={() => setMenu(caption)}
        style={({ pressed }) => [
          styles.trigger, caption === 'Filter' && styles.filter, (pressed || active) && styles.active,
        ]}
      >
        <Text style={styles.caption}>{caption.toUpperCase()}</Text>
        <View style={styles.value}>
          {renderLabel(option, true)}
          <Svg width={14} height={14} viewBox="0 0 16 16">
            <Path d={active ? 'M3 10l5-5 5 5' : 'M3 6l5 5 5-5'} stroke={colors.textSecondary} strokeWidth={1.6} fill="none" />
          </Svg>
        </View>
      </Pressable>
    );
  }

  function choices<T extends string>(options: Record<T, Option>, value: T, onChange: (key: T) => void) {
    return (Object.keys(options) as T[]).map((key) => (
      <Pressable
        key={key}
        accessibilityRole="button"
        accessibilityState={{ selected: key === value }}
        accessibilityLabel={options[key].label}
        onPress={() => {
          close();
          startTransition(() => onChange(key));
        }}
        style={({ pressed }) => [styles.option, (pressed || key === value) && styles.selected]}
      >
        {renderLabel(options[key])}
        {key === value && (
          <Svg width={16} height={16} viewBox="0 0 16 16">
            <Path d="M2 8l4 4 8-8" stroke={colors.primary} strokeWidth={2} fill="none" />
          </Svg>
        )}
      </Pressable>
    ));
  }

  // The row and overlay are siblings inside the screen. No extra Android
  // window or measureInWindow round trip is needed on each press.
  return (
    <>
      <View
        style={styles.row}
        onLayout={({ nativeEvent: { layout } }) => setMenuTop(layout.y + layout.height + 6)}
      >
        {trigger('Filter', filters[filter])}
        {trigger('View', views[view])}
      </View>
      {menu && (
        <View style={styles.overlay} accessibilityViewIsModal onAccessibilityEscape={close}>
          <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={close} />
          <ScrollView
            style={[styles.menu, { top: menuTop }, menu === 'View' ? styles.viewMenu : styles.filterMenu]}
          >
            {menu === 'View'
              ? choices(views, view, onViewChange)
              : choices(filters, filter, onFilterChange)}
          </ScrollView>
        </View>
      )}
    </>
  );
}

const useStyles = createThemedStyles((colors) => ({
  row: { flexDirection: 'row', gap: spacing.sm, marginHorizontal: spacing.md, marginBottom: spacing.sm },
  overlay: { ...StyleSheet.absoluteFill, zIndex: 2 },
  viewMenu: { width: 164, right: spacing.md },
  filterMenu: { width: 252, left: spacing.md },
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
    position: 'absolute', maxHeight: '60%', maxWidth: '92%', backgroundColor: colors.surfaceContainerHigh,
    borderRadius: radius.md, borderWidth: 1, borderColor: colors.outlineVariant,
  },
  option: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 48,
    paddingHorizontal: 12, paddingVertical: spacing.sm,
  },
  selected: { backgroundColor: colors.primaryMuted },
}));
