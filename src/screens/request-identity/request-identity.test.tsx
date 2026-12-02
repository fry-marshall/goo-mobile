import { act, screen, userEvent, waitFor } from '@testing-library/react-native';
import { router, type Href } from 'expo-router';
import { http } from 'msw';

import RequestIdentityRoute from '@/app/(private)/request/identity';
import type { UserMeResponseDto } from '@/api/generated/model';
import { usePreferencesStore } from '@/features/preferences/preferences-store';
import { api, fail, ok } from '@/test/envelope';
import { makeCreatedRental, makeRenterRental, makeRentals } from '@/test/factories/rental';
import { makeCompany, makeUser } from '@/test/factories/user';
import { requestsTo, renderRoutes, setSignedIn, trackRequests } from '@/test/routes';
import { server } from '@/test/server';
import { Text } from '@/components/text';

type SecureStoreMock = { values: Map<string, string> };

// The keychain / keystore of the phone, in memory.
jest.mock('expo-secure-store', () => {
  const values = new Map<string, string>();
  return {
    values,
    getItemAsync: jest.fn(async (key: string) => values.get(key) ?? null),
    setItemAsync: jest.fn(async (key: string, value: string) => {
      values.set(key, value);
    }),
    deleteItemAsync: jest.fn(async (key: string) => {
      values.delete(key);
    }),
  };
});

const SecureStore = jest.requireMock<SecureStoreMock>('expo-secure-store');

const requests = trackRequests();

const ROUTES = {
  index: () => <Text>Accueil</Text>,
  'request/identity': RequestIdentityRoute,
};

// The car page sends the days at 9:00 Abidjan time (Q8), the days and the offer.
const START = '2026-12-02T09:00:00.000Z';
const REQUEST_URL =
  `/request/identity?vehicleId=vehicle-corolla&startDate=${encodeURIComponent(START)}` +
  '&days=2&withDriver=true&outsideCity=true';

const IDENTITY_HEADER = /pièce d'identité/i;
const REGISTER_HEADER = /registre de commerce/i;

/** GET /users/me answers this user; POST /rentals is kept and adds the rental to /rentals/me. */
function apiWith(user: UserMeResponseDto, createReply?: () => Response) {
  const bodies: unknown[] = [];
  let created = false;
  server.use(
    http.get(api('/users/me'), () => ok(user)),
    http.get(api('/rentals/me'), () =>
      ok(makeRentals({ as_renter: created ? [makeRenterRental()] : [] })),
    ),
    http.post(api('/rentals'), async ({ request }) => {
      bodies.push(await request.json());
      if (createReply) return createReply();
      created = true;
      return ok(makeCreatedRental(), 201);
    }),
  );
  return bodies;
}

async function openRequest(url = REQUEST_URL) {
  const user = userEvent.setup();
  const result = await renderRoutes(ROUTES, { initialUrl: url });
  return { user, router: result };
}

beforeEach(() => {
  SecureStore.values.clear();
  usePreferencesStore.getState().reset();
  setSignedIn();
});

