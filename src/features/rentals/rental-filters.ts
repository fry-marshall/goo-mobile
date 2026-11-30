import type { RentalAsOwnerItemDto, RentalAsRenterItemDto } from '@/api/generated/model';
import { notImplemented } from '@/lib/not-implemented';

export type RentalPill =
  'all' | 'toPay' | 'toAnswer' | 'keysToHand' | 'pending' | 'inProgress' | 'upcoming' | 'past';

export type RentalSide = 'renter' | 'owner';

export function rentalPill(
  _rental: RentalAsRenterItemDto | RentalAsOwnerItemDto,
  _side: RentalSide,
  _now: Date,
): Exclude<RentalPill, 'all'> {
  return notImplemented('rentalPill');
}

export function countByPill(
  _rentals: readonly (RentalAsRenterItemDto | RentalAsOwnerItemDto)[],
  _side: RentalSide,
  _now: Date,
): Record<RentalPill, number> {
  return notImplemented('countByPill');
}
