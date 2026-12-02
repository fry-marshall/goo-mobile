import { Pressable, StyleSheet } from 'react-native';

import { colors, fontSize, lineHeight, radii, sizes } from '@/theme';
import { Text } from '@/components/text';

export type SearchHeaderProps = {
  placeLabel: string;
  /** "Départ demain · 2 jours" */
  daysLabel: string;
  onChangePlace: () => void;
  onChangeDays: () => void;
};

export function SearchHeader({
  placeLabel,
  daysLabel,
  onChangePlace,
  onChangeDays,
}: SearchHeaderProps) {
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${placeLabel}, changer de lieu`}
        onPress={onChangePlace}
        style={styles.place}
      >
        <Text style={styles.placeLabel}>{placeLabel}</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${daysLabel} · Changer`}
        onPress={onChangeDays}
        style={styles.days}
      >
        <Text style={styles.daysLabel}>
          {daysLabel}
          <Text style={styles.change}> · Changer</Text>
        </Text>
      </Pressable>
    </>
  );
}

const styles = StyleSheet.create({
  place: {
    minHeight: sizes.touchTarget,
    justifyContent: 'center',
    borderRadius: radii.md,
  },
  placeLabel: {
    fontSize: fontSize.title,
    lineHeight: lineHeight.title,
    fontWeight: '700',
    color: colors.text,
  },
  days: { minHeight: sizes.touchTarget, justifyContent: 'center' },
  daysLabel: { fontSize: fontSize.body, lineHeight: lineHeight.body, color: colors.textMuted },
  change: { color: colors.link, fontWeight: '600' },
});
