import { useRentalsUpdateStatus } from '@/api/generated/rentals/rentals';

/** cancel (renter), approve / reject (owner), complete (both, once in progress, Q9). */
export function useUpdateRentalStatus() {
  return useRentalsUpdateStatus();
}
