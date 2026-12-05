import { useToastStore } from '@/components/toast';
import { act, screen, userEvent, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { http } from 'msw';

import RentalsRoute from '@/app/(private)/rentals/index';
import RentalRoute from '@/app/(private)/rentals/[id]/index';
import type { RentalAsRenterItemDto } from '@/api/generated/model';
import { formatAmount, formatDateTime } from '@/lib/format';
import { formatPhone } from '@/lib/phone';
import { api, ok } from '@/test/envelope';
import {
  makeApprovedRenterRental,
  makePaidRenterRental,
  makeRenterRental,
  makeRentals,
} from '@/test/factories/rental';
import { requestsTo, renderRoutes, setSignedIn, trackRequests } from '@/test/routes';
import { server } from '@/test/server';
import { Text } from '@/components/text';

const requests = trackRequests();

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
  'rentals/[id]/index': RentalRoute,
  'rentals/[id]/pay': () => <Text>Payer avec</Text>,
  'payments/[id]': () => <Text>Détail du paiement</Text>,
};

const OWNER_PHONE = '+2250101020304';
const ADDRESS = 'Rue des Jardins, Cocody, Abidjan';

const SWIFT = {
  id: 'vehicle-swift',
  brand: 'Suzuki',
  model: 'Swift',
  year: 2020,
  main_photo: 'https://cdn.goo.test/swift-front.jpg',
  area: 'Marcory',
};

