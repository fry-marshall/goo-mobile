import { screen, userEvent, waitFor, within } from '@testing-library/react-native';
import { http } from 'msw';

import AccountRoute from '@/app/(private)/account/index';
import type { UserMeResponseDto } from '@/api/generated/model';
import { useSessionStore } from '@/features/session/session-store';
import { formatPhone } from '@/lib/phone';
import { SECURE_KEYS } from '@/lib/secure-storage';
import { api, ok } from '@/test/envelope';
import { makeCompany, makeUser } from '@/test/factories/user';
import { requestsTo, renderRoutes, setSignedIn, trackRequests } from '@/test/routes';
import { server } from '@/test/server';
import { Text } from '@/components/text';

type SecureStoreMock = { values: Map<string, string> };
type PushMock = { getPushToken: jest.Mock };
type SocketMock = { disconnectSocket: jest.Mock };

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

jest.mock('@/features/notifications/push', () => ({
  requestPushPermission: jest.fn(async () => true),
  getPushToken: jest.fn(async () => 'fcm-token-awa'),
}));

jest.mock('@/api/socket', () => ({
  connectSocket: jest.fn(),
  disconnectSocket: jest.fn(),
  ensureSocketConnected: jest.fn(),
  onRealtimeEvent: jest.fn(() => () => undefined),
  onSocketConnect: jest.fn(() => () => undefined),
}));

jest.mock('expo-web-browser', () => ({ openBrowserAsync: jest.fn(async () => undefined) }));

const WebBrowser = jest.requireMock<{ openBrowserAsync: jest.Mock }>('expo-web-browser');

const SecureStore = jest.requireMock<SecureStoreMock>('expo-secure-store');
const Push = jest.requireMock<PushMock>('@/features/notifications/push');
const Socket = jest.requireMock<SocketMock>('@/api/socket');

const requests = trackRequests();

const ROUTES = {
  'account/index': AccountRoute,
  'account/identity': () => <Text>Envoyer ma pièce</Text>,
  'account/pin': () => <Text>Changer mon code</Text>,
  'account/payout-accounts/index': () => <Text>Mes numéros</Text>,
  'vehicles/index': () => <Text>Liste des voitures</Text>,
  'earnings/index': () => <Text>Liste des gains</Text>,
  'rentals/index': () => <Text>Liste des locations</Text>,
  'payments/index': () => <Text>Liste des paiements</Text>,
  phone: () => <Text>Votre numéro</Text>,
  index: () => <Text>Accueil</Text>,
};

const IDENTITY_CARD = "Ajoutez votre pièce d'identité";
const REGISTER_CARD = 'Ajoutez votre registre de commerce';

