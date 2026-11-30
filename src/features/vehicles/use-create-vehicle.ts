import { useVehiclesCreate } from '@/api/generated/vehicles/vehicles';

export function useCreateVehicle() {
  return useVehiclesCreate();
}
