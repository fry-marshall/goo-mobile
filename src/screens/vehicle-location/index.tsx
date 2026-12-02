import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { geoGetPlace } from '@/api/generated/geo/geo';
import type {
  PlaceDetailsResponseDto,
  PlaceSuggestionResponseDto,
  VehicleDetailResponseDto,
} from '@/api/generated/model';
import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { QueryState } from '@/components/query-state';
import { Screen } from '@/components/screen';
import { StepHeader } from '@/components/step-header';
import { PLACE_QUERY_MIN_LENGTH, usePlaceSuggestions } from '@/features/search/use-place-search';
import { VEHICLE_ERROR_MESSAGES } from '@/features/vehicles/messages';
import {
  NEW_VEHICLE_STEPS,
  useNewVehicleStore,
  type NewVehicleDraft,
} from '@/features/vehicles/new-vehicle-store';
import { useOwnerVehicle } from '@/features/vehicles/use-owner-vehicle';
import { VehicleEditScreen } from '@/screens/owner-vehicle/edit-screen';
import { useCurrentPlace } from '@/screens/where-sheet/use-current-place';
import { colors, fontSize, lineHeight, radii, sizes, spacing } from '@/theme';
import { Text, TextInput } from '@/components/text';

export type VehicleLocationScreenProps = { vehicleId?: string };

const TYPING_DELAY_MS = 250;

function useDebounced(text: string): string {
  const [value, setValue] = useState(text);
  useEffect(() => {
    const timer = setTimeout(() => setValue(text), TYPING_DELAY_MS);
    return () => clearTimeout(timer);
  }, [text]);
  return value;
}

type VehicleLocation = NonNullable<NewVehicleDraft['location']>;

function LocationPicker({
  location,
  onChoose,
}: {
  location: VehicleLocation | null;
  onChoose: (location: VehicleLocation) => void;
}) {
  const [text, setText] = useState('');
  const query = useDebounced(text.trim());
  const suggestions = usePlaceSuggestions(query);
  const current = useCurrentPlace();
  const [picking, setPicking] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  function choose(place: PlaceDetailsResponseDto, address = place.address) {
    onChoose({
      address,
      area: place.area ?? place.address.split(',')[0]?.trim() ?? place.address,
      latitude: place.latitude,
      longitude: place.longitude,
    });
    setText('');
  }

  async function pickSuggestion(suggestion: PlaceSuggestionResponseDto) {
    setPicking(suggestion.placeId);
    setFailed(false);
    try {
      choose(await geoGetPlace(suggestion.placeId));
    } catch {
      setFailed(true);
    } finally {
      setPicking(null);
    }
  }

  async function pickCurrent() {
    const place = await current.locate();
    if (place) choose(place);
  }

  const showSuggestions = query.length >= PLACE_QUERY_MIN_LENGTH;

  return (
    <>
      {location ? (
        <View accessibilityLabel={`Adresse choisie : ${location.address}`} style={styles.chosen}>
          <Text style={styles.chosenText}>{location.address}</Text>
        </View>
      ) : null}
      <TextInput
        accessibilityLabel="Cherchez l'adresse"
        placeholder="Cherchez l'adresse"
        placeholderTextColor={colors.textFaint}
        value={text}
        onChangeText={setText}
        autoCorrect={false}
        style={styles.input}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Là où je suis maintenant"
        accessibilityState={{ busy: current.status === 'locating' }}
        disabled={current.status === 'locating'}
        onPress={() => void pickCurrent()}
        style={({ pressed }) => [styles.currentRow, pressed ? styles.pressed : null]}
      >
        <Icon name="locate-blue" size={24} />
        <View style={styles.texts}>
          <Text style={styles.current}>Là où je suis maintenant</Text>
          <Text style={styles.currentDetail}>Utiliser ma position</Text>
        </View>
        {current.status === 'locating' ? <ActivityIndicator color={colors.info} /> : null}
      </Pressable>
      {current.status === 'denied' ? (
        <Text style={styles.message}>
          {"La position n'est pas autorisée. Cherchez plutôt l'adresse."}
        </Text>
      ) : null}
      {current.status === 'failed' || failed || suggestions.isError ? (
        <Text style={styles.message}>{"Ce lieu n'a pas pu être trouvé. Réessayez."}</Text>
      ) : null}
      {showSuggestions
        ? (suggestions.data ?? []).map((suggestion) => (
            <Pressable
              key={suggestion.placeId}
              accessibilityRole="button"
              accessibilityLabel={`${suggestion.title}, ${suggestion.description}`}
              accessibilityState={{ busy: picking === suggestion.placeId }}
              disabled={picking !== null}
              onPress={() => void pickSuggestion(suggestion)}
              style={styles.row}
            >
              <View style={styles.texts}>
                <Text style={styles.title}>{suggestion.title}</Text>
                <Text style={styles.description}>{suggestion.description}</Text>
              </View>
            </Pressable>
          ))
        : null}
    </>
  );
}

