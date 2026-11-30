import type {
  RentalAsOwnerItemDto,
  RentalAsRenterItemDto,
  UserRentalsResponseDto,
} from '@/api/generated/model';
import { notImplemented } from '@/lib/not-implemented';

export type HomeRental =
  | { side: 'renter'; rental: RentalAsRenterItemDto }
  | { side: 'owner'; rental: RentalAsOwnerItemDto };

export type RentalGroups = {
  toDo: readonly HomeRental[];
  upcoming: readonly HomeRental[];
  done: readonly HomeRental[];
};

/** "À faire", "À venir", "Terminées", from the statuses of the API. */
export function groupRentals(_rentals: UserRentalsResponseDto): RentalGroups {
  return notImplemented('groupRentals');
}
