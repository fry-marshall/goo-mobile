import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import type { OwnerPreviewResponseDto, VehicleMyListItemResponseDto } from '@/api/generated/model';
import { Button } from '@/components/button';
import { EmptyState } from '@/components/empty-state';
import { QueryState } from '@/components/query-state';
import { Screen } from '@/components/screen';
import { StepHeader } from '@/components/step-header';
import {
  NEW_VEHICLE_STEPS,
  useNewVehicleStore,
  type VehiclePrices,
} from '@/features/vehicles/new-vehicle-store';
import { VEHICLE_ERROR_MESSAGES } from '@/features/vehicles/messages';
import { useMyVehicles } from '@/features/vehicles/use-my-vehicles';
import { useOwnerPricePreview } from '@/features/vehicles/use-owner-price-preview';
import { VehicleEditScreen } from '@/screens/owner-vehicle/edit-screen';
import { colors, fontSize, lineHeight, radii, sizes, spacing } from '@/theme';

import { PricePreview } from './price-preview';
import { Text, TextInput } from '@/components/text';

export type VehiclePriceScreenProps = { vehicleId?: string };

const TYPING_DELAY_MS = 300;

type PriceKey = keyof VehiclePrices;

type Offer = {
  title: string;
  short: string;
  city: PriceKey;
  outside: PriceKey;
  cityPlaceholder: string;
  outsidePlaceholder: string;
};

const OFFERS: readonly Offer[] = [
  {
    title: 'Le client conduit lui-même',
    short: 'sans chauffeur',
    city: 'dailyPrice',
    outside: 'dailyPriceOutside',
    cityPlaceholder: 'Ex. 25 000',
    outsidePlaceholder: 'Ex. 30 000',
  },
  {
    title: 'Avec votre chauffeur',
    short: 'avec chauffeur',
    city: 'dailyPriceDriver',
    outside: 'dailyPriceDriverOutside',
    cityPlaceholder: 'Ex. 35 000',
    outsidePlaceholder: 'Ex. 40 000',
  },
];

const PREVIEW_KEYS: Record<PriceKey, keyof Omit<OwnerPreviewResponseDto, 'rate'>> = {
  dailyPrice: 'daily_price',
  dailyPriceOutside: 'daily_price_outside',
  dailyPriceDriver: 'daily_price_driver',
  dailyPriceDriverOutside: 'daily_price_driver_outside',
};

function useDebounced<T>(value: T): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), TYPING_DELAY_MS);
    return () => clearTimeout(timer);
  }, [value]);
  return debounced;
}

function toPrice(text: string): number | null {
  const digits = text.replace(/\D/g, '');
  return digits ? Number(digits) : null;
}

/** The driver's part as the API amounts show it: what the client pays on top with a driver. */
function driverPart(
  preview: OwnerPreviewResponseDto | undefined,
  withDriver: PriceKey,
  withoutDriver: PriceKey,
): number | undefined {
  const driver = preview?.[PREVIEW_KEYS[withDriver]];
  const alone = preview?.[PREVIEW_KEYS[withoutDriver]];
  if (!driver || !alone) return undefined;
  return driver.client_pays - alone.client_pays;
}

function Checkbox({
  label,
  accessibilityLabel,
  checked,
  onPress,
}: {
  label: string;
  accessibilityLabel?: string;
  checked: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessible
      accessibilityRole="checkbox"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ checked }}
      onPress={onPress}
      style={styles.checkRow}
    >
      <View style={[styles.box, checked ? styles.boxChecked : null]}>
        {checked ? <Text style={styles.tick}>✓</Text> : null}
      </View>
      <Text style={styles.checkLabel}>{label}</Text>
    </Pressable>
  );
}

function PriceInput({
  label,
  placeholder,
  value,
  onChange,
}: {
  label: string;
  placeholder: string;
  value: number | null;
  onChange: (value: number | null) => void;
}) {
  return (
    <View style={styles.inputRow}>
      <TextInput
        accessibilityLabel={label}
        placeholder={placeholder}
        placeholderTextColor={colors.textFaint}
        keyboardType="number-pad"
        value={value === null ? '' : String(value)}
        onChangeText={(text) => onChange(toPrice(text))}
        style={styles.input}
      />
      <Text style={styles.unit}>F / jour</Text>
    </View>
  );
}

