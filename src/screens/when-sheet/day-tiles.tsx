import { Pressable, StyleSheet, View } from 'react-native';

import { shortDay, weekdayShort } from '@/features/search/day-choices';
import { colors, fontSize, lineHeight, radii, spacing } from '@/theme';
import { Text } from '@/components/text';

export type DayTilesProps = {
  days: readonly string[];
  selected: string;
  blockedDays: readonly string[];
  /** The accessible name of a day: "Aujourd'hui 30 nov.". */
  labelOf: (day: string) => string;
  onSelect: (day: string) => void;
  onOtherDate: () => void;
};

export function DayTiles({
  days,
  selected,
  blockedDays,
  labelOf,
  onSelect,
  onOtherDate,
}: DayTilesProps) {
  return (
    <View style={styles.grid}>
      {days.map((day, index) => {
        const blocked = blockedDays.includes(day);
        const isSelected = day === selected;
        const [dayNumber = '', month = ''] = shortDay(day).split(' ');
        return (
          <Pressable
            key={day}
            accessibilityRole="button"
            accessibilityLabel={labelOf(day)}
            accessibilityState={{ selected: isSelected, disabled: blocked }}
            disabled={blocked}
            onPress={() => onSelect(day)}
            style={[styles.tile, isSelected ? styles.selected : null, blocked ? styles.off : null]}
          >
            <Text style={[styles.weekday, isSelected ? styles.inverse : null]}>
              {index === 0 ? 'Auj.' : weekdayShort(day)}
            </Text>
            <Text style={[styles.number, isSelected ? styles.inverse : null]}>{dayNumber}</Text>
            <Text style={[styles.month, isSelected ? styles.inverse : null]}>{month}</Text>
          </Pressable>
        );
      })}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Autre date"
        onPress={onOtherDate}
        style={[styles.tile, styles.other]}
      >
        <Text style={[styles.weekday, styles.otherText]}>Autre</Text>
        <Text style={[styles.month, styles.otherText]}>date</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tile: {
    width: '22%',
    flexGrow: 1,
    minHeight: spacing.xxxl * 2 + spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: { borderWidth: 2, borderColor: colors.primary, backgroundColor: colors.primaryTint },
  off: { backgroundColor: colors.neutralSoft, borderColor: colors.neutralSoft, opacity: 0.5 },
  other: { borderStyle: 'dashed' },
  weekday: { fontSize: fontSize.caption, fontWeight: '600', color: colors.textMuted },
  number: {
    fontSize: fontSize.title,
    lineHeight: lineHeight.title,
    fontWeight: '700',
    color: colors.text,
  },
  month: { fontSize: fontSize.caption, color: colors.textMuted },
  inverse: { color: colors.primaryStrong },
  otherText: { color: colors.primaryStrong },
});
