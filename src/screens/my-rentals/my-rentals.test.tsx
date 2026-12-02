import { focusManager } from '@tanstack/react-query';
import { act, screen, userEvent } from '@testing-library/react-native';
import { http } from 'msw';

import RentalsRoute from '@/app/(private)/rentals/index';
import { getRentalsFindUserRentalsQueryKey } from '@/api/generated/rentals/rentals';
import type { UserRentalsResponseDto } from '@/api/generated/model';
import { api, fail, ok } from '@/test/envelope';
import {
  makeApprovedRenterRental,
  makeOwnerRental,
  makePaidRenterRental,
  makeRenterRental,
  makeRentals,
} from '@/test/factories/rental';
import { renderRoutes, setSignedIn } from '@/test/routes';
import { server } from '@/test/server';
import { Text } from '@/components/text';

// Before payment_deadline_at of the approved rental (2026-11-26T13:00Z): it is still to pay.
const NOW = new Date('2026-11-26T10:00:00.000Z');

// Only the date is fake: the network and the screen keep their real timers.
const REAL_TIMERS = [
  'hrtime',
  'nextTick',
  'performance',
  'queueMicrotask',
  'requestAnimationFrame',
  'cancelAnimationFrame',
  'requestIdleCallback',
  'cancelIdleCallback',
  'setImmediate',
  'clearImmediate',
  'setInterval',
  'clearInterval',
  'setTimeout',
  'clearTimeout',
] as const;

const ROUTES = {
  'rentals/index': RentalsRoute,
  'rentals/[id]/index': () => <Text>Ma location</Text>,
  'rentals/[id]/pay': () => <Text>Payer avec</Text>,
  'owner-rentals/[id]/index': () => <Text>Location de ma voiture</Text>,
};

const SWIFT = {
  id: 'vehicle-swift',
  brand: 'Suzuki',
  model: 'Swift',
  year: 2020,
  main_photo: 'https://cdn.goo.test/swift-front.jpg',
  area: 'Marcory',
};

const PILL_LABELS = [
  'Tout',
  'À payer',
  'À répondre',
  'Clés à remettre',
  'En attente',
  'En cours',
  'À venir',
  'Passées',
] as const;

function rentalsOfApi(rentals: Partial<UserRentalsResponseDto>) {
  server.use(http.get(api('/rentals/me'), () => ok(makeRentals(rentals))));
}

/** A pill is a button named "<label> · <count>" (Chip). */
function queryPill(label: string) {
  return screen.queryByRole('button', { name: new RegExp(`^${label} · \\d+$`) });
}

async function openRentals() {
  const user = userEvent.setup();
  const app = await renderRoutes(ROUTES, { initialUrl: '/rentals' });
  return { user, app };
}

beforeEach(() => {
  jest.useFakeTimers({ now: NOW, doNotFake: [...REAL_TIMERS] });
  setSignedIn();
});

afterEach(async () => {
  jest.useRealTimers();
  await act(async () => focusManager.setFocused(undefined));
});

