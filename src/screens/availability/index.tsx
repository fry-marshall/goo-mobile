import { StyleSheet, View } from 'react-native';

import type { VehicleDetailResponseDto } from '@/api/generated/model';
import { Chip } from '@/components/chip';
import { QueryState } from '@/components/query-state';
import { Screen } from '@/components/screen';
import { getErrorMessage } from '@/features/errors/messages';
import {
  applyShortcut,
  toggleDay,
  toggleWeekday,
  type AvailabilityShortcut,
  type ClosedDays,
} from '@/features/vehicles/availability-shortcuts';
import { VEHICLE_ERROR_MESSAGES } from '@/features/vehicles/messages';
import { useOwnerVehicle } from '@/features/vehicles/use-owner-vehicle';
import { useUpdateAvailability } from '@/features/vehicles/use-update-availability';
import { colors, fontSize, lineHeight, spacing } from '@/theme';

import { AvailabilityCalendar } from './availability-calendar';
import { Text } from '@/components/text';

export type AvailabilityScreenProps = { vehicleId: string };

const SHORTCUTS: readonly { value: AvailabilityShortcut; label: string }[] = [
  { value: 'alwaysFree', label: 'Toujours libre' },
  { value: 'weekendsOnly', label: 'Le week-end seulement' },
  { value: 'notThisWeekend', label: 'Pas ce week-end' },
];

/** Monday first, as in the calendar; the value is the API weekday (0 is Sunday). */
const WEEKDAYS: readonly { value: number; label: string }[] = [
  { value: 1, label: 'Lundi' },
  { value: 2, label: 'Mardi' },
  { value: 3, label: 'Mercredi' },
  { value: 4, label: 'Jeudi' },
  { value: 5, label: 'Vendredi' },
  { value: 6, label: 'Samedi' },
  { value: 0, label: 'Dimanche' },
];

function closedDaysOf(vehicle: VehicleDetailResponseDto): ClosedDays {
  return {
    closedWeekdays: vehicle.closed_weekdays ?? [],
    closedDays: vehicle.closed_days ?? [],
  };
}

function Availability({ vehicle }: { vehicle: VehicleDetailResponseDto }) {
  const update = useUpdateAvailability();
  const current = closedDaysOf(vehicle);

  // Not optimistic: the calendar shows the days the API kept (a rented day stays rented).
  function send(next: ClosedDays) {
    if (update.isPending) return;
    update.mutate({
      id: vehicle.id,
      data: { closed_weekdays: next.closedWeekdays, closed_days: next.closedDays },
    });
  }

  return (
    <View style={styles.body}>
      <View style={styles.shortcuts}>
        {SHORTCUTS.map((shortcut) => (
          <Chip
            key={shortcut.value}
            label={shortcut.label}
            disabled={update.isPending}
            onPress={() => send(applyShortcut(shortcut.value, current, new Date()))}
          />
        ))}
      </View>
      <View style={styles.weekdays}>
        <Text style={styles.label}>Fermée chaque semaine le :</Text>
        <View style={styles.shortcuts}>
          {WEEKDAYS.map((weekday) => (
            <Chip
              key={weekday.value}
              label={weekday.label}
              selected={current.closedWeekdays.includes(weekday.value)}
              disabled={update.isPending}
              onPress={() => send(toggleWeekday(weekday.value, current))}
            />
          ))}
        </View>
      </View>
      {update.isError ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {getErrorMessage(update.error, VEHICLE_ERROR_MESSAGES)}
        </Text>
      ) : null}
      <AvailabilityCalendar
        closedDays={current.closedDays}
        closedWeekdays={current.closedWeekdays}
        rentedDays={vehicle.rented_days ?? []}
        disabled={update.isPending}
        onToggleDay={(day) => send(toggleDay(day, current))}
      />
      <Text style={styles.detail}>Personne ne peut demander un jour fermé.</Text>
    </View>
  );
}

export function AvailabilityScreen({ vehicleId }: AvailabilityScreenProps) {
  const vehicle = useOwnerVehicle(vehicleId);

  return (
    <Screen>
      <Text accessibilityRole="header" style={styles.title}>
        Quand est-elle libre ?
      </Text>
      <QueryState query={vehicle} skeleton="card" errorMessages={VEHICLE_ERROR_MESSAGES}>
        {(data) => <Availability vehicle={data} />}
      </QueryState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: fontSize.heading,
    lineHeight: lineHeight.heading,
    fontWeight: '700',
    color: colors.text,
  },
  body: { gap: spacing.lg },
  shortcuts: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  weekdays: { gap: spacing.sm },
  label: {
    fontSize: fontSize.small,
    lineHeight: lineHeight.small,
    fontWeight: '600',
    color: colors.text,
  },
  error: { fontSize: fontSize.small, lineHeight: lineHeight.small, color: colors.danger },
  detail: { fontSize: fontSize.small, lineHeight: lineHeight.small, color: colors.textMuted },
});
