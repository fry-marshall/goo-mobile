import { useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { colors, fontSize, radii, sizes, spacing } from '@/theme';
import { Text } from '@/components/text';

export type CodeBoxesProps = {
  value: string;
  length?: number;
  state?: 'idle' | 'filled' | 'error';
  /** Dots instead of digits: a secret code is never shown. */
  secure?: boolean;
  /** Shakes the boxes each time it turns true. */
  shake?: boolean;
};

const SHAKE_OFFSET = spacing.sm;

export function CodeBoxes({
  value,
  length = 4,
  state = 'idle',
  secure = false,
  shake = false,
}: CodeBoxesProps) {
  const [offset] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!shake) return;
    const step = (toValue: number) =>
      Animated.timing(offset, { toValue, duration: 50, useNativeDriver: true });
    Animated.sequence([
      step(SHAKE_OFFSET),
      step(-SHAKE_OFFSET),
      step(SHAKE_OFFSET),
      step(-SHAKE_OFFSET),
      step(0),
    ]).start();
  }, [shake, offset]);

  const boxes = Array.from({ length }, (_, index) => value[index] ?? '');

  return (
    <Animated.View
      accessible
      accessibilityLabel={`${value.length} chiffres sur ${length}`}
      style={[styles.row, { transform: [{ translateX: offset }] }]}
    >
      {boxes.map((digit, index) => {
        const filled = digit !== '';
        return (
          <View
            key={`box-${index}`}
            style={[
              secure ? styles.dotBox : styles.box,
              filled || state === 'filled' ? styles.filled : null,
              state === 'error' ? styles.error : null,
            ]}
          >
            {secure ? (
              filled ? (
                <View style={[styles.dot, state === 'error' && styles.dotError]} />
              ) : null
            ) : (
              <Text style={styles.digit}>{digit}</Text>
            )}
          </View>
        );
      })}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center', gap: spacing.md },
  box: {
    width: sizes.round,
    height: sizes.round + spacing.md,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotBox: {
    width: spacing.xl,
    height: spacing.xl,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filled: { borderColor: colors.primary },
  error: { borderColor: colors.danger },
  dot: {
    width: spacing.md,
    height: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.ink,
  },
  dotError: { backgroundColor: colors.danger },
  digit: { fontSize: fontSize.heading, fontWeight: '700', color: colors.text },
});
