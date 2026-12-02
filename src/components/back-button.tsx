import { useCanGoBack, useRouter } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { colors, radii, sizes, spacing } from '@/theme';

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
      <Icon name="back" size={22} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: sizes.touchTarget,
    height: sizes.touchTarget,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.roundBorder,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floating: { position: 'absolute', left: spacing.lg, zIndex: 1, borderWidth: 0 },
});
