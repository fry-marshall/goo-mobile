import { keepPreviousData } from '@tanstack/react-query';

import { useVehiclesFindAvailable } from '@/api/generated/vehicles/vehicles';
import { toSearchParams } from '@/features/search/search-params';
import type { SearchCriteria } from '@/features/search/search-store';

/** The list keeps its cars on screen while the cars of new criteria load. */
export function useVehicleSearch(criteria: SearchCriteria) {
  return useVehiclesFindAvailable(toSearchParams(criteria), {
    query: { placeholderData: keepPreviousData },
  });
}

/** The "Voir N voitures" count of the filters sheet, for its draft criteria. */
export function useVehicleSearchCount(criteria: SearchCriteria) {
  return useVehiclesFindAvailable(
    { ...toSearchParams(criteria), limit: 0 },
    { query: { placeholderData: keepPreviousData } },
  );
}