const ADDRESS_DETAIL = "L'adresse exacte ne lui est donnée qu'après paiement.";

function NewVehicleLocation() {
  const location = useNewVehicleStore((state) => state.location);
  const update = useNewVehicleStore((state) => state.update);

  return (
    <Screen
      back={false}
      keyboardAware
      footer={
        <Button
          label="Continuer"
          disabled={location === null}
          onPress={() => router.push('/vehicles/new/payout')}
        />
      }
    >
      <StepHeader
        step={3}
        total={NEW_VEHICLE_STEPS.length}
        title="Où est la voiture ?"
        detail={ADDRESS_DETAIL}
      />
      <LocationPicker location={location} onChoose={(chosen) => update({ location: chosen })} />
    </Screen>
  );
}

function savedLocation(vehicle: VehicleDetailResponseDto): VehicleLocation | null {
  const { location, location_latitude: latitude, location_longitude: longitude } = vehicle;
  if (!location || latitude === undefined || longitude === undefined) return null;
  return { address: location, area: vehicle.area, latitude, longitude };
}

function EditVehicleLocation({
  vehicleId,
  saved,
}: {
  vehicleId: string;
  saved: VehicleLocation | null;
}) {
  const [location, setLocation] = useState(saved);
  const change =
    location && location !== saved
      ? {
          location: location.address,
          location_latitude: location.latitude,
          location_longitude: location.longitude,
          area: location.area,
        }
      : null;

  return (
    <VehicleEditScreen
      vehicleId={vehicleId}
      title="Où est la voiture ?"
      detail={ADDRESS_DETAIL}
      change={change}
    >
      <LocationPicker location={location} onChoose={setLocation} />
    </VehicleEditScreen>
  );
}

function EditVehicleLocationLoader({ vehicleId }: { vehicleId: string }) {
  const vehicle = useOwnerVehicle(vehicleId);
  return (
    <QueryState query={vehicle} skeleton="row" errorMessages={VEHICLE_ERROR_MESSAGES}>
      {(data) => <EditVehicleLocation vehicleId={vehicleId} saved={savedLocation(data)} />}
    </QueryState>
  );
}

export function VehicleLocationScreen({ vehicleId }: VehicleLocationScreenProps) {
  return vehicleId ? <EditVehicleLocationLoader vehicleId={vehicleId} /> : <NewVehicleLocation />;
}

const styles = StyleSheet.create({
  chosen: { padding: spacing.lg, borderRadius: radii.md, backgroundColor: colors.primaryTint },
  chosenText: {
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    fontWeight: '600',
    color: colors.text,
  },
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
  row: {
    minHeight: sizes.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSoft,
    paddingVertical: spacing.sm,
  },
  currentRow: {
    minHeight: sizes.button,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: colors.infoBorder,
    backgroundColor: colors.infoSoft,
  },
  pressed: { opacity: 0.7 },
  current: { fontSize: fontSize.body, fontWeight: '700', color: colors.info },
  currentDetail: { fontSize: fontSize.small, lineHeight: lineHeight.small, color: colors.info },
  texts: { flex: 1, gap: spacing.xxs },
  title: { fontSize: fontSize.body, fontWeight: '600', color: colors.text },
  description: { fontSize: fontSize.small, lineHeight: lineHeight.small, color: colors.textMuted },
  message: { fontSize: fontSize.small, lineHeight: lineHeight.small, color: colors.textSecondary },
});
