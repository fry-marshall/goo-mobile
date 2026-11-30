import { useRentalsFindUserRentals } from '@/api/generated/rentals/rentals';

export function useMyRentals() {
  return useRentalsFindUserRentals();
}
