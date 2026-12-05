import { useVehiclesFindAllByUser } from '@/api/generated/vehicles/vehicles';

export function useMyVehicles(enabled = true) {
  return useVehiclesFindAllByUser({ query: { enabled } });
}

/** True for a car of the signed-in person: they cannot rent it (Shallmar, 5/12). */
export function useIsMyVehicle(vehicleId: string, signedIn: boolean): boolean {
  const mine = useMyVehicles(signedIn);
  return signedIn && (mine.data ?? []).some((vehicle) => vehicle.id === vehicleId);
}
