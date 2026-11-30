import { useVehiclesDelete } from '@/api/generated/vehicles/vehicles';

export function useDeleteVehicle() {
  return useVehiclesDelete();
}
