import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import type {
  VehicleMyListItemResponseDto,
  VehicleMyListItemResponseDtoListingState,
} from '@/api/generated/model';
import { Button } from '@/components/button';
import { usePullToRefresh } from '@/components/pull-to-refresh';
import { PillFilters, type PillOption } from '@/components/pill-filters';
import { QueryState } from '@/components/query-state';
import { Screen } from '@/components/screen';
import { LISTING_STATE_LABELS } from '@/features/vehicles/labels';
import { VEHICLE_ERROR_MESSAGES } from '@/features/vehicles/messages';
import { useNewVehicleStore } from '@/features/vehicles/new-vehicle-store';
import { useMyVehicles } from '@/features/vehicles/use-my-vehicles';
import { colors, fontSize, radii, sizes, spacing } from '@/theme';

import { EarnIntro } from './earn-intro';
import { VehicleRow } from './vehicle-row';
import { Text, TextInput } from '@/components/text';

type Filter = 'all' | VehicleMyListItemResponseDtoListingState;

/** The search and the state pills only help above this number of cars. */
const FILTERS_FROM = 6;

const STATES = Object.keys(LISTING_STATE_LABELS) as VehicleMyListItemResponseDtoListingState[];

function normalize(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
}

function plural(count: number, word: string): string {
  return `${count} ${word}${count > 1 ? 's' : ''}`;
}

function summary(vehicles: readonly VehicleMyListItemResponseDto[]): string {
  const online = vehicles.filter((vehicle) => vehicle.listing_state === 'online').length;
  return `${plural(vehicles.length, 'voiture')} · ${online} en ligne`;
}

function addVehicle() {
  useNewVehicleStore.getState().reset();
  router.push('/vehicles/new/car');
}

function openVehicle(id: string) {
  router.push({ pathname: '/vehicles/[id]', params: { id } });
}

function VehicleList({ vehicles }: { vehicles: VehicleMyListItemResponseDto[] }) {
  const refreshControl = usePullToRefresh();
  const [filter, setFilter] = useState<Filter>('all');
  const [text, setText] = useState('');
  const withFilters = vehicles.length >= FILTERS_FROM;

  const options = useMemo<PillOption<Filter>[]>(
    () => [
      { value: 'all', label: 'Toutes', count: vehicles.length },
      ...STATES.map((state) => ({
        value: state,
        label: LISTING_STATE_LABELS[state],
        count: vehicles.filter((vehicle) => vehicle.listing_state === state).length,
      })),
    ],
    [vehicles],
  );

  const shown = useMemo(() => {
    if (!withFilters) return vehicles;
    const typed = normalize(text);
    return vehicles.filter(
      (vehicle) =>
        (filter === 'all' || vehicle.listing_state === filter) &&
        (!typed ||
          normalize(`${vehicle.brand} ${vehicle.model} ${vehicle.license_plate}`).includes(typed)),
    );
  }, [filter, text, vehicles, withFilters]);

  const header = (
    <View style={styles.header}>
      {withFilters ? (
        <>
          <TextInput
            accessibilityLabel="Chercher une voiture"
            placeholder="Chercher une voiture"
            placeholderTextColor={colors.textFaint}
            value={text}
            onChangeText={setText}
            autoCorrect={false}
            style={styles.search}
          />
          <PillFilters options={options} selected={filter} onSelect={setFilter} hideEmpty />
        </>
      ) : null}
    </View>
  );

  return (
    <FlatList
      refreshControl={refreshControl}
      showsVerticalScrollIndicator={false}
      data={shown}
      keyExtractor={(vehicle) => vehicle.id}
      renderItem={({ item }) => <VehicleRow vehicle={item} onPress={openVehicle} />}
      ListHeaderComponent={header}
      ListEmptyComponent={<Text style={styles.none}>Aucune voiture ne correspond.</Text>}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.list}
    />
  );
}

export function MyVehiclesScreen() {
  const vehicles = useMyVehicles();
  const hasVehicles = (vehicles.data?.length ?? 0) > 0;
  const noVehicle = vehicles.data !== undefined && !hasVehicles;

  return (
    <Screen
      scroll={false}
      title="Mes voitures"
      subtitle={hasVehicles && vehicles.data ? summary(vehicles.data) : undefined}
      footer={
        hasVehicles ? (
          <Button label="+ Ajouter une voiture" onPress={addVehicle} />
        ) : noVehicle ? (
          <Button label="Ajouter ma voiture" onPress={addVehicle} />
        ) : undefined
      }
    >
      <QueryState
        query={vehicles}
        skeleton="row"
        errorMessages={VEHICLE_ERROR_MESSAGES}
        isEmpty={(data) => data.length === 0}
        empty={<EarnIntro />}
      >
        {(data) => <VehicleList vehicles={data} />}
      </QueryState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md, paddingBottom: spacing.lg },
  header: { gap: spacing.md, paddingBottom: spacing.sm },
  search: {
    minHeight: sizes.button,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    fontSize: fontSize.bodyLarge,
    color: colors.text,
    backgroundColor: colors.surface,
  },
  none: { fontSize: fontSize.body, color: colors.textMuted },
});
