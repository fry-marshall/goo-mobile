import { keepPreviousData, useInfiniteQuery, useQueryClient } from '@tanstack/react-query';

import type { VehicleSearchResponseDto } from '@/api/generated/model';
import { useVehiclesFindAvailable, vehiclesFindAvailable } from '@/api/generated/vehicles/vehicles';
import { toSearchParams } from '@/features/search/search-params';
import type { SearchCriteria } from '@/features/search/search-store';

/** Cars asked per page: the list loads the next ones when it nears its end. */
export const SEARCH_PAGE_SIZE = 20;

function listKey(criteria: SearchCriteria) {
  return ['vehicles-search-list', toSearchParams(criteria)] as const;
}

/**
 * The cars of the search, page by page (5 000 cars stay light: 20 at a time). The pages are
 * joined into one response, `total` being every car that matches. The list keeps its cars on
 * screen while the cars of new criteria load.
 */
export function useVehicleSearch(criteria: SearchCriteria) {
  return useInfiniteQuery({
    queryKey: listKey(criteria),
    queryFn: ({ pageParam, signal }) =>
      vehiclesFindAvailable(
        { ...toSearchParams(criteria), page: pageParam, limit: SEARCH_PAGE_SIZE },
        { signal },
      ),
    initialPageParam: 1,
    getNextPageParam: (last, pages, lastPage) =>
      pages.reduce((sum, page) => sum + page.items.length, 0) < last.total && last.items.length > 0
        ? lastPage + 1
        : undefined,
    select: (data): VehicleSearchResponseDto => ({
      // An infinite query always holds its first page.
      ...(data.pages[0] as VehicleSearchResponseDto),
      items: data.pages.flatMap((page) => page.items),
    }),
    placeholderData: keepPreviousData,
  });
}

/**
 * The "Voir N voitures" count of the filters sheet, for its draft criteria. On opening, the
 * list already on screen gives the count and the brands at once, so the sheet does not jump
 * when « Quelle marque ? » arrives (Shallmar, 5/12).
 */
export function useVehicleSearchCount(criteria: SearchCriteria) {
  const queryClient = useQueryClient();
  return useVehiclesFindAvailable(
    { ...toSearchParams(criteria), limit: 0 },
    {
      query: {
        placeholderData: (previous: VehicleSearchResponseDto | undefined) =>
          previous ??
          queryClient.getQueryData<{ pages: VehicleSearchResponseDto[] }>(listKey(criteria))
            ?.pages[0],
      },
    },
  );
}
