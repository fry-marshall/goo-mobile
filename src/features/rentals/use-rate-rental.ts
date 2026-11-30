import { useQueryClient } from '@tanstack/react-query';

import {
  getRentalsFindUserRentalsQueryKey,
  useRentalsAddRentalNote,
} from '@/api/generated/rentals/rentals';

export function useRateRental() {
  const queryClient = useQueryClient();
  return useRentalsAddRentalNote({
    mutation: {
      onSettled: () =>
        queryClient.invalidateQueries({ queryKey: getRentalsFindUserRentalsQueryKey() }),
    },
  });
}
