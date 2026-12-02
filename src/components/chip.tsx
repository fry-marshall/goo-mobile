import { Pressable, StyleSheet } from 'react-native';

import { colors, fontSize, radii, sizes, spacing } from '@/theme';
import { Text } from '@/components/text';

export type ChipProps = {
  label: string;
  selected?: boolean;
  disabled?: boolean;
  count?: number;
  /** A second line under the label, such as "jusqu'à 20 000 F". */
  detail?: string;
  /** What the choice shows is loading: said to screen readers. */
  busy?: boolean;
  onPress: () => void;
};

export function Chip({
  label,
  selected = false,
  disabled = false,
  count,
  detail,
  busy = false,
  onPress,
}: ChipProps) {
  const title = count ? `${label} · ${count}` : label;
  const name = detail ? `${title}, ${detail}` : title;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={busy ? `${name}, chargement` : name}
      accessibilityState={{ selected, disabled, busy }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.base, selected ? styles.selected : null, disabled ? styles.disabled : null]}
    >
      <Text style={[styles.label, selected ? styles.labelSelected : null]}>{title}</Text>
      {detail ? (
        <Text style={[styles.detail, selected ? styles.labelSelected : null]}>{detail}</Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: sizes.touchTarget,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: { backgroundColor: colors.ink, borderColor: colors.ink },
  disabled: { opacity: 0.4 },
  label: { fontSize: fontSize.small, fontWeight: '600', color: colors.text },
  labelSelected: { color: colors.inkInverse },
  detail: { fontSize: fontSize.caption, color: colors.textMuted },
});
