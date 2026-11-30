import { StyleSheet, View } from 'react-native';

import { colors, radii, sizes, spacing } from '@/theme';

export type SkeletonProps = { variant: 'card' | 'row' | 'header'; count?: number };

const DEFAULT_COUNT: Record<SkeletonProps['variant'], number> = { card: 3, row: 5, header: 1 };

export function Skeleton({ variant, count = DEFAULT_COUNT[variant] }: SkeletonProps) {
  return (
    <View
      accessible
      accessibilityLabel="Chargement"
      accessibilityRole="progressbar"
      accessibilityState={{ busy: true }}
      style={styles.container}
    >
      {Array.from({ length: count }, (_, index) => (
        <View key={index} style={[styles.shape, styles[variant]]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.md },
  shape: { backgroundColor: colors.neutralSoft },
  card: { height: sizes.skeletonCard, borderRadius: radii.xl },
  row: { height: sizes.skeletonRow, borderRadius: radii.md },
  header: { height: sizes.skeletonHeader, borderRadius: radii.xl },
});
