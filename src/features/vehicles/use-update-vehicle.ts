import { useVehiclesUpdateOwnerVehicle } from '@/api/generated/vehicles/vehicles';

/** Any change, is_paused included; applied at once, without a new review (for now). */
export function useUpdateVehicle() {
  return useVehiclesUpdateOwnerVehicle();
}
