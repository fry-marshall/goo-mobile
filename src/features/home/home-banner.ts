import type {
  RentalAsOwnerItemDto,
  RentalAsRenterItemDto,
  RentalKeysTodayDto,
  UserRentalsResponseDto,
} from '@/api/generated/model';
import { notImplemented } from '@/lib/not-implemented';

// Order of the spec: keys today > requests to answer > to pay > paid > in progress >
// request sent > free cars. Amounts and counts come from the API summary.
export type HomeBannerContent =
  | { kind: 'keysToday'; rental: RentalKeysTodayDto }
  | { kind: 'toAnswer'; count: number; ownerAmountTotal: number }
  | { kind: 'toPay'; rental: RentalAsRenterItemDto }
  | { kind: 'paid'; rental: RentalAsRenterItemDto }
  | { kind: 'inProgress'; rental: RentalAsRenterItemDto | RentalAsOwnerItemDto }
  | { kind: 'requestSent'; rental: RentalAsRenterItemDto }
  | { kind: 'freeCars'; count: number | undefined; area: string | null };

export type HomeBannerPick = { banner: HomeBannerContent; otherRentalsCount: number };

export function pickHomeBanner(
  _rentals: UserRentalsResponseDto | undefined,
  _freeCars: { count: number | undefined; area: string | null },
): HomeBannerPick {
  return notImplemented('pickHomeBanner');
}
