import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/text';
import { colors } from '@/theme';

// Staging builds talk to the staging API (*.mfry.io); production talks to api.goo.rentals.
const STAGING_HOST = /(^|\.)mfry\.io$/;

export function isStagingApi(url: string | undefined): boolean {
  if (!url) return false;
  try {
    return STAGING_HOST.test(new URL(url).hostname);
  } catch {
    return false;
  }
}

/** Top right, just under the status bar, only on staging. Touches go through it. */
export function StagingBadge() {
  const insets = useSafeAreaInsets();
  if (!isStagingApi(process.env.EXPO_PUBLIC_API_URL)) return null;

  return (
    <View pointerEvents="none" style={[styles.badge, { top: insets.top + 2 }]}>
      <Text style={styles.text}>STAGING</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    right: 4,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
    backgroundColor: colors.danger,
    opacity: 0.8,
  },
  text: {
    color: colors.inkInverse,
    fontSize: 9,
    lineHeight: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});
