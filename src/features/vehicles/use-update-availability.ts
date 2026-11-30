import { useVehiclesUpdateClosedDays } from '@/api/generated/vehicles/vehicles';

export function useUpdateAvailability() {
  return useVehiclesUpdateClosedDays();
}
