import type { VehiclesFindAvailableParams } from '@/api/generated/model';
import type { PriceRange, SearchCriteria, SearchFilters } from '@/features/search/search-store';

// The price per day ranges of the filters (spec section 2), in F CFA.
export const PRICE_RANGES: Record<PriceRange, { min?: number; max?: number }> = {
  small: { max: 20000 },
  medium: { min: 20000, max: 40000 },
  comfort: { min: 40000 },
};

export function activeFiltersCount(filters: SearchFilters): number {
  return (
    filters.types.length +
    filters.brands.length +
    (filters.transmission ? 1 : 0) +
    (filters.seats ? 1 : 0) +
    (filters.priceRange ? 1 : 0)
  );
}

export function toSearchParams(criteria: SearchCriteria): VehiclesFindAvailableParams {
  const { place, filters, startDate } = criteria;
  const range = filters.priceRange ? PRICE_RANGES[filters.priceRange] : null;
  // Without a place the API sorts by price: asking for distance would mean nothing.
  const sort = criteria.sort === 'distance' && !place ? undefined : (criteria.sort ?? undefined);
  const params: VehiclesFindAvailableParams = {
    lat: place?.latitude,
    lng: place?.longitude,
    start_date: startDate ?? undefined,
    days: startDate ? criteria.days : undefined,
    'types[]': filters.types.length > 0 ? [...filters.types] : undefined,
    'brands[]': filters.brands.length > 0 ? [...filters.brands] : undefined,
    transmission: filters.transmission ?? undefined,
    seats: filters.seats ?? undefined,
    price_min: range?.min,
    price_max: range?.max,
    sort,
  };
  return Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined),
  ) as VehiclesFindAvailableParams;
}
