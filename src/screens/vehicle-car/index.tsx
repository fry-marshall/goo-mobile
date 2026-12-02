import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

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
import { VEHICLE_TYPE_LABELS } from '@/features/vehicles/labels';
import { VEHICLE_ERROR_MESSAGES } from '@/features/vehicles/messages';
import {
  NEW_VEHICLE_STEPS,
  useNewVehicleStore,
  type NewVehicleDraft,
} from '@/features/vehicles/new-vehicle-store';
import { useOwnerVehicle } from '@/features/vehicles/use-owner-vehicle';
import { VehicleEditScreen } from '@/screens/owner-vehicle/edit-screen';
import { colors, sizes, spacing } from '@/theme';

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

/** Two or three choices side by side (prototype « .seg »). */
function Segmented<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: readonly { value: T; label: string }[];
  value: T | null;
  onChange: (value: T) => void;
}) {
  return (
    <View style={styles.seg}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={String(option.value)}
            accessibilityRole="button"
            accessibilityLabel={option.label}
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={[styles.segItem, selected ? styles.segItemOn : null]}
          >
            <Text style={[styles.segText, selected ? styles.segTextOn : null]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function RoundButton({
  label,
  sign,
  disabled,
  onPress,
}: {
  label: string;
  sign: '−' | '+';
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={6}
      onPress={onPress}
      style={[styles.round, disabled ? styles.roundOff : null]}
    >
      <Text style={styles.roundSign}>{sign}</Text>
    </Pressable>
  );
}

/**
 * As in the prototype, each field shows once the one before is filled: the brand, then the
 * model, then the year and the gearbox, the seats, the type, and last the plate.
 */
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
      <BrandModelPicker
        brand={draft.brand}
        model={draft.model}
        onChange={({ brand, model }) => update({ brand, model })}
      />
      {draft.brand && draft.model ? (
        <>
          <View style={styles.card}>
            <View style={[styles.cardRow, styles.cardLine]}>
              <Text style={styles.cardLabel}>Année</Text>
              <View style={styles.year}>
                <RoundButton
                  label="Année d'avant"
                  sign="−"
                  disabled={draft.year <= OLDEST_YEAR}
                  onPress={() => update({ year: draft.year - 1 })}
                />
                <Text style={styles.yearText}>{String(draft.year)}</Text>
                <RoundButton
                  label="Année d'après"
                  sign="+"
                  disabled={draft.year >= lastYear}
                  onPress={() => update({ year: draft.year + 1 })}
                />
              </View>
            </View>
            <View style={[styles.cardRow, draft.transmission ? styles.cardLine : null]}>
              <Text style={styles.cardLabel}>Boîte</Text>
              <Segmented
                options={TRANSMISSIONS}
                value={draft.transmission}
                onChange={(transmission) => update({ transmission })}
              />
            </View>
            {draft.transmission ? (
              <View style={styles.cardRow}>
                <Text style={styles.cardLabel}>Places</Text>
                <Segmented
                  options={SEATS}
                  value={draft.seats}
                  onChange={(seats) => update({ seats })}
                />
              </View>
            ) : null}
          </View>
          {draft.transmission && draft.seats ? (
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
          ) : null}
          {draft.transmission && draft.seats && draft.vehicleType ? (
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
          ) : null}
        </>
      ) : null}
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
      <StepHeader step={1} total={NEW_VEHICLE_STEPS.length} title="Quelle voiture ?" />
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
  label: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: colors.textSecondary },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  card: {
    paddingHorizontal: spacing.lg,
    paddingVertical: 2,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    backgroundColor: colors.surface,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  cardLine: { borderBottomWidth: 1, borderBottomColor: colors.borderSoft },
  cardLabel: { fontSize: 15, fontWeight: '600', color: colors.text },
  year: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  yearText: { width: 48, textAlign: 'center', fontSize: 17, fontWeight: '700', color: colors.text },
  round: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.roundBorder,
    backgroundColor: colors.surface,
  },
  roundOff: { opacity: 0.4 },
  roundSign: { fontSize: 18, lineHeight: 20, fontWeight: '700', color: colors.text },
  seg: {
    flexDirection: 'row',
    gap: 2,
    padding: 3,
    borderRadius: 10,
    backgroundColor: colors.roundBorder,
  },
  segItem: { height: 32, justifyContent: 'center', paddingHorizontal: spacing.md, borderRadius: 8 },
  segItemOn: {
    backgroundColor: colors.surface,
    shadowColor: '#000000',
    shadowOpacity: 0.1,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  segText: { fontSize: 14, fontWeight: '600', color: colors.textMuted },
  segTextOn: { color: colors.text },
  input: {
    height: sizes.button,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
    backgroundColor: colors.surface,
  },
});
