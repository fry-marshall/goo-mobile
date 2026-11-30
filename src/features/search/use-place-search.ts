import { useGeoAutocomplete, useGeoGetPlace, useGeoReverse } from '@/api/generated/geo/geo';
import type { DeviceLocation } from '@/features/location/use-device-location';

export const PLACE_QUERY_MIN_LENGTH = 3;

export function usePlaceSuggestions(text: string) {
  return useGeoAutocomplete(
    { q: text },
    { query: { enabled: text.trim().length >= PLACE_QUERY_MIN_LENGTH } },
  );
}

export function usePlaceDetails(placeId: string | null) {
  return useGeoGetPlace(placeId ?? '', { query: { enabled: placeId !== null } });
}

export function useReversePlace(location: DeviceLocation | null) {
  return useGeoReverse(
    { lat: location?.latitude ?? 0, lng: location?.longitude ?? 0 },
    { query: { enabled: location !== null } },
  );
}
