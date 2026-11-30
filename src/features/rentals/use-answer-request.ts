import { useRentalsUpdateStatus } from '@/api/generated/rentals/rentals';

/** "Oui" sends approved, "✕" sends rejected, without a reason. */
export function useAnswerRequest() {
  return useRentalsUpdateStatus();
}
