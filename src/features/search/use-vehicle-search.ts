import { useVehiclesFindAvailable } from '@/api/generated/vehicles/vehicles';
import { toSearchParams } from '@/features/search/search-params';
import type { SearchCriteria } from '@/features/search/search-store';

export function useVehicleSearch(criteria: SearchCriteria) {
  return useVehiclesFindAvailable(toSearchParams(criteria));
}

/** The "Voir N voitures" count of the filters sheet, for its draft criteria. */
export function useVehicleSearchCount(criteria: SearchCriteria) {
  return useVehiclesFindAvailable({ ...toSearchParams(criteria), limit: 0 });
}
