import { useQueryClient } from '@tanstack/react-query';

import {
  getRentalsFindUserRentalsQueryKey,
  useRentalsCreate,
} from '@/api/generated/rentals/rentals';
import { offerNotifications } from '@/features/notifications/use-push-token';

/** POST /rentals: a request, never a payment (D-007). */
export function useRequestRental() {
  const queryClient = useQueryClient();
  return useRentalsCreate({
    mutation: {
      onSuccess: () => {
        void offerNotifications('rental');
        return queryClient.invalidateQueries({ queryKey: getRentalsFindUserRentalsQueryKey() });
      },
    },
  });
}
