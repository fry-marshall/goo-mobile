import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';

import { useIsOnline } from '@/features/network/use-is-online';
import { colors, fontSize, radii, sizes, spacing } from '@/theme';
import { Text } from '@/components/text';

export type ButtonVariant = 'primary' | 'dark' | 'ghost' | 'link' | 'danger';

export type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  /** The button sends something to the API: it waits for the network. */
  needsNetwork?: boolean;
  accessibilityLabel?: string;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  needsNetwork = false,
  accessibilityLabel,
}: ButtonProps) {
  const isOnline = useIsOnline();
  const isDisabled = disabled || loading || (needsNetwork && !isOnline);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={() => {
        if (!isDisabled) onPress();
      }}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        isDisabled ? styles.disabled : null,
        pressed && !isDisabled ? styles.pressed : null,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColors[variant]} />
      ) : (
        <Text
          style={[styles.label, { color: textColors[variant] }, isDisabled && styles.labelDisabled]}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}

const textColors: Record<ButtonVariant, string> = {
  primary: colors.ink,
  dark: colors.inkInverse,
  ghost: colors.ink,
  link: colors.link,
  danger: colors.inkInverse,
};

const styles = StyleSheet.create({
  base: {
    minHeight: sizes.button,
    borderRadius: radii.lg,
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: { backgroundColor: colors.primary },
  dark: { backgroundColor: colors.ink },
  ghost: { backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.border },
  link: { backgroundColor: 'transparent', minHeight: sizes.touchTarget },
  danger: { backgroundColor: colors.danger },
  disabled: { backgroundColor: colors.disabled, borderColor: colors.disabled },
  pressed: { opacity: 0.85 },
  label: { fontSize: fontSize.bodyLarge, fontWeight: '700' },
  labelDisabled: { color: colors.disabledText },
});
