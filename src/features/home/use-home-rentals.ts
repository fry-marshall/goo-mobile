import type { QueryClient } from '@tanstack/react-query';

import {
  getRentalsFindUserRentalsQueryKey,
  useRentalsFindUserRentals,
} from '@/api/generated/rentals/rentals';
import type { UserRentalsResponseDto } from '@/api/generated/model';

/** The rentals of the signed-in user for the home screen; never asked for a visitor. */
export function useHomeRentals(isSignedIn: boolean) {
  return useRentalsFindUserRentals({ query: { enabled: isSignedIn } });
}

const NO_RENTALS: UserRentalsResponseDto = {
  as_renter: [],
  as_owner: [],
  summary: {
    to_pay: { count: 0, total: 0 },
    to_answer: { count: 0, owner_amount_total: 0 },
    keys_today: [],
  },
};

/**
 * A new account has no rental yet: the home screen shows « Trouver une voiture » at once
 * instead of a skeleton while the API is asked (Shallmar, 13/12).
 */
export function seedNewAccountRentals(queryClient: QueryClient): void {
  queryClient.setQueryData(getRentalsFindUserRentalsQueryKey(), NO_RENTALS);
}
