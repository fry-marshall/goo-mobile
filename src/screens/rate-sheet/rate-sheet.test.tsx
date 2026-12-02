import { screen, userEvent, waitFor } from '@testing-library/react-native';
import { useLocalSearchParams } from 'expo-router';
import { http } from 'msw';
import { Pressable } from 'react-native';

import RateRoute from '@/app/(private)/rentals/[id]/rate';
import type { RentalAsRenterItemDto } from '@/api/generated/model';
import { useReturnCar } from '@/features/rentals/use-update-rental-status';
import { api, ok } from '@/test/envelope';
import { makePaidRenterRental, makeRentals } from '@/test/factories/rental';
import { requestsTo, renderRoutes, setSignedIn, trackRequests } from '@/test/routes';
import { server } from '@/test/server';
import { Text } from '@/components/text';

const requests = trackRequests();

/** Any screen with the "J'ai rendu la voiture" button (home banner, "Ma location"). */
function RentalWithReturnButton() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { returnCar, isPending } = useReturnCar(id);
  return (
    <Pressable accessibilityRole="button" disabled={isPending} onPress={() => returnCar()}>
      <Text>J&apos;ai rendu la voiture</Text>
    </Pressable>
  );
}

const ROUTES = {
  index: () => <Text>Accueil</Text>,
  'rentals/[id]/index': RentalWithReturnButton,
  'rentals/[id]/rate': RateRoute,
};

const STARS = /^[1-5] étoiles?$/;

function inProgress(overrides: Partial<RentalAsRenterItemDto> = {}) {
  return makePaidRenterRental({ status: 'in_progress', validation_code: undefined, ...overrides });
}

function completed(overrides: Partial<RentalAsRenterItemDto> = {}) {
  return inProgress({ status: 'completed', ...overrides });
}

/** /rentals/me answers the rental, completed once PUT status says so; bodies are kept. */
function rentalOfApi(rental: RentalAsRenterItemDto) {
  const statusBodies: unknown[] = [];
  const noteBodies: unknown[] = [];
  let current = rental;
  server.use(
    http.get(api('/rentals/me'), () => ok(makeRentals({ as_renter: [current] }))),
    http.put(api('/rentals/:id/status'), async ({ params, request }) => {
      const body = (await request.json()) as { status: 'completed' };
      statusBodies.push({ id: String(params.id), ...body });
      current = { ...current, status: body.status };
      return ok({ message: 'ok', id: String(params.id), status: body.status });
    }),
    http.put(api('/rentals/note'), async ({ request }) => {
      const body = (await request.json()) as { note: number };
      noteBodies.push(body);
      current = { ...current, note: body.note };
      return ok({ message: 'Note added successfully', id: current.id });
    }),
  );
  return { statusBodies, noteBodies };
}

async function open(url: string) {
  const user = userEvent.setup();
  const router = await renderRoutes(ROUTES, { initialUrl: url });
  return { user, router };
}

beforeEach(() => {
  setSignedIn();
});

describe('4. Rent a car — RateSheetScreen', () => {
  describe('"J\'ai rendu la voiture" completes the rental, then asks for the note', () => {
    it('sends completed for this rental', async () => {
      const { statusBodies } = rentalOfApi(inProgress());
      const { user } = await open('/rentals/rental-1');

      await user.press(await screen.findByRole('button', { name: "J'ai rendu la voiture" }));

      await waitFor(() => expect(statusBodies).toEqual([{ id: 'rental-1', status: 'completed' }]));
    });

    it('opens "Ça s\'est bien passé avec Kouassi ?"', async () => {
      rentalOfApi(inProgress());
      const { user, router } = await open('/rentals/rental-1');

      await user.press(await screen.findByRole('button', { name: "J'ai rendu la voiture" }));

      await waitFor(() => expect(router.getPathname()).toBe('/rentals/rental-1/rate'));
      expect(await screen.findByText("Ça s'est bien passé avec Kouassi ?")).toBeOnTheScreen();
    });
  });

  describe('sends the note in one touch (5 stars, "Plus tard") and never asks it again', () => {
    it('asks about the owner of this rental, with 5 stars and "Plus tard"', async () => {
      rentalOfApi(completed({ owner: { display_name: 'Ibrahim', phone: '+2250101020304' } }));
      await open('/rentals/rental-1/rate');

      expect(await screen.findByText("Ça s'est bien passé avec Ibrahim ?")).toBeOnTheScreen();
      expect(screen.getAllByRole('button', { name: STARS })).toHaveLength(5);
      expect(screen.getByRole('button', { name: 'Plus tard' })).toBeOnTheScreen();
    });

    it('sends the touched star at once, with no other button to press', async () => {
      const { noteBodies } = rentalOfApi(completed());
      const { user, router } = await open('/rentals/rental-1/rate');

      await user.press(await screen.findByRole('button', { name: /^4 étoiles$/ }));

      await waitFor(() => expect(noteBodies).toEqual([{ id: 'rental-1', note: 4 }]));
      await waitFor(() => expect(router.getPathname()).not.toBe('/rentals/rental-1/rate'));
    });

    it('sends the note only once, even when touched twice', async () => {
      let answer: () => void = () => {};
      const answered = new Promise<void>((resolve) => {
        answer = resolve;
      });
      const { noteBodies } = rentalOfApi(completed());
      server.use(
        http.put(api('/rentals/note'), async ({ request }) => {
          noteBodies.push(await request.json());
          await answered;
          return ok({ message: 'Note added successfully', id: 'rental-1' });
        }),
      );
      const { user } = await open('/rentals/rental-1/rate');

      await user.press(await screen.findByRole('button', { name: /^5 étoiles$/ }));
      await waitFor(() => expect(noteBodies).toHaveLength(1));
      // The sheet may already be closing: touch the star again only if it is still there.
      const again = screen.queryByRole('button', { name: /^5 étoiles$/ });
      if (again) await user.press(again);

      expect(noteBodies).toHaveLength(1);
      answer();
    });

    it('"Plus tard" sends no note', async () => {
      rentalOfApi(completed());
      const { user, router } = await open('/rentals/rental-1/rate');

      await user.press(await screen.findByRole('button', { name: 'Plus tard' }));

      await waitFor(() => expect(router.getPathname()).not.toBe('/rentals/rental-1/rate'));
      expect(requestsTo(requests, 'PUT', '/rentals/note')).toEqual([]);
    });

    it('does not ask again once the rental has its note', async () => {
      rentalOfApi(completed({ note: 5 }));
      await open('/rentals/rental-1/rate');

      await waitFor(() => expect(requestsTo(requests, 'GET', '/rentals/me')).not.toEqual([]));
      await waitFor(() =>
        expect(screen.queryByText(/Ça s'est bien passé avec/)).not.toBeOnTheScreen(),
      );
      expect(screen.queryAllByRole('button', { name: STARS })).toEqual([]);
    });
  });
});
