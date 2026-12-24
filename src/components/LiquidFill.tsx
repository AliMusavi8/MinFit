import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { DayState } from '../lib/calendar';
import { habitColors } from '../lib/theme';

interface LiquidFillProps {
  borderRadius: number;
  state: DayState;
}

export function LiquidFill({ borderRadius, state }: LiquidFillProps) {
  if (state === 'none') return null;

  return (
    <View
      collapsable={false}
      pointerEvents="none"
      style={[styles.clip, { borderRadius }]}
    >
      <View style={[styles.half, state !== 'primary' && styles.secondary]} />
      <View style={[styles.half, state !== 'secondary' && styles.primary]} />
    </View>
  );
}

const styles = StyleSheet.create({
  clip: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    overflow: 'hidden',
    backgroundColor: '#343438',
  },
  half: { flex: 1 },
  secondary: { backgroundColor: habitColors.secondary },
  primary: { backgroundColor: habitColors.primary },
});
