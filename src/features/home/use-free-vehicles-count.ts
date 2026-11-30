import { useVehiclesFindAvailable } from '@/api/generated/vehicles/vehicles';
import type { DeviceLocation } from '@/features/location/use-device-location';

/**
 * Free cars within 50 km (Abidjan centre without a location): limit 0 returns the total only.
 * Waits for `enabled` so the count is not asked first for Abidjan, then again for the phone.
 */
export function useFreeVehiclesCount(location: DeviceLocation | null, enabled = true) {
  return useVehiclesFindAvailable(
    { lat: location?.latitude, lng: location?.longitude, limit: 0 },
    { query: { enabled } },
  );
}
