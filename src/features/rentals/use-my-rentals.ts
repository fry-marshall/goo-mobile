import { useRentalsFindUserRentals } from '@/api/generated/rentals/rentals';
import type { RentalAsRenterItemDto } from '@/api/generated/model';

export function useMyRentals() {
  return useRentalsFindUserRentals();
}

/** One rental where the signed-in user is the renter; null when they are not its renter. */
export function useRenterRental(id: string) {
  return useRentalsFindUserRentals<RentalAsRenterItemDto | null>({
    query: { select: (rentals) => rentals.as_renter.find((rental) => rental.id === id) ?? null },
  });
}
