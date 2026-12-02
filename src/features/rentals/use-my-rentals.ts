import { useQueryClient } from '@tanstack/react-query';

import {
  getRentalsFindUserRentalsQueryKey,
  useRentalsFindUserRentals,
  useRentalsUpdateStatus,
} from '@/api/generated/rentals/rentals';
import type {
  RentalAsOwnerItemDto,
  RentalAsRenterItemDto,
  UserRentalsResponseDto,
} from '@/api/generated/model';
import { showToast } from '@/components/toast';
import { getErrorMessage } from '@/features/errors/messages';
import { RENTAL_ERROR_MESSAGES } from '@/features/rentals/messages';

export function useMyRentals() {
  return useRentalsFindUserRentals();
}

/** One rental where the signed-in user is the renter; null when they are not its renter. */
export function useRenterRental(id: string) {
  return useRentalsFindUserRentals<RentalAsRenterItemDto | null>({
    query: { select: (rentals) => rentals.as_renter.find((rental) => rental.id === id) ?? null },
  });
}

/** One rental where the signed-in user is the owner; null when they are not its owner. */
export function useOwnerRental(id: string) {
  return useRentalsFindUserRentals<RentalAsOwnerItemDto | null>({
    query: { select: (rentals) => rentals.as_owner.find((rental) => rental.id === id) ?? null },
  });
}

export type CancelRental = { cancel: (onDone: () => void) => void; isPending: boolean };

/** "Oui, annuler": the API notifies the owner and the rental leaves the lists. */
export function useCancelRental(rentalId: string): CancelRental {
  const queryClient = useQueryClient();
  const mutation = useRentalsUpdateStatus({
    mutation: {
      // Confirmed by the API: the rental leaves the cached lists before the refetch answers.
      onSuccess: () => {
        showToast('Demande annulée');
        queryClient.setQueryData<UserRentalsResponseDto>(
          getRentalsFindUserRentalsQueryKey(),
          (rentals) =>
            rentals && {
              ...rentals,
              as_renter: rentals.as_renter.filter((rental) => rental.id !== rentalId),
            },
        );
      },
      onSettled: () =>
        queryClient.invalidateQueries({ queryKey: getRentalsFindUserRentalsQueryKey() }),
      onError: (error) => showToast(getErrorMessage(error, RENTAL_ERROR_MESSAGES)),
    },
  });

  return {
    cancel: (onDone) => {
      if (mutation.isPending) return;
      mutation.mutate({ id: rentalId, data: { status: 'cancelled' } }, { onSuccess: onDone });
    },
    isPending: mutation.isPending,
  };
}
