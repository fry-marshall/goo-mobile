import { useState } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { formatMonth } from '@/lib/format';
import { colors, fontSize, lineHeight, radii, sizes, spacing } from '@/theme';
import { Text } from '@/components/text';

export type AvailabilityCalendarProps = {
  closedDays: readonly string[];
  rentedDays: readonly string[];
  closedWeekdays: readonly number[];
  onToggleDay: (day: string) => void;
  disabled?: boolean;
};

type DayState = 'libre' | 'pas libre' | 'louée' | 'passé';

/** Closed and rented days can be set up to 90 days ahead: this month and the next two. */
const MONTHS_AHEAD = 2;
const WEEKDAY_INITIALS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'] as const;

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/** Days are dates in Abidjan, which is UTC all year round. */
function isoDay(year: number, month: number, day: number): string {
  return `${year}-${pad(month + 1)}-${pad(day)}`;
}

function monthDays(year: number, month: number): number {
  return new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
}

/** Empty cells before the 1st, weeks starting on Monday. */
function leadingBlanks(year: number, month: number): number {
  return (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7;
}

function Day({
  day,
  label,
  state,
  disabled,
  onPress,
}: {
  day: number;
  label: string;
  state: DayState;
  disabled: boolean;
  onPress: () => void;
}) {
  const past = state === 'passé';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${day} ${label}, ${state}`}
      accessibilityState={{ disabled: past || disabled }}
      disabled={past || disabled}
      onPress={onPress}
      style={[styles.day, styles[STATE_STYLES[state]]]}
    >
      <Text style={[styles.dayText, past ? styles.pastText : null]}>{day}</Text>
    </Pressable>
  );
}

const STATE_STYLES = {
  libre: 'free',
  'pas libre': 'closed',
  louée: 'rented',
  passé: 'past',
} as const;

export function AvailabilityCalendar({
  closedDays,
  rentedDays,
  closedWeekdays,
  onToggleDay,
  disabled = false,
}: AvailabilityCalendarProps) {
  const now = new Date();
  const today = isoDay(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const [offset, setOffset] = useState(0);
  const first = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, 1));
  const year = first.getUTCFullYear();
  const month = first.getUTCMonth();
  const monthName = formatMonth(first.toISOString());

  function stateOf(day: number): DayState {
    const iso = isoDay(year, month, day);
    if (iso < today) return 'passé';
    if (rentedDays.includes(iso)) return 'louée';
    const weekday = new Date(Date.UTC(year, month, day)).getUTCDay();
    if (closedDays.includes(iso) || closedWeekdays.includes(weekday)) return 'pas libre';
    return 'libre';
  }

  const cells: (number | null)[] = [
    ...Array.from({ length: leadingBlanks(year, month) }, () => null),
    ...Array.from({ length: monthDays(year, month) }, (_, index) => index + 1),
  ];
  // One row per week: seven cells that share the width, so a narrow screen never wraps Sunday.
  const weeks: (number | null)[][] = [];
  for (let start = 0; start < cells.length; start += 7) {
    const week = cells.slice(start, start + 7);
    weeks.push([...week, ...Array.from({ length: 7 - week.length }, () => null)]);
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Mois précédent"
          accessibilityState={{ disabled: offset === 0 }}
          disabled={offset === 0}
          onPress={() => setOffset(offset - 1)}
          style={styles.arrow}
        >
          <Text style={[styles.arrowText, offset === 0 ? styles.pastText : null]}>‹</Text>
        </Pressable>
        <Text accessibilityRole="header" style={styles.month}>
          {`${monthName} ${year}`}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Mois suivant"
          accessibilityState={{ disabled: offset === MONTHS_AHEAD }}
          disabled={offset === MONTHS_AHEAD}
          onPress={() => setOffset(offset + 1)}
          style={styles.arrow}
        >
          <Text style={[styles.arrowText, offset === MONTHS_AHEAD ? styles.pastText : null]}>
            ›
          </Text>
        </Pressable>
      </View>
      <View style={styles.grid}>
        <View style={styles.week}>
          {WEEKDAY_INITIALS.map((initial, index) => (
            <View key={index} style={styles.cell}>
              <Text style={styles.weekday}>{initial}</Text>
            </View>
          ))}
        </View>
        {weeks.map((week, weekIndex) => (
          <View key={weekIndex} style={styles.week}>
            {week.map((day, index) => (
              <View key={index} style={styles.cell}>
                {day === null ? null : (
                  <Day
                    day={day}
                    label={monthName}
                    state={stateOf(day)}
                    disabled={disabled}
                    onPress={() => onToggleDay(isoDay(year, month, day))}
                  />
                )}
              </View>
            ))}
          </View>
        ))}
      </View>
      <View style={styles.legend}>
        <Legend style={styles.free} label="Libre" />
        <Legend style={styles.closed} label="Pas libre" />
        <Legend style={styles.rented} label="Louée" />
      </View>
    </View>
  );
}

function Legend({ style, label }: { style: StyleProp<ViewStyle>; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.dot, style]} />
      <Text style={styles.legendText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  arrow: {
    width: sizes.touchTarget,
    height: sizes.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowText: { fontSize: fontSize.title, color: colors.text },
  month: {
    fontSize: fontSize.bodyLarge,
    lineHeight: lineHeight.bodyLarge,
    fontWeight: '700',
    color: colors.text,
  },
  grid: { gap: 0 },
  week: { flexDirection: 'row' },
  cell: { flex: 1, aspectRatio: 1, padding: spacing.xxs },
  weekday: {
    textAlign: 'center',
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.textMuted,
  },
  day: { flex: 1, borderRadius: radii.sm, alignItems: 'center', justifyContent: 'center' },
  dayText: { fontSize: fontSize.small, fontWeight: '600', color: colors.text },
  pastText: { color: colors.textFaint },
  free: { backgroundColor: colors.neutralSoft },
  closed: { backgroundColor: colors.dangerSoft, borderWidth: 1.5, borderColor: colors.danger },
  rented: { backgroundColor: colors.successSoft, borderWidth: 1.5, borderColor: colors.success },
  past: { backgroundColor: 'transparent' },
  legend: { flexDirection: 'row', gap: spacing.lg },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  dot: { width: spacing.md, height: spacing.md, borderRadius: radii.pill },
  legendText: {
    fontSize: fontSize.caption,
    lineHeight: lineHeight.caption,
    color: colors.textMuted,
  },
});
