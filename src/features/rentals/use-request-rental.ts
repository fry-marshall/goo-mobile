import { useQueryClient } from '@tanstack/react-query';

import {
  getRentalsFindUserRentalsQueryKey,
  useRentalsCreate,
} from '@/api/generated/rentals/rentals';

/** POST /rentals: a request, never a payment (D-007). */
export function useRequestRental() {
  const queryClient = useQueryClient();
  return useRentalsCreate({
    mutation: {
      onSuccess: () =>
        queryClient.invalidateQueries({ queryKey: getRentalsFindUserRentalsQueryKey() }),
    },
  });
}
