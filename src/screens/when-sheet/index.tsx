import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Sheet } from '@/components/sheet';
import { Stepper } from '@/components/stepper';
import {
  abidjanDay,
  addDays,
  dayLabel,
  daysLabel,
  monthOf,
  NEXT_DAYS_COUNT,
  nextDays,
  returnDateTime,
  startDateTime,
} from '@/features/search/day-choices';
import { useSearchStore } from '@/features/search/search-store';
import { useVehiclePage } from '@/features/search/use-vehicle-page';
import { formatDateTime } from '@/lib/format';
import { colors, fontSize, spacing } from '@/theme';

import { DayTiles } from './day-tiles';
import { MonthCalendar } from './month-calendar';
import { Text } from '@/components/text';

export type WhenSheetScreenProps = { vehicleId?: string };

const NO_BLOCKED_DAYS: readonly string[] = [];

/**
 * The car cannot be kept over a day it is not free (closed, asked or rented): the days stop the
 * day before the next blocked one. Undefined when nothing blocks after the start.
 */
export function maxDaysBefore(day: string, blockedDays: readonly string[]): number | undefined {
  const next = blockedDays.filter((blocked) => blocked > day).sort()[0];
  if (!next) return undefined;
  return Math.round((Date.parse(next) - Date.parse(day)) / (24 * 60 * 60 * 1000));
}

function closeSheet(fallback: '/search' | 'back') {
  if (fallback === '/search') router.dismissTo('/search');
  else if (router.canGoBack()) router.back();
}

export function WhenSheetScreen({ vehicleId }: WhenSheetScreenProps) {
  const storedDays = useSearchStore((state) => state.days);
  const apply = useSearchStore((state) => state.apply);
  const vehicle = useVehiclePage(vehicleId);
  const loadingCar = Boolean(vehicleId) && vehicle.isLoading;
  const blockedDays = vehicle.data?.blocked_days ?? NO_BLOCKED_DAYS;

  const today = useMemo(() => new Date(), []);
  const firstDay = abidjanDay(today);
  const days = useMemo(() => nextDays(today), [today]);

  // No day stays chosen from last time: the sheet opens on a clean choice (Shallmar, 5/12).
  const [day, setDay] = useState('');
  const [count, setCount] = useState(storedDays);
  const [month, setMonth] = useState<string | null>(null);

  function close() {
    if (router.canGoBack()) router.back();
    else closeSheet(vehicleId ? 'back' : '/search');
  }

  function validate() {
    if (!day) return;
    const max = maxDaysBefore(day, blockedDays);
    apply({
      startDate: startDateTime(day),
      days: max === undefined ? count : Math.min(count, max),
    });
    closeSheet(vehicleId ? 'back' : '/search');
  }

  // One big sheet (Shallmar, 5/12): the chosen day stays orange and the number of days
  // appears right under it, without another screen.
  const max = day ? maxDaysBefore(day, blockedDays) : undefined;
  const kept = max === undefined ? count : Math.min(count, max);

  return (
    <Sheet
      title="Vous prenez la voiture quel jour ?"
      onClose={close}
      validateLabel={day ? (vehicleId ? 'Valider' : 'Voir les voitures') : undefined}
      onValidate={validate}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {month ? (
          <MonthCalendar
            month={month}
            selected={day}
            firstDay={firstDay}
            blockedDays={blockedDays}
            onMonthChange={setMonth}
            onSelect={setDay}
            onBackToNextDays={() => setMonth(null)}
          />
        ) : (
          <DayTiles
            days={days}
            selected={day}
            // While the car's closed days load, the tiles show but wait: the sheet does not grow.
            blockedDays={loadingCar ? days : blockedDays}
            labelOf={(item) => dayLabel(item, today)}
            onSelect={setDay}
            onOtherDate={() =>
              setMonth(
                monthOf(
                  day > addDays(firstDay, NEXT_DAYS_COUNT - 1)
                    ? day
                    : addDays(firstDay, NEXT_DAYS_COUNT),
                ),
              )
            }
          />
        )}
        {day ? (
          <View style={styles.days}>
            <Text accessibilityRole="header" style={styles.daysTitle}>
              Vous la gardez combien de jours ?
            </Text>
            <Stepper
              value={kept}
              min={1}
              max={max}
              label={daysLabel(kept)}
              detail={`Vous la rendez le ${formatDateTime(returnDateTime(startDateTime(day), kept))}`}
              decrementLabel="Un jour de moins"
              incrementLabel="Un jour de plus"
              onChange={setCount}
            />
          </View>
        ) : null}
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 0 },
  content: { gap: spacing.xl },
  days: { gap: spacing.md },
  daysTitle: { fontSize: fontSize.bodyLarge, fontWeight: '700', color: colors.text },
});
