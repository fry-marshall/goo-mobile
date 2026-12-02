import type {
  RentalAsOwnerItemDto,
  RentalAsRenterItemDto,
  RentalKeysTodayDto,
  UserRentalsResponseDto,
} from '@/api/generated/model';

// Order of the spec: keys today > requests to answer > to pay > paid > in progress >
// request sent > free cars. Amounts and counts come from the API summary.
export type HomeBannerContent =
  | { kind: 'keysToday'; rental: RentalKeysTodayDto; renterName: string | null }
  | { kind: 'toAnswer'; count: number; ownerAmountTotal: number }
  | { kind: 'toPay'; rental: RentalAsRenterItemDto }
  | { kind: 'paid'; rental: RentalAsRenterItemDto }
  | { kind: 'inProgress'; rental: RentalAsRenterItemDto | RentalAsOwnerItemDto }
  | { kind: 'requestSent'; rental: RentalAsRenterItemDto }
  | { kind: 'freeCars'; count: number | undefined; area: string | null };

export type HomeBannerPick = {
  banner: HomeBannerContent;
  otherRentalsCount: number;
  /** The rentals going on that the banner does not show, for « + N autres locations ». */
  others: AnyRental[];
};

export type AnyRental = RentalAsRenterItemDto | RentalAsOwnerItemDto;

// A finished, refused, cancelled or unpaid rental is never in the banner nor counted.
const GOING_ON = new Set<AnyRental['status']>(['pending', 'approved', 'paid', 'in_progress']);

function isGoingOn(rental: AnyRental): boolean {
  return GOING_ON.has(rental.status);
}

function pickBanner(
  rentals: UserRentalsResponseDto,
): { banner: HomeBannerContent; shown: (rental: AnyRental) => boolean } | null {
  const { as_owner: owner, summary } = rentals;
  // The nearest rental is the one the banner shows.
  const renter = [...rentals.as_renter].sort((a, b) => a.start_date.localeCompare(b.start_date));
  const byStatus = (status: AnyRental['status']) => renter.find((item) => item.status === status);

  const keys = summary.keys_today[0];
  if (keys) {
    const renterName = owner.find((item) => item.id === keys.id)?.renter.display_name ?? null;
    return {
      banner: { kind: 'keysToday', rental: keys, renterName },
      shown: (rental) => rental.id === keys.id,
    };
  }
  if (summary.to_answer.count > 0) {
    return {
      banner: {
        kind: 'toAnswer',
        count: summary.to_answer.count,
        ownerAmountTotal: summary.to_answer.owner_amount_total,
      },
      shown: (rental) => 'renter' in rental && rental.status === 'pending',
    };
  }
  const single = (rental: AnyRental | undefined, make: (r: AnyRental) => HomeBannerContent) =>
    rental ? { banner: make(rental), shown: (item: AnyRental) => item.id === rental.id } : null;

  const toPay = byStatus('approved');
  if (toPay) return single(toPay, () => ({ kind: 'toPay', rental: toPay }));
  const paid = byStatus('paid');
  if (paid) return single(paid, () => ({ kind: 'paid', rental: paid }));
  const inProgress = byStatus('in_progress') ?? owner.find((item) => item.status === 'in_progress');
  if (inProgress) return single(inProgress, () => ({ kind: 'inProgress', rental: inProgress }));
  const sent = byStatus('pending');
  if (sent) return single(sent, () => ({ kind: 'requestSent', rental: sent }));
  return null;
}

export function pickHomeBanner(
  rentals: UserRentalsResponseDto | undefined,
  freeCars: { count: number | undefined; area: string | null },
): HomeBannerPick {
  const picked = rentals ? pickBanner(rentals) : null;
  if (!rentals || !picked) {
    return { banner: { kind: 'freeCars', ...freeCars }, otherRentalsCount: 0, others: [] };
  }
  // Prototype: an owner's banner (keys to hand over, requests to answer) stands alone,
  // without « + N autres locations ».
  if (picked.banner.kind === 'keysToday' || picked.banner.kind === 'toAnswer') {
    return { banner: picked.banner, otherRentalsCount: 0, others: [] };
  }
  const goingOn: AnyRental[] = [...rentals.as_renter, ...rentals.as_owner].filter(isGoingOn);
  const others = goingOn.filter((rental) => !picked.shown(rental));
  return { banner: picked.banner, otherRentalsCount: others.length, others };
}
