import { ofName } from '@/lib/of-name';
import { useQueryClient } from '@tanstack/react-query';

import {
  getRentalsFindUserRentalsQueryKey,
  useRentalsUpdateStatus,
} from '@/api/generated/rentals/rentals';
import type { RentalAsOwnerItemDto, UserRentalsResponseDto } from '@/api/generated/model';
import { showToast } from '@/components/toast';
import { getErrorMessage } from '@/features/errors/messages';
import { RENTAL_ERROR_MESSAGES } from '@/features/rentals/messages';

export type RequestAnswer = 'approved' | 'rejected';

export type AnswerRequest = {
  /** Sends the answer once confirmed; `onDone` closes the confirmation when the API agrees. */
  answer: (rental: RentalAsOwnerItemDto, status: RequestAnswer, onDone?: () => void) => void;
  /** The answer is on its way: the confirmation button turns. */
  isPending: boolean;
};

/** Toast of the answer (Shallmar, 2/12): the owner sees that it went well. */
export function answerToast(name: string, status: RequestAnswer): string {
  return status === 'approved'
    ? `Demande ${ofName(name)} acceptée`
    : `Demande ${ofName(name)} refusée`;
}

/** "Oui" sends approved, "✕" sends rejected, without a reason, after a confirmation. */
export function useAnswerRequest(): AnswerRequest {
  const queryClient = useQueryClient();

  const mutation = useRentalsUpdateStatus({
    mutation: {
      onSuccess: (_data, { id }) => {
        // Confirmed by the API: the request leaves the cached list before the refetch answers.
        queryClient.setQueryData<UserRentalsResponseDto>(
          getRentalsFindUserRentalsQueryKey(),
          (rentals) =>
            rentals && {
              ...rentals,
              as_owner: rentals.as_owner.filter((rental) => rental.id !== id),
            },
        );
      },
      onError: (error) => showToast(getErrorMessage(error, RENTAL_ERROR_MESSAGES)),
      onSettled: () =>
        queryClient.invalidateQueries({ queryKey: getRentalsFindUserRentalsQueryKey() }),
    },
  });

  return {
    answer: (rental, status, onDone) => {
      if (mutation.isPending) return;
      mutation.mutate(
        { id: rental.id, data: { status } },
        {
          onSuccess: () => {
            showToast(answerToast(rental.renter.display_name, status));
            onDone?.();
          },
        },
      );
    },
    isPending: mutation.isPending,
  };
}
