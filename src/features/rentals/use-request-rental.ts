import { useQueryClient } from '@tanstack/react-query';

import {
  getRentalsFindUserRentalsQueryKey,
  useRentalsCreate,
} from '@/api/generated/rentals/rentals';
import { askPushPermission } from '@/features/notifications/use-push-token';

/** POST /rentals: a request, never a payment (D-007). */
export function useRequestRental() {
  const queryClient = useQueryClient();
  return useRentalsCreate({
    mutation: {
      onSuccess: () => {
        void askPushPermission();
        return queryClient.invalidateQueries({ queryKey: getRentalsFindUserRentalsQueryKey() });
      },
    },
  });
}
