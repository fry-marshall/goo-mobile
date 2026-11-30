import { create } from 'zustand';

import type {
  VehiclesFindAvailableSeats,
  VehiclesFindAvailableSort,
  VehiclesFindAvailableTransmission,
  VehiclesFindAvailableTypesItem,
} from '@/api/generated/model';

export type SearchPlace = {
  label: string;
  area: string | null;
  latitude: number;
  longitude: number;
};

export type PriceRange = 'small' | 'medium' | 'comfort';

export type SearchFilters = {
  types: readonly VehiclesFindAvailableTypesItem[];
  brands: readonly string[];
  transmission: VehiclesFindAvailableTransmission | null;
  seats: VehiclesFindAvailableSeats | null;
  priceRange: PriceRange | null;
};

export type SearchCriteria = {
  startDate: string | null;
  days: number;
  place: SearchPlace | null;
  filters: SearchFilters;
  sort: VehiclesFindAvailableSort | null;
};

export const EMPTY_FILTERS: SearchFilters = {
  types: [],
  brands: [],
  transmission: null,
  seats: null,
  priceRange: null,
};

// The applied criteria of the list. Sheets keep their own draft and call apply on validation.
type SearchState = SearchCriteria & {
  apply: (criteria: Partial<SearchCriteria>) => void;
  clearFilters: () => void;
};

export const useSearchStore = create<SearchState>((set) => ({
  startDate: null,
  days: 1,
  place: null,
  filters: EMPTY_FILTERS,
  sort: null,
  apply: (criteria) => set(criteria),
  clearFilters: () => set({ filters: EMPTY_FILTERS }),
}));
