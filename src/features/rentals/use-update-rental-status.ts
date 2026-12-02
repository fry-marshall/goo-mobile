import { useQueryClient } from '@tanstack/react-query';
import { router, type Href } from 'expo-router';
import { useRef } from 'react';

import {
  getRentalsFindUserRentalsQueryKey,
  useRentalsUpdateStatus,
} from '@/api/generated/rentals/rentals';
import type { UserRentalsResponseDto } from '@/api/generated/model';
import { showToast } from '@/components/toast';
import { getErrorMessage } from '@/features/errors/messages';
import { RENTAL_ERROR_MESSAGES } from '@/features/rentals/messages';

/** cancel (renter), approve / reject (owner), complete (both, once in progress, Q9). */
export function useUpdateRentalStatus() {
  return useRentalsUpdateStatus();
}

export type ReturnCar = { returnCar: (onDone?: () => void) => void; isPending: boolean };

/** "J'ai rendu la voiture": completes the rental (Q9), then opens the rating sheet. */
export function useReturnCar(rentalId: string): ReturnCar {
  const queryClient = useQueryClient();
  const mutation = useRentalsUpdateStatus({
    mutation: {
      onSuccess: async () => {
        showToast('Location terminée');
        await queryClient.invalidateQueries({ queryKey: getRentalsFindUserRentalsQueryKey() });
        router.push(`/rentals/${rentalId}/rate` as Href);
      },
      onError: (error) => showToast(getErrorMessage(error, RENTAL_ERROR_MESSAGES)),
    },
  });

  return {
    returnCar: (onDone) => {
      if (mutation.isPending) return;
      mutation.mutate({ id: rentalId, data: { status: 'completed' } }, { onSuccess: onDone });
    },
    isPending: mutation.isPending,
  };
}

export type ConfirmReturn = { confirmReturn: (onDone?: () => void) => void; isPending: boolean };

/** "La voiture est rendue" (owner): completes the rental (Q9), without asking about the car. */
export function useConfirmReturn(rentalId: string): ConfirmReturn {
  const queryClient = useQueryClient();
  const sending = useRef(false);
  const mutation = useRentalsUpdateStatus({
    mutation: {
      // Confirmed by the API: the rental shows completed before the refetch answers.
      // The screen itself then says "Location terminée": no toast on top.
      onSuccess: ({ status }) => {
        queryClient.setQueryData<UserRentalsResponseDto>(
          getRentalsFindUserRentalsQueryKey(),
          (rentals) =>
            rentals && {
              ...rentals,
              as_owner: rentals.as_owner.map((rental) =>
                rental.id === rentalId ? { ...rental, status } : rental,
              ),
            },
        );
      },
      onError: (error) => showToast(getErrorMessage(error, RENTAL_ERROR_MESSAGES)),
      onSettled: () => {
        sending.current = false;
        return queryClient.invalidateQueries({ queryKey: getRentalsFindUserRentalsQueryKey() });
      },
    },
  });

  return {
    confirmReturn: (onDone) => {
      if (sending.current) return;
      sending.current = true;
      mutation.mutate({ id: rentalId, data: { status: 'completed' } }, { onSuccess: onDone });
    },
    isPending: mutation.isPending,
  };
}
