import { act, screen, userEvent, waitFor } from '@testing-library/react-native';
import { Slot, Stack } from 'expo-router';
import { http } from 'msw';

import ReminderRoute from '@/app/(public)/reminder';
import { getRentalsFindUserRentalsQueryKey } from '@/api/generated/rentals/rentals';
import type { UserRentalsResponseDto } from '@/api/generated/model';
import { usePendingReminder } from '@/features/notifications/use-pending-reminder';
import { useSessionStore } from '@/features/session/session-store';
import { api, ok } from '@/test/envelope';
import { makeApprovedRenterRental, makeOwnerRental, makeRentals } from '@/test/factories/rental';
import { renderRoutes, setSignedIn, setSignedOut } from '@/test/routes';
import { server } from '@/test/server';
import { Text } from '@/components/text';

function ReminderLayout() {
  usePendingReminder();
  return <Slot />;
}

const ROUTES = {
  _layout: ReminderLayout,
  index: () => <Text>Accueil</Text>,
  reminder: ReminderRoute,
  'rentals/[id]/index': () => <Text>Location à payer</Text>,
  'rentals/[id]/pay': () => <Text>Location à payer</Text>,
  'requests/index': () => <Text>Demandes</Text>,
};

const TO_PAY: Partial<UserRentalsResponseDto> = {
  as_renter: [makeApprovedRenterRental({ id: 'rental-1' })],
  summary: {
    to_pay: { count: 1, total: 25000 },
    to_answer: { count: 0, owner_amount_total: 0 },
    keys_today: [],
  },
};

const TO_ANSWER: Partial<UserRentalsResponseDto> = {
  as_owner: [makeOwnerRental({ id: 'rental-2', status: 'pending' })],
  summary: {
    to_pay: { count: 0, total: 0 },
    to_answer: { count: 1, owner_amount_total: 63750 },
    keys_today: [],
  },
};

function rentalsOfApi(rentals: Partial<UserRentalsResponseDto>) {
  server.use(http.get(api('/rentals/me'), () => ok(makeRentals(rentals))));
}

async function openApp() {
  const user = userEvent.setup();
  const app = await renderRoutes(ROUTES, { initialUrl: '/' });
  return { user, app, queryClient: app.queryClient };
}

/** The buttons of the reminder other than "Plus tard": the waiting action. */
async function otherButtons() {
  const laterButton = await later();
  return screen.getAllByRole('button').filter((button) => button !== laterButton);
}

function later() {
  return screen.findByRole('button', { name: 'Plus tard' });
}

