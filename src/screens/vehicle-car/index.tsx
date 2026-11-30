import { router } from 'expo-router';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import type {
  CreateVehicleDtoTransmission,
  CreateVehicleDtoVehicleType,
} from '@/api/generated/model';
import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { Screen } from '@/components/screen';
import { StepHeader } from '@/components/step-header';
import { Stepper } from '@/components/stepper';
import { VEHICLE_TYPE_LABELS } from '@/features/vehicles/labels';
import {
  NEW_VEHICLE_STEPS,
  useNewVehicleStore,
  type NewVehicleDraft,
} from '@/features/vehicles/new-vehicle-store';
import { colors, fontSize, lineHeight, radii, sizes, spacing } from '@/theme';

import { BrandModelPicker } from './brand-model-picker';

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

function isComplete(draft: NewVehicleDraft): boolean {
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

export function VehicleCarScreen(_props: VehicleCarScreenProps) {
  const draft = useNewVehicleStore();
  const { update } = draft;
  const lastYear = new Date().getFullYear() + 1;

  return (
    <Screen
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
    </Screen>
  );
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
