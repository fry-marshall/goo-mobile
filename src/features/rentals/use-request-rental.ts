import { useRentalsCreate } from '@/api/generated/rentals/rentals';

export function useRequestRental() {
  return useRentalsCreate();
}