function literal(text: string): RegExp {
  // RNTL turns the no-break spaces of the formatters into plain spaces.
  return new RegExp(text.replace(/\s/g, ' ').replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
}

function meOfApi(me: UserMeResponseDto) {
  server.use(http.get(api('/users/me'), () => ok(me)));
}

/** Opens the account and waits for the header the API fills (first name or company). */
async function openAccount(displayName = 'Awa') {
  const user = userEvent.setup();
  const app = await renderRoutes(ROUTES, { initialUrl: '/account' });
  expect(await screen.findByText(displayName)).toBeOnTheScreen();
  return { user, app };
}

/** Each saved secret of the phone: tokens, account, biometrics. */
function fillSecureStore() {
  SecureStore.values.set(SECURE_KEYS.refreshToken, 'refresh-token');
  SecureStore.values.set(SECURE_KEYS.accessToken, 'access-token');
  SecureStore.values.set(SECURE_KEYS.phone, '+2250707123456');
  SecureStore.values.set(SECURE_KEYS.displayName, 'Awa');
  SecureStore.values.set(SECURE_KEYS.biometricsEnabled, 'true');
}

/** POST /auth/logout answers; each body and Authorization header is kept. */
function logoutOfApi() {
  const calls: { body: unknown; authorization: string | null }[] = [];
  server.use(
    http.post(api('/auth/logout'), async ({ request }) => {
      calls.push({
        body: await request.json(),
        authorization: request.headers.get('Authorization'),
      });
      return ok({ message: 'Successfully logged out' });
    }),
  );
  return calls;
}

async function confirmSignOut(user: ReturnType<typeof userEvent.setup>) {
  await user.press(screen.getByRole('button', { name: 'Se déconnecter' }));
  const dialog = await screen.findByRole('alert');
  await user.press(within(dialog).getByRole('button', { name: 'Oui, me déconnecter' }));
}

beforeEach(() => {
  SecureStore.values.clear();
  Push.getPushToken.mockClear();
  Socket.disconnectSocket.mockClear();
  setSignedIn();
});

describe('10. My account — AccountScreen', () => {
  describe('shows the initial, the first name (or company name) and the number', () => {
    it('shows the initial, the first name and the number of a person', async () => {
      meOfApi(makeUser({ first_name: 'Awa', phone: '+2250707123456' }));
      await openAccount('Awa');

      expect(screen.getByText('A')).toBeOnTheScreen();
      expect(screen.getByText(literal(formatPhone('+2250707123456')))).toBeOnTheScreen();
    });

    it('shows the initial and the name of a company', async () => {
      meOfApi(makeCompany({ company_name: 'Babi Location', phone: '+2250505060708' }));
      await openAccount('Babi Location');

      expect(screen.getByText('B')).toBeOnTheScreen();
      expect(screen.getByText(literal(formatPhone('+2250505060708')))).toBeOnTheScreen();
    });
  });

  describe('shows "Mes gains" only when has_vehicles', () => {
    it('shows "Mes gains" to an owner', async () => {
      meOfApi(makeUser({ has_vehicles: true }));
      await openAccount();

      expect(screen.getByText('Mes gains')).toBeOnTheScreen();
    });

    it('hides "Mes gains" without a car', async () => {
      meOfApi(makeUser({ has_vehicles: false }));
      await openAccount();

      expect(screen.getByText('Mes voitures')).toBeOnTheScreen();
      expect(screen.queryByText('Mes gains')).not.toBeOnTheScreen();
    });

    it.each([
      'Mes voitures',
      'Mes locations',
      'Mes paiements et reçus',
      'Mon code secret',
      'Où recevoir mon argent',
      'Vos données et confidentialité',
    ])('shows "%s" in the menu', async (label) => {
      meOfApi(makeUser());
      await openAccount();

      expect(screen.getByText(label)).toBeOnTheScreen();
    });
  });

  describe('opens the conditions on goo.rentals from « Vos données et confidentialité » (Shallmar, 2/12)', () => {
    it('opens https://goo.rentals/terms-and-conditions, with no page inside the app', async () => {
      meOfApi(makeUser());
      const user = userEvent.setup();
      await openAccount();

      await user.press(screen.getByText('Vos données et confidentialité'));

      expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith(
        'https://goo.rentals/terms-and-conditions',
      );
    });
  });

  describe('shows the orange card "Ajoutez votre pièce d\'identité" (or "Ajoutez votre registre de commerce") on top while it is not sent', () => {
    it('shows "Ajoutez votre pièce d\'identité" above the menu while the ID is missing', async () => {
      meOfApi(makeUser({ identity_status: 'missing' }));
      await openAccount();

      const order = screen
        .getAllByText(new RegExp(`^(${IDENTITY_CARD}|Mes voitures)$`))
        .map((node) => node.props.children);
      expect(order).toEqual([IDENTITY_CARD, 'Mes voitures']);
      expect(screen.getByRole('button', { name: 'Ajouter maintenant' })).toBeOnTheScreen();
    });

    it('"Ajouter maintenant" opens the ID screen', async () => {
      meOfApi(makeUser({ identity_status: 'missing' }));
      const { user } = await openAccount();

      await user.press(screen.getByRole('button', { name: 'Ajouter maintenant' }));

      expect(await screen.findByText('Envoyer ma pièce')).toBeOnTheScreen();
    });

    it('shows "Ajoutez votre registre de commerce" to a company without a register', async () => {
      meOfApi(makeCompany({ company_name: 'Babi Location', rccm_status: 'missing' }));
      await openAccount('Babi Location');

      expect(screen.getByText(REGISTER_CARD)).toBeOnTheScreen();
      expect(screen.queryByText(IDENTITY_CARD)).not.toBeOnTheScreen();
    });

    it.each(['sent', 'verified'] as const)('hides the card once the ID is %s', async (status) => {
      meOfApi(makeUser({ identity_status: status }));
      await openAccount();

      expect(screen.getByText('Mes voitures')).toBeOnTheScreen();
      expect(screen.queryByText(IDENTITY_CARD)).not.toBeOnTheScreen();
    });
  });

  describe('shows "À ajouter", "Envoyée" or "Vérifiée" from the API', () => {
    it.each([
      ['missing', 'À ajouter'],
      ['sent', 'Envoyée'],
      ['verified', 'Vérifiée'],
    ] as const)('shows the ID as "%s" → "%s"', async (status, label) => {
      meOfApi(makeUser({ identity_status: status }));
      await openAccount();

      expect(screen.getByText("Pièce d'identité")).toBeOnTheScreen();
      expect(screen.getByText(label)).toBeOnTheScreen();
    });

    it.each([
      ['missing', 'À ajouter'],
      ['sent', 'Envoyée'],
      ['verified', 'Vérifiée'],
    ] as const)('shows the register of a company as "%s" → "%s"', async (status, label) => {
      meOfApi(makeCompany({ company_name: 'Babi Location', rccm_status: status }));
      await openAccount('Babi Location');

      expect(screen.getByText('Registre de commerce')).toBeOnTheScreen();
      expect(screen.getByText(label)).toBeOnTheScreen();
    });
  });

  describe('asks for confirmation, then signs out: clears the token, PIN and biometrics, calls POST /auth/logout with the push token and stops realtime', () => {
    it('asks "Se déconnecter de GoO ?" with "Oui, me déconnecter" and "Annuler"', async () => {
      meOfApi(makeUser());
      const { user } = await openAccount();

      await user.press(screen.getByRole('button', { name: 'Se déconnecter' }));

      const dialog = await screen.findByRole('alert');
      expect(within(dialog).getByText('Se déconnecter de GoO ?')).toBeOnTheScreen();
      expect(
        within(dialog).getByText('Pour revenir, il faudra votre numéro et votre code secret.'),
      ).toBeOnTheScreen();
      expect(within(dialog).getByRole('button', { name: 'Annuler' })).toBeOnTheScreen();
    });

    it('"Annuler" keeps the session and calls nothing', async () => {
      meOfApi(makeUser());
      fillSecureStore();
      const { user } = await openAccount();

      await user.press(screen.getByRole('button', { name: 'Se déconnecter' }));
      const dialog = await screen.findByRole('alert');
      await user.press(within(dialog).getByRole('button', { name: 'Annuler' }));

      expect(screen.queryByRole('alert')).not.toBeOnTheScreen();
      expect(useSessionStore.getState().status).toBe('signedIn');
      expect(SecureStore.values.get(SECURE_KEYS.refreshToken)).toBe('refresh-token');
      expect(requestsTo(requests, 'POST', '/auth/logout')).toEqual([]);
    });

    it('removes the phone from notifications: POST /auth/logout with the push token, while still signed in', async () => {
      meOfApi(makeUser());
      const calls = logoutOfApi();
      const { user } = await openAccount();

      await confirmSignOut(user);

      await waitFor(() => expect(calls).toHaveLength(1));
      expect(calls[0]).toEqual({
        body: { device_token: 'fcm-token-awa' },
        authorization: 'Bearer access-token',
      });
    });

    it('clears the token, the saved account and the biometrics of the phone', async () => {
      meOfApi(makeUser());
      logoutOfApi();
      fillSecureStore();
      const { user } = await openAccount();

      await confirmSignOut(user);

      await waitFor(() => expect(useSessionStore.getState().status).toBe('signedOut'));
      expect(useSessionStore.getState().accessToken).toBeNull();
      expect(useSessionStore.getState().refreshToken).toBeNull();
      expect([...SecureStore.values.keys()]).toEqual([]);
    });

    it('stops realtime', async () => {
      meOfApi(makeUser());
      logoutOfApi();
      const { user } = await openAccount();

      await confirmSignOut(user);

      await waitFor(() => expect(Socket.disconnectSocket).toHaveBeenCalledTimes(1));
    });
  });

  describe('deletes the account, discreetly, after a confirmation', () => {
    it('confirmed: DELETE /users/me, the phone is left signed out', async () => {
      meOfApi(makeUser());
      fillSecureStore();
      server.use(http.delete(api('/users/me'), () => ok({ message: 'deleted' })));
      const { user } = await openAccount();

      await user.press(screen.getByRole('button', { name: 'Supprimer mon compte' }));
      const dialog = await screen.findByRole('alert');
      expect(within(dialog).getByText('Supprimer votre compte ?')).toBeOnTheScreen();
      await user.press(within(dialog).getByRole('button', { name: 'Oui, supprimer mon compte' }));

      await waitFor(() => expect(useSessionStore.getState().status).toBe('signedOut'));
      expect(requestsTo(requests, 'DELETE', '/users/me')).toHaveLength(1);
      expect([...SecureStore.values.keys()]).toEqual([]);
    });

    it('"Non, garder mon compte" calls nothing', async () => {
      meOfApi(makeUser());
      const { user } = await openAccount();

      await user.press(screen.getByRole('button', { name: 'Supprimer mon compte' }));
      const dialog = await screen.findByRole('alert');
      await user.press(within(dialog).getByRole('button', { name: 'Non, garder mon compte' }));

      expect(requestsTo(requests, 'DELETE', '/users/me')).toEqual([]);
      expect(useSessionStore.getState().status).toBe('signedIn');
    });
  });
});
