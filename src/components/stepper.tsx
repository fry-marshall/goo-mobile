import { Pressable, StyleSheet, View } from 'react-native';

import { colors, fontSize, lineHeight, radii, sizes, spacing } from '@/theme';
import { Text } from '@/components/text';

export type StepperProps = {
  value: number;
  min: number;
  max?: number;
  /** The value as read, such as "3 jours". */
  label: string;
  /** A line under the value, such as "Vous la rendez le …". */
  detail?: string;
  decrementLabel?: string;
  incrementLabel?: string;
  onChange: (value: number) => void;
};

export function Stepper({
  value,
  min,
  max,
  label,
  detail,
  decrementLabel = 'Enlever',
  incrementLabel = 'Ajouter',
  onChange,
}: StepperProps) {
  const canDecrement = value > min;
  const canIncrement = max === undefined || value < max;

  return (
    <View style={styles.container}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={decrementLabel}
        accessibilityState={{ disabled: !canDecrement }}
        disabled={!canDecrement}
        onPress={() => onChange(value - 1)}
        style={[styles.button, !canDecrement ? styles.off : null]}
      >
        <Text style={styles.sign}>−</Text>
      </Pressable>
      <View style={styles.value}>
        <Text style={styles.label}>{label}</Text>
        {detail ? <Text style={styles.detail}>{detail}</Text> : null}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={incrementLabel}
        accessibilityState={{ disabled: !canIncrement }}
        disabled={!canIncrement}
        onPress={() => onChange(value + 1)}
        style={[styles.button, styles.increment, !canIncrement ? styles.off : null]}
      >
        <Text style={styles.sign}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.neutralSoft,
    borderRadius: radii.xl,
    padding: spacing.sm,
    gap: spacing.sm,
  },
  button: {
    width: sizes.round,
    height: sizes.round,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  increment: { backgroundColor: colors.primary, borderColor: colors.primary },
  off: { opacity: 0.4 },
  sign: { fontSize: fontSize.title, fontWeight: '700', color: colors.ink },
  value: { flex: 1, alignItems: 'center', gap: spacing.xxs },
  label: { fontSize: fontSize.heading, lineHeight: lineHeight.heading, fontWeight: '700' },
  detail: { fontSize: fontSize.small, lineHeight: lineHeight.small, color: colors.textMuted },
});