describe('12. Notifications and badge — PendingReminderScreen', () => {
  describe('recalls a waiting action (to pay, to answer) once at opening, with "Plus tard"', () => {
    it('opens the reminder at opening when a rental is to pay', async () => {
      setSignedIn();
      rentalsOfApi(TO_PAY);
      const { app } = await openApp();

      expect(await later()).toBeOnTheScreen();
      expect(app).toHavePathname('/reminder');
    });

    it('opens the reminder at opening when a request is to answer', async () => {
      setSignedIn();
      rentalsOfApi(TO_ANSWER);
      const { app } = await openApp();

      expect(await later()).toBeOnTheScreen();
      expect(app).toHavePathname('/reminder');
    });

    it('opens nothing when no action waits', async () => {
      setSignedIn();
      rentalsOfApi({});
      const { app } = await openApp();

      expect(await screen.findByText('Accueil')).toBeOnTheScreen();
      await waitFor(() => expect(app).toHavePathname('/'));
      expect(screen.queryByRole('button', { name: 'Plus tard' })).not.toBeOnTheScreen();
    });

    it('opens nothing without an account', async () => {
      setSignedOut();
      const { app } = await openApp();

      expect(await screen.findByText('Accueil')).toBeOnTheScreen();
      expect(app).toHavePathname('/');
    });

    it('"Plus tard" closes it and goes back to where the user was', async () => {
      setSignedIn();
      rentalsOfApi(TO_PAY);
      const { user, app } = await openApp();

      await user.press(await later());

      expect(await screen.findByText('Accueil')).toBeOnTheScreen();
      expect(app).toHavePathname('/');
    });

    it('recalls it only once, even when the rentals reload', async () => {
      setSignedIn();
      rentalsOfApi(TO_PAY);
      const { user, app, queryClient } = await openApp();
      await user.press(await later());
      await screen.findByText('Accueil');

      await act(() =>
        queryClient.invalidateQueries({ queryKey: getRentalsFindUserRentalsQueryKey() }),
      );
      await act(async () => undefined);

      expect(app).toHavePathname('/');
      expect(screen.queryByRole('button', { name: 'Plus tard' })).not.toBeOnTheScreen();
    });

    it('a rental to pay: the other button opens that rental', async () => {
      setSignedIn();
      rentalsOfApi(TO_PAY);
      const { user } = await openApp();

      const [action] = await otherButtons();
      expect(action).toBeDefined();
      if (action) await user.press(action);

      expect(await screen.findByText('Location à payer')).toBeOnTheScreen();
    });

    it('a request to answer: the other button opens the requests', async () => {
      setSignedIn();
      rentalsOfApi(TO_ANSWER);
      const { user, app } = await openApp();

      const [action] = await otherButtons();
      expect(action).toBeDefined();
      if (action) await user.press(action);

      expect(await screen.findByText('Demandes')).toBeOnTheScreen();
      expect(app).toHavePathname('/requests');
    });
  });

  describe('speaks like the prototype notification', () => {
    it('a request: "Quelqu\'un veut votre …", "Voir les demandes"', async () => {
      setSignedIn();
      rentalsOfApi(TO_ANSWER);
      await openApp();

      expect(
        await screen.findByRole('header', { name: /^Quelqu'un veut votre / }),
      ).toBeOnTheScreen();
      expect(screen.getByText('Répondez vite, sinon ils iront ailleurs.')).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Voir les demandes' })).toBeOnTheScreen();
    });

    it('two requests of the same person: "2 demandes pour votre …", not "2 personnes"', async () => {
      setSignedIn();
      rentalsOfApi({
        as_owner: [
          makeOwnerRental({ id: 'rental-2', status: 'pending', renter: { display_name: 'Awa' } }),
          makeOwnerRental({ id: 'rental-3', status: 'pending', renter: { display_name: 'Awa' } }),
        ],
        summary: {
          to_pay: { count: 0, total: 0 },
          to_answer: { count: 2, owner_amount_total: 63750 },
          keys_today: [],
        },
      });
      await openApp();

      expect(
        await screen.findByRole('header', { name: /^2 demandes pour votre / }),
      ).toBeOnTheScreen();
    });

    it('two people: "2 personnes veulent votre …"', async () => {
      setSignedIn();
      rentalsOfApi({
        as_owner: [
          makeOwnerRental({ id: 'rental-2', status: 'pending', renter: { display_name: 'Awa' } }),
          makeOwnerRental({ id: 'rental-3', status: 'pending', renter: { display_name: 'Koffi' } }),
        ],
        summary: {
          to_pay: { count: 0, total: 0 },
          to_answer: { count: 2, owner_amount_total: 63750 },
          keys_today: [],
        },
      });
      await openApp();

      expect(
        await screen.findByRole('header', { name: /^2 personnes veulent votre / }),
      ).toBeOnTheScreen();
    });

    it('a rental to pay: "… a dit oui !", "Payer"', async () => {
      setSignedIn();
      rentalsOfApi(TO_PAY);
      await openApp();

      expect(await screen.findByRole('header', { name: / a dit oui !$/ })).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Payer' })).toBeOnTheScreen();
    });
  });

  it('closes when the app locks, so nothing stays over the PIN screen', async () => {
    setSignedIn();
    rentalsOfApi(TO_PAY);
    // As in the app: the reminder is a window pushed on a stack.
    function StackLayout() {
      usePendingReminder();
      return <Stack screenOptions={{ headerShown: false }} />;
    }
    const app = await renderRoutes({ ...ROUTES, _layout: StackLayout }, { initialUrl: '/' });
    await later();
    expect(app).toHavePathname('/reminder');

    await act(async () => useSessionStore.getState().lock());

    expect(await screen.findByText('Accueil')).toBeOnTheScreen();
    expect(app).toHavePathname('/');
  });
});
