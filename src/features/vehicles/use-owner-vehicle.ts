import { useVehiclesFindOne } from '@/api/generated/vehicles/vehicles';

/** GET /vehicles/:id: the owner also gets listing_state, address, plate, payout and days. */
export function useOwnerVehicle(id: string) {
  return useVehiclesFindOne(id);
}
