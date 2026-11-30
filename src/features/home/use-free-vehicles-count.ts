import { useVehiclesFindAvailable } from '@/api/generated/vehicles/vehicles';
import type { DeviceLocation } from '@/features/location/use-device-location';

/** Free cars within 50 km (Abidjan centre without a location): limit 0 returns the total only. */
export function useFreeVehiclesCount(location: DeviceLocation | null) {
  return useVehiclesFindAvailable({
    lat: location?.latitude,
    lng: location?.longitude,
    limit: 0,
  });
}
