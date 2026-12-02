import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Sheet } from '@/components/sheet';
import { Skeleton } from '@/components/skeleton';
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
  weekdayShort,
  shortDay,
} from '@/features/search/day-choices';
import { useSearchStore } from '@/features/search/search-store';
import { useVehiclePage } from '@/features/search/use-vehicle-page';
import { formatDateTime } from '@/lib/format';
import { colors, fontSize, sizes, spacing } from '@/theme';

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
  const startDate = useSearchStore((state) => state.startDate);
  const storedDays = useSearchStore((state) => state.days);
  const apply = useSearchStore((state) => state.apply);
  const vehicle = useVehiclePage(vehicleId);
  const blockedDays = vehicle.data?.blocked_days ?? NO_BLOCKED_DAYS;

  const today = useMemo(() => new Date(), []);
  const firstDay = abidjanDay(today);
  const days = useMemo(() => nextDays(today), [today]);

  const storedDay = startDate ? abidjanDay(new Date(startDate)) : '';
  const [day, setDay] = useState(storedDay >= firstDay ? storedDay : '');
  const [count, setCount] = useState(storedDays);
  const [step, setStep] = useState<'day' | 'days'>('day');
  const [month, setMonth] = useState<string | null>(null);

  function close() {
    if (router.canGoBack()) router.back();
    else closeSheet(vehicleId ? 'back' : '/search');
  }

  function choose(chosen: string) {
    setDay(chosen);
    setStep('days');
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

  if (step === 'days' && day) {
    const max = maxDaysBefore(day, blockedDays);
    const kept = max === undefined ? count : Math.min(count, max);
    const returnIso = returnDateTime(startDateTime(day), kept);
    return (
      <Sheet
        title="Vous la gardez combien de jours ?"
        validateLabel={vehicleId ? 'Valider' : 'Voir les voitures'}
        onValidate={validate}
        onClose={close}
        showClose={false}
        lead={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Changer le départ, ${weekdayShort(day)} ${shortDay(day)}`}
            onPress={() => setStep('day')}
            style={styles.back}
          >
            <Text
              style={styles.backText}
            >{`‹ Départ : ${weekdayShort(day)} ${shortDay(day)}`}</Text>
          </Pressable>
        }
      >
        <Stepper
          value={kept}
          min={1}
          max={max}
          label={daysLabel(kept)}
          detail={`Vous la rendez le ${formatDateTime(returnIso)}`}
          decrementLabel="Un jour de moins"
          incrementLabel="Un jour de plus"
          onChange={setCount}
        />
      </Sheet>
    );
  }

  return (
    <Sheet title="Vous prenez la voiture quel jour ?" onClose={close}>
      {vehicleId && vehicle.isLoading ? (
        <Skeleton variant="card" count={1} />
      ) : month ? (
        <MonthCalendar
          month={month}
          selected={day}
          firstDay={firstDay}
          blockedDays={blockedDays}
          onMonthChange={setMonth}
          onSelect={choose}
          onBackToNextDays={() => setMonth(null)}
        />
      ) : (
        <View style={styles.tiles}>
          <DayTiles
            days={days}
            selected={day}
            blockedDays={blockedDays}
            labelOf={(item) => dayLabel(item, today)}
            onSelect={choose}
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
        </View>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  tiles: { gap: spacing.md },
  back: { alignSelf: 'flex-start', minHeight: sizes.touchTarget, justifyContent: 'center' },
  backText: { fontSize: fontSize.sub, fontWeight: '600', color: colors.link },
});