type PriceForm = {
  checked: Record<PriceKey, boolean>;
  complete: boolean;
  setPrice: (key: PriceKey, value: number | null) => void;
  toggle: (keys: readonly PriceKey[], on: boolean) => void;
};

/** The offers ticked and their prices; an offer ticked without its price is not complete. */
function usePriceForm(
  prices: VehiclePrices,
  setPrices: (update: (current: VehiclePrices) => VehiclePrices) => void,
): PriceForm {
  const [checked, setChecked] = useState<Record<PriceKey, boolean>>(() => ({
    dailyPrice: prices.dailyPrice !== null || prices.dailyPriceDriver === null,
    dailyPriceDriver: prices.dailyPriceDriver !== null,
    dailyPriceOutside: prices.dailyPriceOutside !== null,
    dailyPriceDriverOutside: prices.dailyPriceDriverOutside !== null,
  }));

  function setPrice(key: PriceKey, value: number | null) {
    setPrices((current) => ({ ...current, [key]: value }));
  }

  function toggle(keys: readonly PriceKey[], on: boolean) {
    setChecked((current) => ({ ...current, ...Object.fromEntries(keys.map((key) => [key, on])) }));
    if (!on) {
      const cleared = Object.fromEntries(keys.map((key) => [key, null]));
      setPrices((current) => ({ ...current, ...cleared }));
    }
  }

  const anyPrice = OFFERS.some((offer) => (prices[offer.city] ?? 0) > 0);
  const offersComplete = OFFERS.every(
    (offer) =>
      (!checked[offer.city] || (prices[offer.city] ?? 0) > 0) &&
      (!checked[offer.outside] || (prices[offer.outside] ?? 0) > 0),
  );
  return { checked, complete: anyPrice && offersComplete, setPrice, toggle };
}

function PriceOffers({ prices, form }: { prices: VehiclePrices; form: PriceForm }) {
  const { checked, setPrice, toggle } = form;
  const preview = useOwnerPricePreview(useDebounced(prices));
  const data = preview.data;

  return (
    <>
      {OFFERS.map((offer) => (
        <View key={offer.city} style={styles.offer}>
          <Checkbox
            label={offer.title}
            checked={checked[offer.city]}
            onPress={() =>
              // Ticking an offer never ticks its price outside the city; unticking clears both.
              checked[offer.city]
                ? toggle([offer.city, offer.outside], false)
                : toggle([offer.city], true)
            }
          />
          {checked[offer.city] ? (
            <>
              <PriceInput
                label={`Prix par jour ${offer.short}`}
                placeholder={offer.cityPlaceholder}
                value={prices[offer.city]}
                onChange={(value) => setPrice(offer.city, value)}
              />
              <PricePreview
                preview={prices[offer.city] ? data?.[PREVIEW_KEYS[offer.city]] : undefined}
                rate={data?.rate}
                driverPart={
                  offer.city === 'dailyPriceDriver'
                    ? driverPart(data, 'dailyPriceDriver', 'dailyPrice')
                    : undefined
                }
              />
              <Checkbox
                label="Autre prix si le client sort de la ville"
                accessibilityLabel={`Autre prix si le client sort de la ville, ${offer.short}`}
                checked={checked[offer.outside]}
                onPress={() => toggle([offer.outside], !checked[offer.outside])}
              />
              {checked[offer.outside] ? (
                <>
                  <PriceInput
                    label={`Prix par jour hors de la ville ${offer.short}`}
                    placeholder={offer.outsidePlaceholder}
                    value={prices[offer.outside]}
                    onChange={(value) => setPrice(offer.outside, value)}
                  />
                  <PricePreview
                    preview={
                      prices[offer.outside] ? data?.[PREVIEW_KEYS[offer.outside]] : undefined
                    }
                    rate={data?.rate}
                    driverPart={
                      offer.outside === 'dailyPriceDriverOutside'
                        ? driverPart(data, 'dailyPriceDriverOutside', 'dailyPriceOutside')
                        : undefined
                    }
                  />
                </>
              ) : null}
            </>
          ) : null}
        </View>
      ))}
    </>
  );
}

