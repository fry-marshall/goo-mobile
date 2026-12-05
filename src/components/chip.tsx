import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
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
  /** A small icon before the label (« Filtres »). */
  icon?: 'sliders';
  onPress: () => void;
};

export function Chip({
  label,
  selected = false,
  disabled = false,
  count,
  detail,
  busy = false,
  icon,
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
      {icon ? (
        <View style={styles.line}>
          <Icon name={selected ? `${icon}-white` : icon} size={18} />
          <Text style={[styles.label, selected ? styles.labelSelected : null]}>{label}</Text>
          {count ? (
            <View style={styles.count}>
              <Text style={styles.countText}>{String(count)}</Text>
            </View>
          ) : null}
        </View>
      ) : (
        <Text style={[styles.label, selected ? styles.labelSelected : null]}>{title}</Text>
      )}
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
  // One look for every choice of the app: orange border on a light orange (Shallmar, 5/12).
  selected: { borderWidth: 2, borderColor: colors.primary, backgroundColor: colors.primaryTint },
  disabled: { opacity: 0.4 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  count: { backgroundColor: colors.primary, borderRadius: 10, paddingHorizontal: 7 },
  countText: { fontSize: 13, fontWeight: '600', color: colors.ink },
  label: { fontSize: fontSize.small, fontWeight: '600', color: colors.text },
  labelSelected: { color: colors.text },
  detail: { fontSize: fontSize.caption, color: colors.textMuted },
});
