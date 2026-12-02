import type { UserRentalsResponseDto } from '@/api/generated/model';
import { pickHomeBanner } from '@/features/home/home-banner';
import { groupRentals } from '@/features/home/rental-groups';
import { rentalsRoundCount } from '@/features/home/rentals-round-count';
import {
  makeOwnerRental,
  makePaidRenterRental,
  makeRenterRental,
  makeRentals,
} from '@/test/factories/rental';

const FREE_CARS = { count: 124, area: 'Cocody' };

const SWIFT = {
  id: 'vehicle-swift',
  brand: 'Suzuki',
  model: 'Swift',
  year: 2020,
  main_photo: 'https://cdn.goo.test/swift-front.jpg',
  area: 'Marcory',
};

const keysToday = makeOwnerRental({ id: 'owner-keys', status: 'paid' });
const toAnswer = makeOwnerRental({ id: 'owner-request', status: 'pending' });
const toPay = makeRenterRental({ id: 'renter-to-pay', status: 'approved' });
const paid = makePaidRenterRental({ id: 'renter-paid', vehicle: SWIFT });
const inProgress = makePaidRenterRental({ id: 'renter-in-progress', status: 'in_progress' });
const requestSent = makeRenterRental({ id: 'renter-request', status: 'pending', vehicle: SWIFT });

type Kind = 'keysToday' | 'toAnswer' | 'toPay' | 'paid' | 'inProgress' | 'requestSent';

const ORDER: readonly Kind[] = [
  'keysToday',
  'toAnswer',
  'toPay',
  'paid',
  'inProgress',
  'requestSent',
];

/** The rentals of the API holding every kind of the list, from the given one down. */
function rentalsFrom(kinds: readonly Kind[]): UserRentalsResponseDto {
  const has = (kind: Kind) => kinds.includes(kind);
  return makeRentals({
    as_renter: [
      ...(has('toPay') ? [toPay] : []),
      ...(has('paid') ? [paid] : []),
      ...(has('inProgress') ? [inProgress] : []),
      ...(has('requestSent') ? [requestSent] : []),
    ],
    as_owner: [...(has('keysToday') ? [keysToday] : []), ...(has('toAnswer') ? [toAnswer] : [])],
    summary: {
      to_pay: has('toPay') ? { count: 1, total: 25000 } : { count: 0, total: 0 },
      to_answer: has('toAnswer')
        ? { count: 1, owner_amount_total: 63750 }
        : { count: 0, owner_amount_total: 0 },
      keys_today: has('keysToday')
        ? [{ id: keysToday.id, start_date: keysToday.start_date, vehicle: keysToday.vehicle }]
        : [],
    },
  });
}

describe('1. Opening and visitor home — home banner', () => {
  describe('picks keys today > requests to answer > to pay > paid > in progress > request sent > free cars', () => {
    it.each(ORDER.map((kind, index) => [kind, ORDER.slice(index)] as const))(
      'shows "%s" before every less urgent thing',
      (kind, kinds) => {
        const { banner } = pickHomeBanner(rentalsFrom(kinds), FREE_CARS);

        expect(banner.kind).toBe(kind);
      },
    );

    it('shows the free cars when there is nothing to do', () => {
      const { banner } = pickHomeBanner(rentalsFrom([]), FREE_CARS);

      expect(banner).toEqual({ kind: 'freeCars', count: 124, area: 'Cocody' });
    });

    it('shows the free cars for a visitor, who has no rentals', () => {
      const { banner, otherRentalsCount } = pickHomeBanner(undefined, FREE_CARS);

      expect(banner).toEqual({ kind: 'freeCars', count: 124, area: 'Cocody' });
      expect(otherRentalsCount).toBe(0);
    });

    it('takes the requests count and the amount for the owner from the API summary', () => {
      const rentals = rentalsFrom(['toAnswer']);
      rentals.summary.to_answer = { count: 2, owner_amount_total: 127500 };

      const { banner } = pickHomeBanner(rentals, FREE_CARS);

      expect(banner).toEqual({ kind: 'toAnswer', count: 2, ownerAmountTotal: 127500 });
    });

    it('shows the rental to pay, the paid one, the one in progress and the request sent as they are', () => {
      expect(pickHomeBanner(rentalsFrom(['toPay']), FREE_CARS).banner).toEqual({
        kind: 'toPay',
        rental: toPay,
      });
      expect(pickHomeBanner(rentalsFrom(['paid']), FREE_CARS).banner).toEqual({
        kind: 'paid',
        rental: paid,
      });
      expect(pickHomeBanner(rentalsFrom(['inProgress']), FREE_CARS).banner).toEqual({
        kind: 'inProgress',
        rental: inProgress,
      });
      expect(pickHomeBanner(rentalsFrom(['requestSent']), FREE_CARS).banner).toEqual({
        kind: 'requestSent',
        rental: requestSent,
      });
    });

    it('never puts a finished, refused or cancelled rental in the banner', () => {
      const rentals = makeRentals({
        as_renter: [
          makeRenterRental({ id: 'done', status: 'completed' }),
          makeRenterRental({ id: 'refused', status: 'rejected' }),
          makeRenterRental({ id: 'cancelled', status: 'cancelled' }),
        ],
      });

      const { banner, otherRentalsCount } = pickHomeBanner(rentals, FREE_CARS);

      expect(banner.kind).toBe('freeCars');
      expect(otherRentalsCount).toBe(0);
    });
  });

  describe('counts the other rentals for "+ 2 autres locations · Voir"', () => {
    it('counts the rentals going on besides the one of the banner', () => {
      const { banner, otherRentalsCount } = pickHomeBanner(
        rentalsFrom(['toPay', 'paid', 'requestSent']),
        FREE_CARS,
      );

      expect(banner.kind).toBe('toPay');
      expect(otherRentalsCount).toBe(2);
    });

    it('does not count finished rentals', () => {
      const rentals = rentalsFrom(['paid', 'requestSent']);
      rentals.as_renter.push(makeRenterRental({ id: 'done', status: 'completed' }));

      expect(pickHomeBanner(rentals, FREE_CARS).otherRentalsCount).toBe(1);
    });

    it.each(['toAnswer', 'keysToday'] as const)(
      'shows no other rentals with the owner banner "%s", as in the prototype',
      (kind) => {
        const { banner, otherRentalsCount, others } = pickHomeBanner(
          rentalsFrom([kind, 'toPay', 'paid']),
          FREE_CARS,
        );

        expect(banner.kind).toBe(kind);
        expect(otherRentalsCount).toBe(0);
        expect(others).toEqual([]);
      },
    );

    it('counts nothing when the banner shows the only rental', () => {
      expect(pickHomeBanner(rentalsFrom(['paid']), FREE_CARS).otherRentalsCount).toBe(0);
    });
  });
});

