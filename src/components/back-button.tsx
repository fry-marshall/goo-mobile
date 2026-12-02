import { useCanGoBack, useRouter } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fontSize, lineHeight, radii, sizes, spacing } from '@/theme';
import { Text } from '@/components/text';

export type BackButtonProps = {
  /** Over a full-width photo: stays at the top left, below the status bar. */
  floating?: boolean;
};

/** The round "Retour" button of the prototype; hidden when there is nowhere to go back. */
export function BackButton({ floating = false }: BackButtonProps) {
  const router = useRouter();
  const canGoBack = useCanGoBack();
  const insets = useSafeAreaInsets();
  if (!canGoBack) return null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Retour"
      hitSlop={4}
      onPress={() => router.back()}
      style={[styles.button, floating ? [styles.floating, { top: insets.top + spacing.sm }] : null]}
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
  floating: { position: 'absolute', left: spacing.lg, zIndex: 1, backgroundColor: colors.surface },
  icon: { fontSize: fontSize.heading, lineHeight: lineHeight.heading, color: colors.text },
});
