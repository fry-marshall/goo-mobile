import { StyleSheet, View } from 'react-native';

import { colors, radii, spacing } from '@/theme';

export type ProgressBarProps = { step: number; total: number };

export function ProgressBar({ step, total }: ProgressBarProps) {
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`Étape ${step} sur ${total}`}
      accessibilityValue={{ min: 0, max: total, now: step }}
      style={styles.track}
    >
      {Array.from({ length: total }, (_, index) => (
        <View key={index} style={[styles.segment, index < step ? styles.done : null]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', gap: spacing.xs },
  segment: {
    flex: 1,
    height: spacing.xs,
    borderRadius: radii.pill,
    backgroundColor: colors.border,
  },
  done: { backgroundColor: colors.primary },
});
