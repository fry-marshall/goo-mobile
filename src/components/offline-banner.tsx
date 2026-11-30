import { StyleSheet, Text, View } from 'react-native';

import { useIsOnline } from '@/features/network/use-is-online';
import { colors, fontSize, spacing } from '@/theme';

export function OfflineBanner() {
  const isOnline = useIsOnline();
  if (isOnline) return null;

  return (
    <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.banner}>
      <Text style={styles.text}>Pas de connexion</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: colors.ink,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
  },
  text: { color: colors.inkInverse, fontSize: fontSize.small, fontWeight: '600' },
});
