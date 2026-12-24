// ─── MinFit — Flippable Two-Habit Check-in Orb ──────────

import React, { useCallback, useEffect, useRef } from 'react';
import { useFocusEffect } from 'expo-router';
import {
  TouchableOpacity,
  Pressable,
  Text,
  View,
} from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  interpolateColor,
  ReduceMotion,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import Svg, { Circle } from 'react-native-svg';
import { HabitId } from '../types';
import { alpha, createThemedStyles, habitColors, useHabitTheme, fonts, typography, spacing } from '../lib/theme';

interface CheckinButtonProps {
  primaryIsCheckedIn: boolean;
  secondaryIsCheckedIn: boolean;
  onCheckin: (habit: HabitId) => void;
  primaryStreakCount: number;
  secondaryStreakCount: number;
  secondaryHabitName: string;
}

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const ORB_SIZE = 224;
const CORE_SIZE = 186;
const RING_RADIUS = 99;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const HOLD_DURATION = 3000;

export function CheckinButton({
  primaryIsCheckedIn,
  secondaryIsCheckedIn,
  onCheckin,
  primaryStreakCount,
  secondaryStreakCount,
  secondaryHabitName,
}: CheckinButtonProps) {
  const styles = useStyles();
  const { colors, activeHabit, setActiveHabit } = useHabitTheme();
  const pulse = useSharedValue(1);
  const holdProgress = useSharedValue(0);
  const flip = useSharedValue(0);
  const lever = useSharedValue(activeHabit === 'primary' ? 0 : 1);
  const holdCompleted = useRef(false);
  const flipping = useRef(false);

  const isCheckedIn = activeHabit === 'primary' ? primaryIsCheckedIn : secondaryIsCheckedIn;
  const streakCount = activeHabit === 'primary' ? primaryStreakCount : secondaryStreakCount;
  const habitLabel = activeHabit === 'primary' ? 'Day Streak' : secondaryHabitName;

  useFocusEffect(useCallback(() => {
    pulse.value = 1;
    pulse.value = withRepeat(
      withTiming(1.06, { duration: 1500, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    );
    return () => cancelAnimation(pulse);
  }, [pulse]));

  useEffect(() => () => {
    cancelAnimation(holdProgress);
    cancelAnimation(flip);
    cancelAnimation(lever);
  }, [holdProgress, flip, lever]);

  const cancelHold = () => {
    if (holdCompleted.current) return;
    holdProgress.value = withTiming(0, { duration: 180, easing: Easing.out(Easing.quad) });
  };

  const switchHabit = () => {
    holdCompleted.current = false;
    holdProgress.value = 0;
    setActiveHabit((current) => current === 'primary' ? 'secondary' : 'primary');
  };

  const finishFlip = () => {
    flipping.current = false;
  };

  const flipOrb = () => {
    if (flipping.current) return;
    flipping.current = true;
    cancelHold();
    lever.value = withTiming(activeHabit === 'primary' ? 1 : 0, {
      duration: 240,
      easing: Easing.bezier(0.65, 1.35, 0.5, 1),
    });
    // Queue both halves on the UI thread so the theme commit never gates motion.
    flip.value = 0;
    flip.value = withSequence(
      withTiming(90, { duration: 150, easing: Easing.in(Easing.cubic) }, (finished) => {
        if (finished) scheduleOnRN(switchHabit);
      }),
      withTiming(180, { duration: 170, easing: Easing.out(Easing.cubic) }, (finished) => {
        if (finished) scheduleOnRN(finishFlip);
      }),
    );
  };

  const completeHold = () => {
    holdCompleted.current = true;
    onCheckin(activeHabit);
  };

  const startHold = () => {
    if (isCheckedIn || flipping.current) return;
    holdCompleted.current = false;
    holdProgress.value = 0;
    // The timer enforces the hold duration even when motion is reduced.
    holdProgress.value = withTiming(1, {
      duration: HOLD_DURATION,
      easing: Easing.linear,
      reduceMotion: ReduceMotion.Never,
    }, (finished) => {
      if (finished) scheduleOnRN(completeHold);
    });
  };

  const ringProps = useAnimatedProps(() => ({
    strokeDashoffset: isCheckedIn ? 0 : RING_CIRCUMFERENCE * (1 - holdProgress.value),
  }));
  const orbStyle = useAnimatedStyle(() => {
    const angle = flip.value > 90 ? flip.value - 180 : flip.value;
    return { transform: [{ perspective: 900 }, { rotateY: `${angle}deg` }, { scale: pulse.value }] };
  });
  const leverStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: lever.value * 40 - 20 }, { rotate: `${lever.value * 50 - 25}deg` }],
  }));
  const fillStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(lever.value, [0, 1], [colors.bg, habitColors.secondary]),
  }));

  return (
    <View style={styles.wrapper}>
      <Animated.View style={orbStyle}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={habitLabel + ': ' + streakCount + ' day streak. Hold three seconds to check in.'}
          onPressIn={startHold}
          onPressOut={cancelHold}
          pressRetentionOffset={32}
          activeOpacity={0.95}
        >
          <View style={[styles.orb, styles.orbActive]}>
            <Svg width={ORB_SIZE} height={ORB_SIZE} style={styles.progressRing}>
              <Circle
                cx={ORB_SIZE / 2}
                cy={ORB_SIZE / 2}
                r={RING_RADIUS}
                fill="none"
                stroke={alpha(colors.primary, 0.12)}
                strokeWidth={8}
              />
              <AnimatedCircle
                cx={ORB_SIZE / 2}
                cy={ORB_SIZE / 2}
                r={RING_RADIUS}
                fill="none"
                stroke={colors.primary}
                strokeWidth={8}
                strokeLinecap="round"
                strokeDasharray={RING_CIRCUMFERENCE}
                animatedProps={ringProps}
                transform={'rotate(-90 ' + ORB_SIZE / 2 + ' ' + ORB_SIZE / 2 + ')'}
              />
            </Svg>
            <View style={styles.orbCore}>
              <Text style={styles.orbNumber}>{streakCount}</Text>
              <Text numberOfLines={1} adjustsFontSizeToFit style={styles.orbUnit}>{habitLabel}</Text>
              {isCheckedIn && <Text style={styles.completed}>COMPLETED</Text>}
            </View>
          </View>
        </TouchableOpacity>
      </Animated.View>

      <Pressable
        accessibilityRole="switch"
        accessibilityLabel="Switch habit"
        accessibilityState={{ checked: activeHabit === 'secondary' }}
        hitSlop={12}
        onPress={flipOrb}
        style={styles.toggleContainer}
      >
        <View pointerEvents="none" style={styles.toggleHandleWrapper}>
          <Animated.View style={[styles.toggleHandle, leverStyle]}>
            <View style={styles.toggleHandleKnob}>
              <View style={styles.toggleHandleKnobHighlight} />
            </View>
            <View style={styles.toggleHandleBar} />
          </Animated.View>
        </View>
        <View pointerEvents="none" style={styles.toggleBase}>
          <Animated.View style={[styles.toggleBaseInside, fillStyle]} />
        </View>
      </Pressable>
    </View>
  );
}

