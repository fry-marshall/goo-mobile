import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type {
  CreateVehicleDtoTransmission,
  CreateVehicleDtoVehicleType,
  UpdateOwnerVehicleDto,
  VehicleDetailResponseDto,
} from '@/api/generated/model';
import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { QueryState } from '@/components/query-state';
import { Screen } from '@/components/screen';
import { StepHeader } from '@/components/step-header';
import { Stepper } from '@/components/stepper';
import { VEHICLE_TYPE_LABELS } from '@/features/vehicles/labels';
import { VEHICLE_ERROR_MESSAGES } from '@/features/vehicles/messages';
import {
  NEW_VEHICLE_STEPS,
  useNewVehicleStore,
  type NewVehicleDraft,
} from '@/features/vehicles/new-vehicle-store';
import { useOwnerVehicle } from '@/features/vehicles/use-owner-vehicle';
import { VehicleEditScreen } from '@/screens/owner-vehicle/edit-screen';
import { colors, fontSize, lineHeight, radii, sizes, spacing } from '@/theme';

import { BrandModelPicker } from './brand-model-picker';
import { Text, TextInput } from '@/components/text';

export type VehicleCarScreenProps = { vehicleId?: string };

const OLDEST_YEAR = 1980;

const TRANSMISSIONS: readonly { value: CreateVehicleDtoTransmission; label: string }[] = [
  { value: 'automatic', label: 'Automatique' },
  { value: 'manual', label: 'Manuelle' },
];

const SEATS: readonly { value: number; label: string }[] = [
  { value: 5, label: '5' },
  { value: 7, label: '7 et +' },
];

const VEHICLE_TYPES = Object.entries(VEHICLE_TYPE_LABELS) as [
  CreateVehicleDtoVehicleType,
  string,
][];

type CarDraft = Pick<
  NewVehicleDraft,
  'brand' | 'model' | 'year' | 'transmission' | 'seats' | 'vehicleType' | 'licensePlate'
>;

function isComplete(draft: CarDraft): boolean {
  return Boolean(
    draft.brand &&
    draft.model &&
    draft.transmission &&
    draft.seats &&
    draft.vehicleType &&
    draft.licensePlate.trim(),
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.label}>{title}</Text>
      {children}
    </View>
  );
}

function CarFields({
  draft,
  update,
}: {
  draft: CarDraft;
  update: (patch: Partial<CarDraft>) => void;
}) {
  const lastYear = new Date().getFullYear() + 1;

  return (
    <>
      <Section title="Marque et modèle">
        <BrandModelPicker
          brand={draft.brand}
          model={draft.model}
          onChange={({ brand, model }) => update({ brand, model })}
        />
      </Section>
      <Section title="Type de voiture">
        <View style={styles.choices}>
          {VEHICLE_TYPES.map(([value, label]) => (
            <Chip
              key={value}
              label={label}
              selected={draft.vehicleType === value}
              onPress={() => update({ vehicleType: value })}
            />
          ))}
        </View>
      </Section>
      <Section title="Année">
        <Stepper
          value={draft.year}
          min={OLDEST_YEAR}
          max={lastYear}
          label={String(draft.year)}
          decrementLabel="Année d'avant"
          incrementLabel="Année d'après"
          onChange={(year) => update({ year })}
        />
      </Section>
      <Section title="Boîte">
        <View style={styles.choices}>
          {TRANSMISSIONS.map(({ value, label }) => (
            <Chip
              key={value}
              label={label}
              selected={draft.transmission === value}
              onPress={() => update({ transmission: value })}
            />
          ))}
        </View>
      </Section>
      <Section title="Places">
        <View style={styles.choices}>
          {SEATS.map(({ value, label }) => (
            <Chip
              key={value}
              label={label}
              selected={draft.seats === value}
              onPress={() => update({ seats: value })}
            />
          ))}
        </View>
      </Section>
      <Section title="Plaque d'immatriculation">
        <TextInput
          accessibilityLabel="Plaque d'immatriculation"
          placeholder="Ex. 1234 AB 01"
          placeholderTextColor={colors.textFaint}
          value={draft.licensePlate}
          onChangeText={(licensePlate) => update({ licensePlate })}
          autoCapitalize="characters"
          autoCorrect={false}
          style={styles.input}
        />
      </Section>
    </>
  );
}

function NewVehicleCar() {
  const draft = useNewVehicleStore();

  return (
    <Screen
      back={false}
      keyboardAware
      footer={
        <Button
          label="Continuer"
          disabled={!isComplete(draft)}
          onPress={() => router.push('/vehicles/new/price')}
        />
      }
    >
      <StepHeader step={1} total={NEW_VEHICLE_STEPS.length} title="La voiture" />
      <CarFields draft={draft} update={draft.update} />
    </Screen>
  );
}

function savedCar(vehicle: VehicleDetailResponseDto): CarDraft {
  return {
    brand: vehicle.brand,
    model: vehicle.model,
    year: vehicle.year,
    transmission: vehicle.transmission,
    seats: vehicle.nb_seats,
    vehicleType: vehicle.vehicle_type,
    licensePlate: vehicle.license_plate ?? '',
  };
}

function toChange(draft: CarDraft): UpdateOwnerVehicleDto | null {
  const { transmission, seats, vehicleType } = draft;
  if (!isComplete(draft) || !transmission || !seats || !vehicleType) return null;
  return {
    brand: draft.brand,
    model: draft.model,
    year: draft.year,
    transmission,
    nb_seats: seats,
    vehicle_type: vehicleType,
    license_plate: draft.licensePlate.trim(),
  };
}

function EditVehicleCar({ vehicleId, saved }: { vehicleId: string; saved: CarDraft }) {
  const [draft, setDraft] = useState(saved);

  return (
    <VehicleEditScreen vehicleId={vehicleId} title="La voiture" change={toChange(draft)}>
      <CarFields
        draft={draft}
        update={(patch) => setDraft((current) => ({ ...current, ...patch }))}
      />
    </VehicleEditScreen>
  );
}

function EditVehicleCarLoader({ vehicleId }: { vehicleId: string }) {
  const vehicle = useOwnerVehicle(vehicleId);
  return (
    <QueryState query={vehicle} skeleton="card" errorMessages={VEHICLE_ERROR_MESSAGES}>
      {(data) => <EditVehicleCar vehicleId={vehicleId} saved={savedCar(data)} />}
    </QueryState>
  );
}

export function VehicleCarScreen({ vehicleId }: VehicleCarScreenProps) {
  return vehicleId ? <EditVehicleCarLoader vehicleId={vehicleId} /> : <NewVehicleCar />;
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  label: {
    fontSize: fontSize.small,
    lineHeight: lineHeight.small,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  input: {
    minHeight: sizes.button,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    fontSize: fontSize.bodyLarge,
    color: colors.text,
    backgroundColor: colors.surface,
  },
});
