import { keepPreviousData, useQueryClient } from '@tanstack/react-query';

import {
  getVehiclesFindAvailableQueryKey,
  useVehiclesFindAvailable,
  type vehiclesFindAvailable,
} from '@/api/generated/vehicles/vehicles';
import { toSearchParams } from '@/features/search/search-params';
import type { SearchCriteria } from '@/features/search/search-store';

type SearchResponse = Awaited<ReturnType<typeof vehiclesFindAvailable>>;

/** The list keeps its cars on screen while the cars of new criteria load. */
export function useVehicleSearch(criteria: SearchCriteria) {
  return useVehiclesFindAvailable(toSearchParams(criteria), {
    query: { placeholderData: keepPreviousData },
  });
}

/**
 * The "Voir N voitures" count of the filters sheet, for its draft criteria. On opening, the
 * list already on screen gives the count and the brands at once, so the sheet does not jump
 * when « Quelle marque ? » arrives (Shallmar, 5/12).
 */
export function useVehicleSearchCount(criteria: SearchCriteria) {
  const queryClient = useQueryClient();
  const listKey = getVehiclesFindAvailableQueryKey(toSearchParams(criteria));
  return useVehiclesFindAvailable(
    { ...toSearchParams(criteria), limit: 0 },
    {
      query: {
        placeholderData: (previous: SearchResponse | undefined) =>
          previous ?? queryClient.getQueryData<SearchResponse>(listKey),
      },
    },
  );
}
