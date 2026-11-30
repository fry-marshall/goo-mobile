import { useCanGoBack, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, fontSize, lineHeight, radii, sizes } from '@/theme';

/** The round "Retour" button of the prototype; hidden when there is nowhere to go back. */
export function BackButton() {
  const router = useRouter();
  const canGoBack = useCanGoBack();
  if (!canGoBack) return null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Retour"
      hitSlop={4}
      onPress={() => router.back()}
      style={styles.button}
    >
      <Text style={styles.icon}>‹</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: sizes.touchTarget,
    height: sizes.touchTarget,
    borderRadius: radii.pill,
    backgroundColor: colors.neutralSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: { fontSize: fontSize.heading, lineHeight: lineHeight.heading, color: colors.text },
});
