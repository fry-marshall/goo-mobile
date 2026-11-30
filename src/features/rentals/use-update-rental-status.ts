import { useQueryClient } from '@tanstack/react-query';
import { router, type Href } from 'expo-router';

import {
  getRentalsFindUserRentalsQueryKey,
  useRentalsUpdateStatus,
} from '@/api/generated/rentals/rentals';
import { showToast } from '@/components/toast';
import { getErrorMessage } from '@/features/errors/messages';
import { RENTAL_ERROR_MESSAGES } from '@/features/rentals/messages';

/** cancel (renter), approve / reject (owner), complete (both, once in progress, Q9). */
export function useUpdateRentalStatus() {
  return useRentalsUpdateStatus();
}

export type ReturnCar = { returnCar: () => void; isPending: boolean };

/** "J'ai rendu la voiture": completes the rental (Q9), then opens the rating sheet. */
export function useReturnCar(rentalId: string): ReturnCar {
  const queryClient = useQueryClient();
  const mutation = useRentalsUpdateStatus({
    mutation: {
      onSuccess: async () => {
        await queryClient.invalidateQueries({ queryKey: getRentalsFindUserRentalsQueryKey() });
        router.push(`/rentals/${rentalId}/rate` as Href);
      },
      onError: (error) => showToast(getErrorMessage(error, RENTAL_ERROR_MESSAGES)),
    },
  });

  return {
    returnCar: () => {
      if (mutation.isPending) return;
      mutation.mutate({ id: rentalId, data: { status: 'completed' } });
    },
    isPending: mutation.isPending,
  };
}
