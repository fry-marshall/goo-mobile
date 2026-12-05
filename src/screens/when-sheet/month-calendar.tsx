import { Pressable, StyleSheet, View } from 'react-native';

import { addMonths, monthGrid, monthTitle, shortDay } from '@/features/search/day-choices';
import { colors, fontSize, radii, sizes, spacing } from '@/theme';
import { Text } from '@/components/text';

const WEEKDAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'] as const;

export type MonthCalendarProps = {
  month: string;
  selected: string;
  /** The first day that can be chosen (today). */
  firstDay: string;
  blockedDays: readonly string[];
  onMonthChange: (month: string) => void;
  onSelect: (day: string) => void;
  onBackToNextDays: () => void;
};

export function MonthCalendar({
  month,
  selected,
  firstDay,
  blockedDays,
  onMonthChange,
  onSelect,
  onBackToNextDays,
}: MonthCalendarProps) {
  const { leadingBlanks, days } = monthGrid(month);
  const canGoBack = month > firstDay.slice(0, 7);

  const cells: Cell[] = [
    ...WEEKDAYS.map((label) => ({ kind: 'weekday' as const, label })),
    ...Array.from({ length: leadingBlanks }, () => ({ kind: 'blank' as const })),
    ...days.map((day) => ({ kind: 'day' as const, day })),
  ];
  // Always 6 weeks: the sheet keeps its height from one month to the next (Shallmar, 5/12).
  while (cells.length < 7 * 7) cells.push({ kind: 'blank' });
  const rows = Array.from({ length: cells.length / 7 }, (_, row) =>
    cells.slice(row * 7, row * 7 + 7),
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Mois d'avant"
          accessibilityState={{ disabled: !canGoBack }}
          disabled={!canGoBack}
          onPress={() => onMonthChange(addMonths(month, -1))}
          style={[styles.arrow, !canGoBack ? styles.off : null]}
        >
          <Text style={styles.arrowText}>‹</Text>
        </Pressable>
        <Text style={styles.title}>{monthTitle(month)}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Mois d'après"
          onPress={() => onMonthChange(addMonths(month, 1))}
          style={styles.arrow}
        >
          <Text style={styles.arrowText}>›</Text>
        </Pressable>
      </View>
      {/* Rows of 7 made by hand: a 100/7 % width can round up and push Sunday to the next line. */}
      <View style={styles.grid}>
        {rows.map((row, rowIndex) => (
          <View key={`row-${rowIndex}`} style={styles.week}>
            {row.map((cell, index) => {
              if (cell.kind === 'weekday') {
                return (
                  <Text key={`${cell.label}-${index}`} style={[styles.cell, styles.weekday]}>
                    {cell.label}
                  </Text>
                );
              }
              if (cell.kind === 'blank')
                return (
                  <View key={`blank-${rowIndex}-${index}`} style={[styles.cell, styles.day]} />
                );
              const day = cell.day;
              const off = day < firstDay || blockedDays.includes(day);
              const isSelected = day === selected;
              return (
                <Pressable
                  key={day}
                  accessibilityRole="button"
                  accessibilityLabel={shortDay(day)}
                  accessibilityState={{ selected: isSelected, disabled: off }}
                  disabled={off}
                  onPress={() => onSelect(day)}
                  style={[styles.cell, styles.day, isSelected ? styles.selected : null]}
                >
                  <Text
                    style={[
                      styles.dayText,
                      off ? styles.offText : null,
                      isSelected ? styles.selectedText : null,
                    ]}
                  >
                    {Number(day.slice(8))}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Revenir aux jours proches"
        onPress={onBackToNextDays}
        style={styles.back}
      >
        <Text style={styles.backText}>Revenir aux jours proches</Text>
      </Pressable>
    </View>
  );
}

type Cell = { kind: 'weekday'; label: string } | { kind: 'blank' } | { kind: 'day'; day: string };

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  arrow: {
    width: sizes.touchTarget,
    height: sizes.touchTarget,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowText: { fontSize: fontSize.title, color: colors.text },
  off: { opacity: 0.3 },
  title: { fontSize: fontSize.bodyLarge, fontWeight: '700', color: colors.text },
  grid: { gap: 2 },
  week: { flexDirection: 'row' },
  cell: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  weekday: {
    fontSize: fontSize.caption,
    fontWeight: '600',
    color: colors.textFaint,
    textAlign: 'center',
  },
  day: { height: sizes.touchTarget, borderRadius: radii.md },
  selected: { borderWidth: 2, borderColor: colors.primary, backgroundColor: colors.primaryTint },
  dayText: { fontSize: fontSize.body, fontWeight: '600', color: colors.text },
  offText: { color: colors.disabledText },
  selectedText: { color: colors.primaryStrong },
  back: { alignSelf: 'center', minHeight: sizes.touchTarget, justifyContent: 'center' },
  backText: { fontSize: fontSize.small, fontWeight: '600', color: colors.link },
});