describe('5. My rentals and my payments — MyRentalsScreen', () => {
  describe('shows only the pills that have rentals, with their count, and an "À payer" row has its "Payer" button', () => {
    it('shows only the pills that have rentals, with their count', async () => {
      rentalsOfApi({
        as_renter: [
          makeApprovedRenterRental({ id: 'rental-1' }),
          makeRenterRental({ id: 'rental-3', vehicle: SWIFT }),
        ],
      });
      await openRentals();

      expect(await screen.findByRole('button', { name: 'Tout · 2' })).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'À payer · 1' })).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'En attente · 1' })).toBeOnTheScreen();
      for (const label of PILL_LABELS.filter(
        (pill) => !['Tout', 'À payer', 'En attente'].includes(pill),
      )) {
        expect(queryPill(label)).not.toBeOnTheScreen();
      }
    });

    it('counts a paid rental in "À venir" and hides "À payer" when nothing is to pay', async () => {
      rentalsOfApi({ as_renter: [makePaidRenterRental()] });
      await openRentals();

      expect(await screen.findByRole('button', { name: 'À venir · 1' })).toBeOnTheScreen();
      expect(queryPill('À payer')).not.toBeOnTheScreen();
    });

    it('shows only the rentals of the touched pill', async () => {
      rentalsOfApi({
        as_renter: [
          makeApprovedRenterRental({ id: 'rental-1' }),
          makeRenterRental({ id: 'rental-3', vehicle: SWIFT }),
        ],
      });
      const { user } = await openRentals();

      await user.press(await screen.findByRole('button', { name: 'À payer · 1' }));

      expect(await screen.findByText(/Toyota Corolla/)).toBeOnTheScreen();
      expect(screen.queryByText(/Suzuki Swift/)).not.toBeOnTheScreen();
    });

    it('gives an "À payer" row its "Payer" button, and only that row', async () => {
      rentalsOfApi({
        as_renter: [
          makeApprovedRenterRental({ id: 'rental-1' }),
          makeRenterRental({ id: 'rental-3', vehicle: SWIFT }),
        ],
      });
      await openRentals();

      await screen.findByText(/Suzuki Swift/);
      expect(screen.getAllByRole('button', { name: 'Payer' })).toHaveLength(1);
    });

    it('"Payer" opens the payment of this rental', async () => {
      rentalsOfApi({ as_renter: [makeApprovedRenterRental({ id: 'rental-1' })] });
      const { user, app } = await openRentals();

      await user.press(await screen.findByRole('button', { name: 'Payer' }));

      expect(await screen.findByText('Payer avec')).toBeOnTheScreen();
      expect(app).toHavePathname('/rentals/rental-1/pay');
    });

    it('a touched row opens "Ma location"', async () => {
      rentalsOfApi({ as_renter: [makeRenterRental({ id: 'rental-3', vehicle: SWIFT })] });
      const { user, app } = await openRentals();

      await user.press(await screen.findByText(/Suzuki Swift/));

      expect(await screen.findByText('Ma location')).toBeOnTheScreen();
      expect(app).toHavePathname('/rentals/rental-3');
    });
  });

  describe('groups the rentals as the prototype: a title per state, then its rows (Shallmar, 2/12)', () => {
    it('puts each rental under "À payer" or "En attente"', async () => {
      rentalsOfApi({
        as_renter: [
          makeApprovedRenterRental({ id: 'rental-1' }),
          makeRenterRental({ id: 'rental-3', vehicle: SWIFT }),
        ],
      });
      await openRentals();

      expect(await screen.findByRole('header', { name: 'À payer' })).toBeOnTheScreen();
      expect(screen.getByRole('header', { name: 'En attente' })).toBeOnTheScreen();
    });

    it('says "Koffi va payer" on the owner side of an accepted request', async () => {
      rentalsOfApi({
        as_owner: [makeOwnerRental({ status: 'approved', renter: { display_name: 'Koffi' } })],
      });
      await openRentals();

      expect(await screen.findByText('Koffi va payer')).toBeOnTheScreen();
    });
  });

  describe('shows the tabs "Je loue / On loue ma voiture" only when there are both kinds of rentals', () => {
    it('shows both tabs to someone who rents and lets a car', async () => {
      rentalsOfApi({ as_renter: [makeRenterRental()], as_owner: [makeOwnerRental()] });
      await openRentals();

      expect(await screen.findByText('Je loue')).toBeOnTheScreen();
      expect(screen.getByText('On loue ma voiture')).toBeOnTheScreen();
    });

    it('"On loue ma voiture" shows the rentals of my cars, with their own pills', async () => {
      rentalsOfApi({
        as_renter: [makeRenterRental({ vehicle: SWIFT })],
        as_owner: [makeOwnerRental({ renter: { display_name: 'Koffi' } })],
      });
      const { user } = await openRentals();

      await user.press(await screen.findByText('On loue ma voiture'));

      expect(await screen.findByRole('button', { name: 'À répondre · 1' })).toBeOnTheScreen();
      expect(screen.queryByText(/Suzuki Swift/)).not.toBeOnTheScreen();
    });

    it('shows no tab to someone who only rents', async () => {
      rentalsOfApi({ as_renter: [makeRenterRental()] });
      await openRentals();

      await screen.findByRole('button', { name: 'Tout · 1' });
      expect(screen.queryByText('Je loue')).not.toBeOnTheScreen();
      expect(screen.queryByText('On loue ma voiture')).not.toBeOnTheScreen();
    });

    it('shows no tab to someone who only lets a car', async () => {
      rentalsOfApi({ as_owner: [makeOwnerRental()] });
      await openRentals();

      expect(await screen.findByRole('button', { name: 'À répondre · 1' })).toBeOnTheScreen();
      expect(screen.queryByText('Je loue')).not.toBeOnTheScreen();
      expect(screen.queryByText('On loue ma voiture')).not.toBeOnTheScreen();
    });
  });

  describe("updates a rental changed on the other person's phone without relaunching the app", () => {
    function paidElsewhere() {
      rentalsOfApi({ as_renter: [makePaidRenterRental({ id: 'rental-1' })] });
    }

    it('shows the new state when the app comes back to the foreground', async () => {
      rentalsOfApi({ as_renter: [makeApprovedRenterRental({ id: 'rental-1' })] });
      await openRentals();
      await screen.findByRole('button', { name: 'À payer · 1' });

      await act(async () => focusManager.setFocused(false));
      paidElsewhere();
      await act(async () => focusManager.setFocused(true));

      expect(await screen.findByRole('button', { name: 'À venir · 1' })).toBeOnTheScreen();
      expect(queryPill('À payer')).not.toBeOnTheScreen();
    });

    it('shows the new state as soon as the rentals are invalidated (realtime event)', async () => {
      rentalsOfApi({ as_renter: [makeApprovedRenterRental({ id: 'rental-1' })] });
      const { app } = await openRentals();
      await screen.findByRole('button', { name: 'À payer · 1' });

      paidElsewhere();
      await act(async () =>
        app.queryClient.invalidateQueries({ queryKey: getRentalsFindUserRentalsQueryKey() }),
      );

      expect(await screen.findByRole('button', { name: 'À venir · 1' })).toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: 'Payer' })).not.toBeOnTheScreen();
    });
  });

  describe('handles the states of the data', () => {
    it('shows a message and "Réessayer" when the rentals cannot load', async () => {
      server.use(http.get(api('/rentals/me'), () => fail(500, 'Internal server error')));
      await openRentals();

      expect(await screen.findByRole('alert')).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Réessayer' })).toBeOnTheScreen();
    });
  });
});
