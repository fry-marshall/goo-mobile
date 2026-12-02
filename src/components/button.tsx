import { useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  View,
  type LayoutChangeEvent,
} from 'react-native';

import { useIsOnline } from '@/features/network/use-is-online';
import { colors, fontSize, radii, sizes, spacing } from '@/theme';
import { Text } from '@/components/text';

export type ButtonVariant = 'primary' | 'dark' | 'ghost' | 'link' | 'danger';

export type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  /** The button sends something to the API: it waits for the network. */
  needsNetwork?: boolean;
  accessibilityLabel?: string;
  /** The action waiting for the user (Payer, Répondre): a ring pulses around it, as in the prototype. */
  pulse?: boolean;
};

/** Prototype « .pulse »: a dark ring spreads 16 px and fades in 70 % of 1.6 s, then waits. */
const PULSE_SPREAD = 16;
const PULSE_GROW_MS = 1120;
const PULSE_REST_MS = 480;

function PulseRing({ width, height }: { width: number; height: number }) {
  const [progress] = useState(() => new Animated.Value(0));
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let mounted = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((enabled) => {
      if (mounted) setReduceMotion(enabled);
    });
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    if (reduceMotion) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(progress, {
          toValue: 1,
          duration: PULSE_GROW_MS,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.delay(PULSE_REST_MS),
        Animated.timing(progress, { toValue: 0, duration: 0, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [progress, reduceMotion]);

  if (reduceMotion || width === 0) return null;
  const scaleX = (width + PULSE_SPREAD * 2) / width;
  const scaleY = (height + PULSE_SPREAD * 2) / height;
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.ring,
        {
          opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [0.5, 0] }),
          transform: [
            { scaleX: progress.interpolate({ inputRange: [0, 1], outputRange: [1, scaleX] }) },
            { scaleY: progress.interpolate({ inputRange: [0, 1], outputRange: [1, scaleY] }) },
          ],
        },
      ]}
    />
  );
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  needsNetwork = false,
  accessibilityLabel,
  pulse = false,
}: ButtonProps) {
  const isOnline = useIsOnline();
  const isDisabled = disabled || loading || (needsNetwork && !isOnline);
  const [size, setSize] = useState({ width: 0, height: 0 });

  const button = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={() => {
        if (!isDisabled) onPress();
      }}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        isDisabled ? styles.disabled : null,
        pressed && !isDisabled ? styles.pressed : null,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColors[variant]} />
      ) : (
        <Text
          style={[styles.label, { color: textColors[variant] }, isDisabled && styles.labelDisabled]}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
  if (!pulse || isDisabled) return button;
  return (
    <View
      onLayout={(event: LayoutChangeEvent) => {
        const { width, height } = event.nativeEvent.layout;
        setSize({ width, height });
      }}
    >
      <PulseRing width={size.width} height={size.height} />
      {button}
    </View>
  );
}

const textColors: Record<ButtonVariant, string> = {
  primary: colors.ink,
  dark: colors.inkInverse,
  ghost: colors.ink,
  link: colors.link,
  danger: colors.inkInverse,
};

const styles = StyleSheet.create({
  base: {
    minHeight: sizes.button,
    borderRadius: radii.lg,
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: { backgroundColor: colors.primary },
  dark: { backgroundColor: colors.ink },
  ghost: { backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.border },
  link: { backgroundColor: 'transparent', minHeight: sizes.touchTarget },
  danger: { backgroundColor: colors.danger },
  disabled: { backgroundColor: colors.disabled, borderColor: colors.disabled },
  // Prototype « .btn:active »: the button sinks a little.
  pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  ring: { ...StyleSheet.absoluteFill, borderRadius: radii.lg, backgroundColor: colors.ink },
  label: { fontSize: fontSize.bodyLarge, fontWeight: '700' },
  labelDisabled: { color: colors.disabledText },
});
