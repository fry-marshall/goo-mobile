import { useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';

import {
  getRentalsFindUserRentalsQueryKey,
  useRentalsValidateCode,
} from '@/api/generated/rentals/rentals';

/** The API checks the code and sends owner_amount once, even if the code is sent twice. */
export function useValidateCode(rentalId: string) {
  const queryClient = useQueryClient();
  const sending = useRef(false);
  const mutation = useRentalsValidateCode({
    mutation: {
      onSettled: () => {
        sending.current = false;
        return queryClient.invalidateQueries({ queryKey: getRentalsFindUserRentalsQueryKey() });
      },
    },
  });

  return {
    ...mutation,
    validate: (code: string) => {
      if (sending.current) return;
      sending.current = true;
      mutation.mutate({ data: { rentalId, code } });
    },
  };
}
