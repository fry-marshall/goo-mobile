import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from 'react-native';

import { colors, radii, sizes, spacing } from '@/theme';

export type SkeletonProps = { variant: 'card' | 'row' | 'header' | 'vehicle'; count?: number };

const DEFAULT_COUNT: Record<SkeletonProps['variant'], number> = {
  card: 3,
  row: 5,
  header: 1,
  vehicle: 1,
};

/** Grey shapes breathe slowly while the data loads (still when « Réduire les animations » is on). */
function useBreath() {
  const [opacity] = useState(() => new Animated.Value(1));
  useEffect(() => {
    let loop: Animated.CompositeAnimation | null = null;
    let cancelled = false;
    void AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce || cancelled) return;
      loop = Animated.loop(
        Animated.sequence([
          Animated.timing(opacity, {
            toValue: 0.5,
            duration: 700,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(opacity, {
            toValue: 1,
            duration: 700,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ]),
      );
      loop.start();
    });
    return () => {
      cancelled = true;
      loop?.stop();
    };
  }, [opacity]);
  return opacity;
}

/** The page of a car: the big photo, the name, the switch, then the lines with their icon. */
function VehicleShapes() {
  return (
    <View>
      <View style={[styles.shape, styles.hero]} />
      <View style={styles.vehicleBody}>
        <View style={[styles.shape, styles.titleBar]} />
        <View style={[styles.shape, styles.switchBlock]} />
        {Array.from({ length: 6 }, (_, index) => (
          <View key={index} style={styles.line}>
            <View style={[styles.shape, styles.tile]} />
            <View style={styles.lineTexts}>
              <View style={[styles.shape, styles.lineTitle]} />
              <View style={[styles.shape, styles.lineDetail]} />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

export function Skeleton({ variant, count = DEFAULT_COUNT[variant] }: SkeletonProps) {
  const opacity = useBreath();
  return (
    <Animated.View
      accessible
      accessibilityLabel="Chargement"
      accessibilityRole="progressbar"
      accessibilityState={{ busy: true }}
      style={[variant === 'vehicle' ? null : styles.container, { opacity }]}
    >
      {variant === 'vehicle' ? (
        <VehicleShapes />
      ) : (
        Array.from({ length: count }, (_, index) => (
          <View key={index} style={[styles.shape, styles[variant]]} />
        ))
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.md },
  shape: { backgroundColor: colors.neutralSoft },
  card: { height: sizes.skeletonCard, borderRadius: radii.xl },
  row: { height: sizes.skeletonRow, borderRadius: radii.md },
  header: { height: sizes.skeletonHeader, borderRadius: radii.xl },
  hero: { height: 260, backgroundColor: '#ECE9E4' },
  vehicleBody: { paddingTop: spacing.xl, paddingHorizontal: spacing.xl, gap: spacing.md },
  titleBar: { width: '70%', height: 32, borderRadius: radii.sm },
  switchBlock: { height: 68, borderRadius: 20 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: spacing.sm },
  tile: { width: sizes.touchTarget, height: sizes.touchTarget, borderRadius: 14 },
  lineTexts: { flex: 1, gap: 6 },
  lineTitle: { width: '55%', height: 16, borderRadius: 6 },
  lineDetail: { width: '40%', height: 12, borderRadius: 6 },
});
