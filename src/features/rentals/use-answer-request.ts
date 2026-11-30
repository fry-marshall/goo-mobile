import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';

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
  answer: (rental: RentalAsOwnerItemDto, status: RequestAnswer) => void;
  /** Sent or answered: the row leaves the list; it comes back if the API refuses the answer. */
  isAnswered: (id: string) => boolean;
};

/** "Oui" sends approved, "✕" sends rejected, without a reason; one answer per request. */
export function useAnswerRequest(): AnswerRequest {
  const queryClient = useQueryClient();
  const sent = useRef(new Map<string, string>());
  const [answered, setAnswered] = useState<ReadonlySet<string>>(new Set());

  function forget(id: string) {
    sent.current.delete(id);
    setAnswered(new Set(sent.current.keys()));
  }

  const mutation = useRentalsUpdateStatus({
    mutation: {
      onSuccess: (_data, { id, data }) => {
        const name = sent.current.get(id);
        if (data.status === 'approved' && name) showToast(`${name} accepté`);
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
      onError: (error, { id }) => {
        forget(id);
        showToast(getErrorMessage(error, RENTAL_ERROR_MESSAGES));
      },
      onSettled: () =>
        queryClient.invalidateQueries({ queryKey: getRentalsFindUserRentalsQueryKey() }),
    },
  });

  return {
    answer: (rental, status) => {
      if (sent.current.has(rental.id)) return;
      sent.current.set(rental.id, rental.renter.display_name);
      setAnswered(new Set(sent.current.keys()));
      mutation.mutate({ id: rental.id, data: { status } });
    },
    isAnswered: (id) => answered.has(id),
  };
}
