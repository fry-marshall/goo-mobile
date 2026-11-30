import { useRentalsFindUserRentals } from '@/api/generated/rentals/rentals';

/** The rentals of the signed-in user for the home screen; never asked for a visitor. */
export function useHomeRentals(isSignedIn: boolean) {
  return useRentalsFindUserRentals({ query: { enabled: isSignedIn } });
}