describe('1. Opening and visitor home — Locations round', () => {
  it('shows to pay + to answer, from the API summary (F5, D-021)', () => {
    const { summary } = makeRentals({
      summary: {
        to_pay: { count: 1, total: 25000 },
        to_answer: { count: 2, owner_amount_total: 127500 },
        keys_today: [],
      },
    });

    expect(rentalsRoundCount(summary)).toBe(3);
  });

  it('shows 0 before the rentals are loaded', () => {
    expect(rentalsRoundCount(undefined)).toBe(0);
  });
});

describe('1. Opening and visitor home — rental groups', () => {
  it('puts the rental to pay and the requests to answer in "À faire"', () => {
    const groups = groupRentals(rentalsFrom(['toPay', 'toAnswer']));

    expect(groups.toDo).toEqual(
      expect.arrayContaining([
        { side: 'renter', rental: toPay },
        { side: 'owner', rental: toAnswer },
      ]),
    );
    expect(groups.upcoming).toEqual([]);
    expect(groups.done).toEqual([]);
  });

  it('puts the request sent, the paid rental and the one in progress in "À venir"', () => {
    const groups = groupRentals(rentalsFrom(['requestSent', 'paid', 'inProgress']));

    expect(groups.upcoming).toHaveLength(3);
    expect(groups.upcoming).toEqual(
      expect.arrayContaining([
        { side: 'renter', rental: requestSent },
        { side: 'renter', rental: paid },
        { side: 'renter', rental: inProgress },
      ]),
    );
    expect(groups.toDo).toEqual([]);
  });

  it('puts the finished rentals in "Terminées"', () => {
    const renterDone = makeRenterRental({ id: 'renter-done', status: 'completed' });
    const ownerDone = makeOwnerRental({ id: 'owner-done', status: 'completed' });

    const groups = groupRentals(makeRentals({ as_renter: [renterDone], as_owner: [ownerDone] }));

    expect(groups.done).toEqual(
      expect.arrayContaining([
        { side: 'renter', rental: renterDone },
        { side: 'owner', rental: ownerDone },
      ]),
    );
    expect(groups.toDo).toEqual([]);
    expect(groups.upcoming).toEqual([]);
  });
});

describe('the nearest rental first (recette 2/12)', () => {
  const later = makeRenterRental({
    id: 'rav4-8-dec',
    status: 'approved',
    start_date: '2026-12-08T09:00:00.000Z',
  });
  const sooner = makeRenterRental({
    id: 'corolla-3-dec',
    status: 'approved',
    start_date: '2026-12-03T09:00:00.000Z',
  });
  const rentals = makeRentals({ as_renter: [later, sooner] });

  it('lists « À faire » from the nearest day', () => {
    expect(groupRentals(rentals).toDo.map((item) => item.rental.id)).toEqual([
      'corolla-3-dec',
      'rav4-8-dec',
    ]);
  });

  it('shows the nearest rental to pay in the banner', () => {
    const { banner } = pickHomeBanner(rentals, FREE_CARS);
    expect(banner.kind === 'toPay' && banner.rental.id).toBe('corolla-3-dec');
  });
});