function NewVehiclePrice() {
  const prices = useNewVehicleStore((state) => state.prices);
  const update = useNewVehicleStore((state) => state.update);
  const form = usePriceForm(prices, (change) =>
    update({ prices: change(useNewVehicleStore.getState().prices) }),
  );

  return (
    <Screen
      back={false}
      keyboardAware
      footer={
        <Button
          label="Continuer"
          disabled={!form.complete}
          onPress={() => router.push('/vehicles/new/location')}
        />
      }
    >
      <StepHeader
        step={2}
        total={NEW_VEHICLE_STEPS.length}
        title="Votre prix"
        detail="Le prix par jour, pour chaque formule que vous proposez."
      />
      <PriceOffers prices={prices} form={form} />
    </Screen>
  );
}

function given(price: number | null): number | undefined {
  return price && price > 0 ? price : undefined;
}

function EditVehiclePrice({ vehicleId, saved }: { vehicleId: string; saved: VehiclePrices }) {
  const [prices, setPrices] = useState(saved);
  const form = usePriceForm(prices, setPrices);
  const change = form.complete
    ? {
        daily_price: given(prices.dailyPrice),
        daily_price_outside: given(prices.dailyPriceOutside),
        daily_price_driver: given(prices.dailyPriceDriver),
        daily_price_driver_outside: given(prices.dailyPriceDriverOutside),
      }
    : null;

  return (
    <VehicleEditScreen
      vehicleId={vehicleId}
      title="Votre prix"
      detail="Le prix par jour, pour chaque formule que vous proposez."
      change={change}
    >
      <PriceOffers prices={prices} form={form} />
    </VehicleEditScreen>
  );
}

/** The 4 prices come from GET /vehicles/me: the owner page does not return them. */
function savedPrices(vehicle: VehicleMyListItemResponseDto): VehiclePrices {
  return {
    dailyPrice: vehicle.daily_price,
    dailyPriceOutside: vehicle.daily_price_outside,
    dailyPriceDriver: vehicle.daily_price_driver,
    dailyPriceDriverOutside: vehicle.daily_price_driver_outside,
  };
}

function EditVehiclePriceLoader({ vehicleId }: { vehicleId: string }) {
  const vehicles = useMyVehicles();
  return (
    <QueryState
      query={vehicles}
      skeleton="card"
      errorMessages={VEHICLE_ERROR_MESSAGES}
      isEmpty={(data) => !data.some((vehicle) => vehicle.id === vehicleId)}
      empty={<EmptyState title="Cette voiture n'est plus dans vos voitures." />}
    >
      {(data) => {
        const vehicle = data.find((item) => item.id === vehicleId);
        return vehicle ? (
          <EditVehiclePrice vehicleId={vehicleId} saved={savedPrices(vehicle)} />
        ) : null;
      }}
    </QueryState>
  );
}

export function VehiclePriceScreen({ vehicleId }: VehiclePriceScreenProps) {
  return vehicleId ? <EditVehiclePriceLoader vehicleId={vehicleId} /> : <NewVehiclePrice />;
}

const styles = StyleSheet.create({
  offer: {
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  checkRow: {
    minHeight: sizes.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  box: {
    width: spacing.xxl,
    height: spacing.xxl,
    borderRadius: radii.sm,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxChecked: { backgroundColor: colors.ink, borderColor: colors.ink },
  tick: { color: colors.inkInverse, fontSize: fontSize.small, fontWeight: '700' },
  checkLabel: {
    flex: 1,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    fontWeight: '600',
    color: colors.text,
  },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  input: {
    flex: 1,
    minHeight: sizes.button,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    fontSize: fontSize.bodyLarge,
    color: colors.text,
  },
  unit: { fontSize: fontSize.small, color: colors.textMuted },
});