function literal(text: string): RegExp {
  // RNTL turns the no-break spaces of the formatters into plain spaces.
  return new RegExp(text.replace(/\s/g, ' ').replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
}

/** The rentals of the API; a cancelled rental leaves the lists (PUT bodies are kept). */
function rentalsOfApi(renterRentals: RentalAsRenterItemDto[]) {
  let current = renterRentals;
  const statusBodies: { id: string; body: unknown }[] = [];
  server.use(
    http.get(api('/rentals/me'), () => ok(makeRentals({ as_renter: current }))),
    http.put(api('/rentals/:id/status'), async ({ params, request }) => {
      const body = (await request.json()) as { status: string };
      statusBodies.push({ id: String(params.id), body });
      if (body.status === 'cancelled') {
        current = current.filter((rental) => rental.id !== params.id);
      }
      return ok({
        message: 'The rental status has been successfully updated.',
        id: String(params.id),
        status: body.status,
      });
    }),
  );
  return statusBodies;
}

async function openRental(id = 'rental-1') {
  const user = userEvent.setup();
  const app = await renderRoutes(ROUTES, { initialUrl: `/rentals/${id}` });
  return { user, app };
}

beforeEach(() => {
  jest.useFakeTimers({ now: NOW, doNotFake: [...REAL_TIMERS] });
  setSignedIn();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('5. My rentals and my payments — RentalDetailScreen', () => {
  describe('shows departure, return, place, formula ("Avec chauffeur · hors d\'Abidjan") and total', () => {
    const WITH_DRIVER_OUTSIDE = makePaidRenterRental({
      start_date: '2026-11-27T09:00:00.000Z',
      end_date: '2026-11-29T09:00:00.000Z',
      days: 2,
      with_driver: true,
      is_outside_city: true,
      daily_price: 30000,
      total_price: 60000,
      pickup: { address: ADDRESS, latitude: 5.3599, longitude: -3.9877 },
    });

    it('shows the departure and the return', async () => {
      rentalsOfApi([WITH_DRIVER_OUTSIDE]);
      await openRental();

      expect(
        await screen.findByText(literal(formatDateTime('2026-11-27T09:00:00.000Z'))),
      ).toBeOnTheScreen();
      expect(
        screen.getByText(literal(formatDateTime('2026-11-29T09:00:00.000Z'))),
      ).toBeOnTheScreen();
    });

    it('shows where to get the car', async () => {
      rentalsOfApi([WITH_DRIVER_OUTSIDE]);
      await openRental();

      expect(await screen.findByText(literal(ADDRESS))).toBeOnTheScreen();
    });

    it('says "Avec chauffeur · hors d\'Abidjan"', async () => {
      rentalsOfApi([WITH_DRIVER_OUTSIDE]);
      await openRental();

      expect(await screen.findByText(/Avec chauffeur · hors de la ville/)).toBeOnTheScreen();
    });

    it('says "Vous conduisez · dans la ville" without a driver in the city', async () => {
      rentalsOfApi([makeRenterRental({ with_driver: false, is_outside_city: false })]);
      await openRental();

      expect(await screen.findByText(/Vous conduisez · dans la ville/)).toBeOnTheScreen();
    });

    it('shows the total of the API', async () => {
      // 61 234 F: not days × daily_price, the app shows what the API sends.
      rentalsOfApi([{ ...WITH_DRIVER_OUTSIDE, total_price: 61234 }]);
      await openRental();

      expect(await screen.findByText(literal(formatAmount(61234)))).toBeOnTheScreen();
    });
  });

  describe('shows the owner number and "Voir le reçu" only once paid', () => {
    it('shows the number of the owner once paid', async () => {
      rentalsOfApi([
        makePaidRenterRental({ owner: { display_name: 'Kouassi', phone: OWNER_PHONE } }),
      ]);
      await openRental();

      expect(await screen.findByText(literal(formatPhone(OWNER_PHONE)))).toBeOnTheScreen();
    });

    it('"Voir le reçu" opens the payment of the rental once paid', async () => {
      rentalsOfApi([
        makePaidRenterRental({
          payment: { id: 'payment-9', reference: 'RK-PAY-0009', status: 'success', paid_at: null },
        }),
      ]);
      const { user, app } = await openRental();

      await user.press(await screen.findByRole('button', { name: 'Voir le reçu' }));

      expect(await screen.findByText('Détail du paiement')).toBeOnTheScreen();
      expect(app).toHavePathname('/payments/payment-9');
    });

    it('shows neither the number nor "Voir le reçu" before the payment', async () => {
      // Even if a number came back too early, the app waits for "paid".
      rentalsOfApi([
        makeApprovedRenterRental({ owner: { display_name: 'Kouassi', phone: OWNER_PHONE } }),
      ]);
      await openRental();

      expect(await screen.findByRole('button', { name: 'Payer' })).toBeOnTheScreen();
      expect(screen.queryByText(literal(formatPhone(OWNER_PHONE)))).not.toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: 'Voir le reçu' })).not.toBeOnTheScreen();
    });
  });

  describe('asks "Annuler votre demande ? Kouassi sera prévenu." for "Annuler ma demande", then removes the rental from the lists after "Oui, annuler"', () => {
    it('asks "Annuler votre demande ? Kouassi sera prévenu."', async () => {
      rentalsOfApi([makeRenterRental()]);
      const { user } = await openRental();

      await user.press(await screen.findByRole('button', { name: 'Annuler ma demande' }));

      expect(
        await screen.findByRole('header', { name: 'Annuler votre demande ?' }),
      ).toBeOnTheScreen();
      expect(screen.getByText(/^Kouassi sera prévenu\. Vous n'avez rien payé/)).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Oui, annuler' })).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Non, garder ma demande' })).toBeOnTheScreen();
    });

    it('names the owner of this rental', async () => {
      rentalsOfApi([makeRenterRental({ owner: { display_name: 'Ibrahim' } })]);
      const { user } = await openRental();

      await user.press(await screen.findByRole('button', { name: 'Annuler ma demande' }));

      expect(await screen.findByText(/^Ibrahim sera prévenu\./)).toBeOnTheScreen();
    });

    it('"Oui, annuler" cancels the rental with the API', async () => {
      const statusBodies = rentalsOfApi([makeRenterRental()]);
      const { user } = await openRental();

      await user.press(await screen.findByRole('button', { name: 'Annuler ma demande' }));
      await user.press(await screen.findByRole('button', { name: 'Oui, annuler' }));

      await waitFor(() =>
        expect(statusBodies).toEqual([{ id: 'rental-1', body: { status: 'cancelled' } }]),
      );
      await waitFor(() => expect(useToastStore.getState().message).toBe('Demande annulée'));
    });

    it('takes the cancelled rental out of "Mes locations"', async () => {
      rentalsOfApi([makeRenterRental(), makeRenterRental({ id: 'rental-3', vehicle: SWIFT })]);
      const { user } = await openRental();

      await user.press(await screen.findByRole('button', { name: 'Annuler ma demande' }));
      await user.press(await screen.findByRole('button', { name: 'Oui, annuler' }));
      await waitFor(() =>
        expect(requestsTo(requests, 'PUT', '/rentals/rental-1/status')).toHaveLength(1),
      );
      await act(async () => router.navigate('/rentals'));

      expect(await screen.findByText(/Suzuki Swift/)).toBeOnTheScreen();
      expect(screen.queryByText(/Toyota Corolla/)).not.toBeOnTheScreen();
    });

    it('also lets cancel a rental to pay', async () => {
      rentalsOfApi([makeApprovedRenterRental()]);
      await openRental();

      expect(await screen.findByRole('button', { name: 'Annuler ma demande' })).toBeOnTheScreen();
    });

    it('"Non, garder ma demande" keeps the request', async () => {
      rentalsOfApi([makeRenterRental()]);
      const { user } = await openRental();

      await user.press(await screen.findByRole('button', { name: 'Annuler ma demande' }));
      await user.press(await screen.findByRole('button', { name: 'Non, garder ma demande' }));

      await waitFor(() =>
        expect(
          screen.queryByText(/^Kouassi sera prévenu\. Vous n'avez rien payé/),
        ).not.toBeOnTheScreen(),
      );
      expect(requestsTo(requests, 'PUT', '/rentals/rental-1/status')).toEqual([]);
      expect(screen.getByRole('button', { name: 'Annuler ma demande' })).toBeOnTheScreen();
    });
  });

  describe('colours « À payer » as the prototype (Shallmar, 2/12)', () => {
    it('shows « À payer » in red on pale red', async () => {
      rentalsOfApi([makeRenterRental({ id: 'rental-1', status: 'approved' })]);
      await openRental();

      expect(await screen.findByText('À payer')).toHaveStyle({
        color: '#B3261E',
        backgroundColor: '#FCE8E6',
      });
    });
  });

  describe('has no "Annuler ma demande" button after payment', () => {
    it('has no "Annuler ma demande" once paid', async () => {
      rentalsOfApi([makePaidRenterRental()]);
      await openRental();

      expect(await screen.findByRole('button', { name: 'Voir le reçu' })).toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: 'Annuler ma demande' })).not.toBeOnTheScreen();
    });

    it('has no "Annuler ma demande" while in progress', async () => {
      rentalsOfApi([makePaidRenterRental({ status: 'in_progress', validation_code: undefined })]);
      await openRental();

      expect(await screen.findByRole('button', { name: 'Voir le reçu' })).toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: 'Annuler ma demande' })).not.toBeOnTheScreen();
    });
  });

  describe('asks to confirm "J\'ai rendu la voiture" before ending the rental', () => {
    it('asks "Vous avez rendu la Toyota Corolla ?"; "Pas encore" sends nothing', async () => {
      rentalsOfApi([makePaidRenterRental({ status: 'in_progress', validation_code: undefined })]);
      const { user } = await openRental();

      await user.press(await screen.findByRole('button', { name: "J'ai rendu la voiture" }));
      expect(
        await screen.findByRole('header', { name: 'Vous avez rendu la Toyota Corolla ?' }),
      ).toBeOnTheScreen();
      await user.press(screen.getByRole('button', { name: 'Pas encore' }));

      expect(requestsTo(requests, 'PUT', '/rentals/rental-1/status')).toEqual([]);
    });

    it('"Oui, je l\'ai rendue" completes the rental and says "Location terminée"', async () => {
      const statusBodies = rentalsOfApi([
        makePaidRenterRental({ status: 'in_progress', validation_code: undefined }),
      ]);
      const { user } = await openRental();

      await user.press(await screen.findByRole('button', { name: "J'ai rendu la voiture" }));
      await user.press(await screen.findByRole('button', { name: "Oui, je l'ai rendue" }));

      await waitFor(() =>
        expect(statusBodies).toEqual([{ id: 'rental-1', body: { status: 'completed' } }]),
      );
      await waitFor(() => expect(useToastStore.getState().message).toBe('Location terminée'));
    });
  });
});
