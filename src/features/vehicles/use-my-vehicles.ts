import { useVehiclesFindAllByUser } from '@/api/generated/vehicles/vehicles';

export function useMyVehicles() {
  return useVehiclesFindAllByUser();
}
