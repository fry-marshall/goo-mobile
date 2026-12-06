import {
  getVehiclesFindLatestQueryKey,
  useVehiclesFindLatest,
} from '@/api/generated/vehicles/vehicles';
import type { VehicleListItemResponseDto } from '@/api/generated/model';

/** How many new cars the home screen shows (Shallmar, 6/12). */
export const LATEST_CARS = 5;

/**
 * The cars last put on GoO, newest first (GET /vehicles/latest), for « Nouvelles voitures ».
 * Signed in, the API leaves out the user's own cars (Shallmar, 6/12): the cache is kept per
 * account, so signing in, out or as someone else asks again instead of showing another list.
 */
export function useLatestVehicles(account: string | null) {
  return useVehiclesFindLatest({
    query: {
      queryKey: [...getVehiclesFindLatestQueryKey(), account ?? 'visitor'],
      select: (cars) => cars.slice(0, LATEST_CARS),
    },
  });
}

/** The price per day shown on the card: without driver, or with driver when that is all there is. */
export function latestDailyPrice(car: VehicleListItemResponseDto): number | null {
  return car.daily_price ?? car.daily_price_driver ?? null;
}
