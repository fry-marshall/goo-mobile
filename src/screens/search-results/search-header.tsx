import { Pressable, StyleSheet, View } from 'react-native';

import { BackButton } from '@/components/back-button';
import { Icon } from '@/components/icon';
import { Text } from '@/components/text';
import { colors, radii, sizes, spacing } from '@/theme';

export type SearchHeaderProps = {
  placeLabel: string;
  /** "Départ demain · 2 jours" */
  daysLabel: string;
  onChangePlace: () => void;
  onChangeDays: () => void;
};

/** Back + place pill on one line, then the days pill with « Changer », as in the prototype. */
export function SearchHeader({
  placeLabel,
  daysLabel,
  onChangePlace,
  onChangeDays,
}: SearchHeaderProps) {
  return (
    <>
      <View style={styles.top}>
        <BackButton />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${placeLabel}, changer de lieu`}
          onPress={onChangePlace}
          style={[styles.pill, styles.place]}
        >
          <Icon name="pin" size={18} />
          <Text style={styles.label} numberOfLines={1}>
            {placeLabel}
          </Text>
        </Pressable>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${daysLabel} · Changer`}
        onPress={onChangeDays}
        style={styles.pill}
      >
        <Icon name="calendar" size={18} />
        <Text style={[styles.label, styles.days]} numberOfLines={1}>
          {daysLabel}
        </Text>
        <Text style={styles.change}>Changer</Text>
      </Pressable>
    </>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pill: {
    height: sizes.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: 14,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  place: { flex: 1, paddingHorizontal: spacing.md, gap: 6 },
  label: { flexShrink: 1, fontSize: 15, fontWeight: '600', color: colors.text },
  days: { flex: 1 },
  change: { fontSize: 14, fontWeight: '600', color: colors.link },
});