const useStyles = createThemedStyles((colors) => ({
  wrapper: {
    alignItems: 'center',
    marginTop: spacing.xl,
    marginBottom: spacing.xs,
    minHeight: 302,
    justifyContent: 'center',
  },
  orb: {
    width: ORB_SIZE,
    height: ORB_SIZE,
    borderRadius: ORB_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: alpha(colors.primary, 0.05),
    borderWidth: 1,
    borderColor: alpha(colors.primaryLight, 0.38),
  },
  progressRing: { position: 'absolute' },
  orbCore: {
    width: CORE_SIZE,
    height: CORE_SIZE,
    borderRadius: CORE_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.orbCore,
    borderWidth: 1,
    borderColor: alpha(colors.primary, 0.12),
    paddingHorizontal: spacing.md,
  },
  orbActive: {
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.22,
    shadowRadius: 18,
    elevation: 0,
  },
  orbNumber: {
    fontSize: 54,
    fontWeight: '700',
    fontFamily: fonts.bold,
    color: colors.text,
    letterSpacing: -1,
  },
  orbUnit: {
    maxWidth: 132,
    fontSize: typography.base,
    fontWeight: '600',
    fontFamily: fonts.semibold,
    color: colors.textSecondary,
    marginTop: -4,
    textAlign: 'center',
  },
  completed: {
    marginTop: spacing.sm,
    color: colors.primary,
    fontSize: 8,
    fontFamily: fonts.bold,
    letterSpacing: 1.2,
  },
  toggleContainer: {
    position: 'relative',
    width: 72,
    height: 62,
    marginTop: spacing.sm,
  },
  toggleHandleWrapper: {
    position: 'absolute',
    zIndex: 3,
    top: 0,
    left: -20,
    width: 112,
    height: 57,
    overflow: 'hidden',
  },
  toggleHandle: {
    position: 'absolute',
    top: 7,
    left: 40,
    width: 32,
    height: 52,
    alignItems: 'center',
    transformOrigin: 'center bottom',
  },
  toggleHandleKnob: {
    zIndex: 1,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.primaryDark,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.45,
    shadowRadius: 7,
    elevation: 4,
  },
  toggleHandleKnobHighlight: {
    position: 'absolute',
    top: 4,
    left: 6,
    width: 8,
    height: 6,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.48)',
  },
  toggleHandleBar: {
    position: 'absolute',
    top: 22,
    width: 9,
    height: 34,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
    backgroundColor: colors.surfaceContainerLow,
  },
  toggleBase: {
    position: 'absolute',
    zIndex: 2,
    bottom: 0,
    width: 72,
    height: 22,
    borderRadius: 12,
    padding: 2,
    overflow: 'hidden',
    backgroundColor: colors.surfaceBright,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  toggleBaseInside: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
  },
}));
