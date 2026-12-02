import type {
  RentalAsOwnerItemDto,
  RentalAsRenterItemDto,
  UserRentalsResponseDto,
} from '@/api/generated/model';

export type HomeRental =
  | { side: 'renter'; rental: RentalAsRenterItemDto }
  | { side: 'owner'; rental: RentalAsOwnerItemDto };

export type RentalGroups = {
  toDo: readonly HomeRental[];
  upcoming: readonly HomeRental[];
  done: readonly HomeRental[];
};

type Group = keyof RentalGroups;

// Refused, cancelled and unpaid rentals leave the home screen.
const RENTER_GROUP: Partial<Record<RentalAsRenterItemDto['status'], Group>> = {
  approved: 'toDo',
  pending: 'upcoming',
  paid: 'upcoming',
  in_progress: 'upcoming',
  completed: 'done',
};

const OWNER_GROUP: Partial<Record<RentalAsOwnerItemDto['status'], Group>> = {
  pending: 'toDo',
  approved: 'upcoming',
  paid: 'upcoming',
  in_progress: 'upcoming',
  completed: 'done',
};

/** "À faire", "À venir", "Terminées", from the statuses of the API. */
export function groupRentals(rentals: UserRentalsResponseDto): RentalGroups {
  const groups: Record<Group, HomeRental[]> = { toDo: [], upcoming: [], done: [] };
  const keysToday = new Set(rentals.summary.keys_today.map((rental) => rental.id));
  for (const rental of rentals.as_renter) {
    const group = RENTER_GROUP[rental.status];
    if (group) groups[group].push({ side: 'renter', rental });
  }
  for (const rental of rentals.as_owner) {
    const group = keysToday.has(rental.id) ? 'toDo' : OWNER_GROUP[rental.status];
    if (group) groups[group].push({ side: 'owner', rental });
  }
  // The nearest first; the finished ones, the latest first.
  const start = (item: HomeRental) => item.rental.start_date;
  groups.toDo.sort((a, b) => start(a).localeCompare(start(b)));
  groups.upcoming.sort((a, b) => start(a).localeCompare(start(b)));
  groups.done.sort((a, b) => start(b).localeCompare(start(a)));
  return groups;
}
