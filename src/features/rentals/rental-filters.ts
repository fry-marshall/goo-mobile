import type { RentalAsOwnerItemDto, RentalAsRenterItemDto } from '@/api/generated/model';

export type RentalPill =
  'all' | 'toPay' | 'toAnswer' | 'keysToHand' | 'pending' | 'inProgress' | 'upcoming' | 'past';

export type RentalSide = 'renter' | 'owner';

type AnyRental = RentalAsRenterItemDto | RentalAsOwnerItemDto;

export const RENTAL_PILLS: readonly RentalPill[] = [
  'all',
  'toPay',
  'toAnswer',
  'keysToHand',
  'pending',
  'inProgress',
  'upcoming',
  'past',
];

// The API keeps an approved rental approved until its job runs: the deadline it sends
// (payment_deadline_at, D-023) is what takes the rental out of "À payer" on time.
function isPaymentOpen(rental: AnyRental, now: Date): boolean {
  if (rental.payment_deadline_at === null) return true;
  return new Date(rental.payment_deadline_at).getTime() > now.getTime();
}

export function rentalPill(
  rental: AnyRental,
  side: RentalSide,
  now: Date,
): Exclude<RentalPill, 'all'> {
  switch (rental.status) {
    case 'pending':
      return side === 'owner' ? 'toAnswer' : 'pending';
    case 'approved':
      if (!isPaymentOpen(rental, now)) return 'past';
      return side === 'renter' ? 'toPay' : 'pending';
    case 'paid':
      return side === 'owner' ? 'keysToHand' : 'upcoming';
    case 'in_progress':
      return 'inProgress';
    default:
      return 'past';
  }
}

export function countByPill(
  rentals: readonly AnyRental[],
  side: RentalSide,
  now: Date,
): Record<RentalPill, number> {
  const counts = Object.fromEntries(RENTAL_PILLS.map((pill) => [pill, 0])) as Record<
    RentalPill,
    number
  >;
  for (const rental of rentals) {
    counts.all += 1;
    counts[rentalPill(rental, side, now)] += 1;
  }
  return counts;
}
