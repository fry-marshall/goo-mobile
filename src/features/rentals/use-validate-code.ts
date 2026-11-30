import { useRentalsValidateCode } from '@/api/generated/rentals/rentals';

/** The API checks the code and sends owner_amount once, even if the code is sent twice. */
export function useValidateCode() {
  return useRentalsValidateCode();
}