describe('4. Rent a car — RequestIdentityScreen', () => {
  describe('"Demander" sends POST /rentals (9:00 start, days, with_driver, is_outside_city) and asks for no money', () => {
    it('sends the car, the 9:00 start, the days and the offer of the car page', async () => {
      const bodies = apiWith(makeUser({ identity_status: 'sent' }));
      const { router: app } = await openRequest();

      await waitFor(() => expect(bodies).toHaveLength(1));
      expect(bodies[0]).toEqual({
        vehicle_id: 'vehicle-corolla',
        start_date: START,
        days: 2,
        with_driver: true,
        is_outside_city: true,
      });
      await waitFor(() => expect(app.getPathname()).toBe('/'));
    });

    it('sends no amount and starts no payment', async () => {
      const bodies = apiWith(makeUser({ identity_status: 'verified' }));
      const { router: app } = await openRequest();

      await waitFor(() => expect(app.getPathname()).toBe('/'));
      expect(bodies).toHaveLength(1);
      expect(Object.keys(bodies[0] as object).sort()).toEqual(
        ['days', 'is_outside_city', 'start_date', 'vehicle_id', 'with_driver'].sort(),
      );
      expect(requests.filter((request) => request.url.pathname.startsWith('/payments'))).toEqual(
        [],
      );
    });
  });

  describe('shows the document screen once, at the first rental without a document, and "Plus tard, envoyer ma demande" sends the request without it', () => {
    it('asks an individual for the identity document, which only GoO sees', async () => {
      const bodies = apiWith(makeUser({ identity_status: 'missing' }));
      await openRequest();

      expect(await screen.findByRole('header', { name: IDENTITY_HEADER })).toBeOnTheScreen();
      expect(screen.getByText(/Seul GoO la voit/)).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Envoyer ma demande' })).toBeOnTheScreen();
      expect(
        screen.getByRole('button', { name: 'Plus tard, envoyer ma demande' }),
      ).toBeOnTheScreen();
      expect(bodies).toEqual([]);
    });

    it('asks a company for the trade register', async () => {
      apiWith(makeCompany({ identity_status: 'missing', rccm_status: 'missing' }));
      await openRequest();

      expect(await screen.findByRole('header', { name: REGISTER_HEADER })).toBeOnTheScreen();
      expect(
        screen.getByRole('button', { name: 'Plus tard, envoyer ma demande' }),
      ).toBeOnTheScreen();
    });

    it('"Plus tard, envoyer ma demande" sends the request without the document', async () => {
      const bodies = apiWith(makeUser({ identity_status: 'missing' }));
      const { user, router: app } = await openRequest();

      await user.press(
        await screen.findByRole('button', { name: 'Plus tard, envoyer ma demande' }),
      );

      await waitFor(() => expect(app.getPathname()).toBe('/'));
      expect(bodies).toEqual([
        {
          vehicle_id: 'vehicle-corolla',
          start_date: START,
          days: 2,
          with_driver: true,
          is_outside_city: true,
        },
      ]);
      expect(requestsTo(requests, 'PUT', '/users/me')).toEqual([]);
    });

    it('does not ask again at the next request', async () => {
      const bodies = apiWith(makeUser({ identity_status: 'missing' }));
      const { user, router: app } = await openRequest();
      await user.press(
        await screen.findByRole('button', { name: 'Plus tard, envoyer ma demande' }),
      );
      await waitFor(() => expect(app.getPathname()).toBe('/'));

      await act(() => router.push(REQUEST_URL.replace('days=2', 'days=3') as Href));

      await waitFor(() => expect(bodies).toHaveLength(2));
      expect(bodies[1]).toEqual(expect.objectContaining({ days: 3 }));
      expect(screen.queryByRole('header', { name: IDENTITY_HEADER })).not.toBeOnTheScreen();
    });

    it('does not ask a company whose register is already sent', async () => {
      const bodies = apiWith(makeCompany({ rccm_status: 'sent' }));
      const { router: app } = await openRequest();

      await waitFor(() => expect(bodies).toHaveLength(1));
      await waitFor(() => expect(app.getPathname()).toBe('/'));
      expect(screen.queryByRole('header', { name: REGISTER_HEADER })).not.toBeOnTheScreen();
    });

    it.todo('"Envoyer ma demande" sends the document, then the request');
  });

  describe('says "Ces jours sont déjà demandés" on 409 ALREADY_REQUESTED', () => {
    it('shows the message and stays on the request', async () => {
      apiWith(makeUser({ identity_status: 'sent' }), () =>
        fail(409, 'These days are already requested or rented', 'ALREADY_REQUESTED'),
      );
      const { router: app } = await openRequest();

      expect(await screen.findByText(/Ces jours sont déjà demandés/)).toBeOnTheScreen();
      expect(app.getPathname()).toBe('/request/identity');
    });

    it('shows it after "Plus tard, envoyer ma demande" too', async () => {
      apiWith(makeUser({ identity_status: 'missing' }), () =>
        fail(409, 'These days are already requested or rented', 'ALREADY_REQUESTED'),
      );
      const { user } = await openRequest();

      await user.press(
        await screen.findByRole('button', { name: 'Plus tard, envoyer ma demande' }),
      );

      expect(await screen.findByText(/Ces jours sont déjà demandés/)).toBeOnTheScreen();
      expect(screen.queryByText(/These days/)).not.toBeOnTheScreen();
    });
  });
});
