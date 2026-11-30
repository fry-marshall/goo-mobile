import { useRentalsUpdateStatus } from '@/api/generated/rentals/rentals';
import { notImplemented } from '@/lib/not-implemented';

/** cancel (renter), approve / reject (owner), complete (both, once in progress, Q9). */
export function useUpdateRentalStatus() {
  return useRentalsUpdateStatus();
}

export type ReturnCar = { returnCar: () => void; isPending: boolean };

/** "J'ai rendu la voiture": completes the rental (Q9), then opens the rating sheet. */
export function useReturnCar(_rentalId: string): ReturnCar {
  return notImplemented('useReturnCar');
}
