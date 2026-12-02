import { screen, userEvent, waitFor } from '@testing-library/react-native';
import { http } from 'msw';

import ChoosePinRoute from '@/app/(auth)/choose-pin';
import PhoneRoute from '@/app/(auth)/phone';
import PinRoute from '@/app/(auth)/pin';
import ProfileRoute from '@/app/(auth)/profile';
import SmsCodeRoute from '@/app/(auth)/sms-code';
import BiometricsRoute from '@/app/(private)/biometrics';
import UnlockRoute from '@/app/unlock';
import { useAuthFlowStore } from '@/features/auth/auth-flow-store';
import { usePreferencesStore } from '@/features/preferences/preferences-store';
import { useSessionStore } from '@/features/session/session-store';
import { api, fail, ok } from '@/test/envelope';
import { makeTokens } from '@/test/factories/user';
import { requestsTo, renderRoutes, setSignedOut, trackRequests } from '@/test/routes';
import { server } from '@/test/server';
import { Text } from '@/components/text';

type BiometricsMock = {
  getBiometryKind: jest.Mock;
  unlockWithBiometrics: jest.Mock;
  setBiometricsEnabled: jest.Mock;
  isBiometricsEnabled: jest.Mock;
};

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

jest.mock('@/features/auth/biometrics', () => ({
  getBiometryKind: jest.fn(async () => null),
  unlockWithBiometrics: jest.fn(async () => null),
  setBiometricsEnabled: jest.fn(async () => undefined),
  isBiometricsEnabled: jest.fn(async () => false),
}));

const Biometrics = jest.requireMock<BiometricsMock>('@/features/auth/biometrics');
const SecureStore = jest.requireMock<SecureStoreMock>('expo-secure-store');

const requests = trackRequests();

const ROUTES = {
  index: () => <Text>Accueil</Text>,
  'cars/[id]': () => <Text>Fiche voiture</Text>,
  phone: PhoneRoute,
  pin: PinRoute,
  'sms-code': SmsCodeRoute,
  profile: ProfileRoute,
  'choose-pin': ChoosePinRoute,
  biometrics: BiometricsRoute,
  unlock: UnlockRoute,
};

type User = ReturnType<typeof userEvent.setup>;

/** Types digits on the keypad of the app. */
async function pressDigits(user: User, digits: string) {
  for (const digit of digits) {
    await user.press(screen.getByRole('button', { name: digit }));
  }
}

/** Answers path with reply and keeps every JSON body sent to it. */
function captureBodies(method: 'post' | 'put', path: string, reply: () => Response): unknown[] {
  const bodies: unknown[] = [];
  server.use(
    http[method](api(path), async ({ request }) => {
      bodies.push(await request.json());
      return reply();
    }),
  );
  return bodies;
}

function storedSecrets(): string[] {
  return [...SecureStore.values.values()];
}

beforeEach(() => {
  jest.clearAllMocks();
  SecureStore.values.clear();
  Biometrics.getBiometryKind.mockResolvedValue(null);
  Biometrics.isBiometricsEnabled.mockResolvedValue(false);
  Biometrics.unlockWithBiometrics.mockResolvedValue(null);
  useAuthFlowStore.getState().reset();
  usePreferencesStore.getState().reset();
  setSignedOut();
});

const AWA_PHONE = '+2250707123456';

async function openPin() {
  useAuthFlowStore.setState({ phone: AWA_PHONE, displayName: 'Awa' });
  const user = userEvent.setup();
  const router = await renderRoutes(ROUTES, { initialUrl: '/pin' });
  await screen.findByText('Bonjour Awa');
  return { user, router };
}

function lockSession() {
  useSessionStore.setState({
    status: 'locked',
    accessToken: null,
    refreshToken: 'refresh-token',
    profile: { phone: AWA_PHONE, displayName: 'Awa' },
  });
}

describe('3. Sign in, create an account — PinSignInScreen', () => {
  it('says "Bonjour Awa · Entrez votre code secret pour ouvrir GoO" with "Code oublié ?"', async () => {
    await openPin();

    expect(screen.getByText(/Entrez votre code secret pour ouvrir GoO/)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Code oublié ?' })).toBeOnTheScreen();
  });

  it('signs in with the number and the 4 digits, and keeps the tokens', async () => {
    const bodies = captureBodies('post', '/auth/signin', () => ok(makeTokens()));
    const { user } = await openPin();

    await pressDigits(user, '4825');

    expect(await screen.findByText('Accueil')).toBeOnTheScreen();
    expect(bodies).toEqual([{ phone: AWA_PHONE, pin: '4825' }]);
    expect(useSessionStore.getState()).toEqual(
      expect.objectContaining({ status: 'signedIn', accessToken: 'access-token' }),
    );
  });

  it('shows that the code is being checked while the API answers', async () => {
    let answer: () => void = () => undefined;
    server.use(
      http.post(
        api('/auth/signin'),
        () =>
          new Promise<Response>((resolve) => {
            answer = () => resolve(ok(makeTokens()));
          }),
      ),
    );
    const { user } = await openPin();

    await pressDigits(user, '4825');

    expect(await screen.findByLabelText('Vérification…')).toBeOnTheScreen();
    answer();
    expect(await screen.findByText('Accueil')).toBeOnTheScreen();
  });

  describe('says "Ce n\'est pas le bon code", shakes the dots and lets the user try again without lock', () => {
    it('says "Ce n\'est pas le bon code" on WRONG_PIN, never the server text', async () => {
      server.use(http.post(api('/auth/signin'), () => fail(401, 'Wrong PIN', 'WRONG_PIN')));
      const { user, router } = await openPin();

      await pressDigits(user, '1111');

      expect(await screen.findByText("Ce n'est pas le bon code")).toBeOnTheScreen();
      expect(screen.queryByText('Wrong PIN')).not.toBeOnTheScreen();
      expect(router.getPathname()).toBe('/pin');
    });

    it('lets the user try again after several wrong codes', async () => {
      let attempts = 0;
      server.use(
        http.post(api('/auth/signin'), () => {
          attempts += 1;
          return attempts <= 3 ? fail(401, 'Wrong PIN', 'WRONG_PIN') : ok(makeTokens());
        }),
      );
      const { user } = await openPin();

      for (const pin of ['1111', '2222', '3333']) {
        await pressDigits(user, pin);
        await screen.findByText("Ce n'est pas le bon code");
      }
      await pressDigits(user, '4825');

      expect(await screen.findByText('Accueil')).toBeOnTheScreen();
      expect(attempts).toBe(4);
      expect(useSessionStore.getState().status).toBe('signedIn');
    });
  });

  describe('says "Trop d\'essais, réessayez dans quelques minutes" on a 429', () => {
    it('shows the message of TOO_MANY_ATTEMPTS', async () => {
      server.use(
        http.post(api('/auth/signin'), () =>
          fail(429, "Trop d'essais, réessayez dans quelques minutes"),
        ),
      );
      const { user } = await openPin();

      await pressDigits(user, '4825');

      expect(
        await screen.findByText("Trop d'essais, réessayez dans quelques minutes"),
      ).toBeOnTheScreen();
      expect(useSessionStore.getState().status).not.toBe('signedIn');
    });
  });

  describe('shows "Bonjour Awa" after the logo when already signed in, and starts biometrics alone when enabled', () => {
    it('greets the account kept on the phone and unlocks it with the code', async () => {
      lockSession();
      const bodies = captureBodies('post', '/auth/signin', () => ok(makeTokens()));
      const user = userEvent.setup();
      await renderRoutes(ROUTES, { initialUrl: '/unlock' });

      expect(await screen.findByText('Bonjour Awa')).toBeOnTheScreen();
      await pressDigits(user, '4825');

      await waitFor(() => expect(useSessionStore.getState().status).toBe('signedIn'));
      expect(bodies).toEqual([{ phone: AWA_PHONE, pin: '4825' }]);
    });

    it('unlocks the kept account when the locked app lands on the sign-in code screen', async () => {
      lockSession();
      const bodies = captureBodies('post', '/auth/signin', () => ok(makeTokens()));
      const user = userEvent.setup();
      await renderRoutes(ROUTES, { initialUrl: '/pin' });

      expect(await screen.findByText('Bonjour Awa')).toBeOnTheScreen();
      await pressDigits(user, '4825');

      await waitFor(() => expect(useSessionStore.getState().status).toBe('signedIn'));
      expect(bodies).toEqual([{ phone: AWA_PHONE, pin: '4825' }]);
    });

    it('sends to « Votre numéro » instead of doing nothing when no account is known', async () => {
      const user = userEvent.setup();
      const router = await renderRoutes(ROUTES, { initialUrl: '/pin' });
      await screen.findByText('Bonjour');

      await pressDigits(user, '4825');

      await waitFor(() => expect(router.getPathname()).toBe('/phone'));
    });

    it('starts the biometrics alone when they are enabled, and opens GoO with the kept token', async () => {
      lockSession();
      Biometrics.getBiometryKind.mockResolvedValue('fingerprint');
      Biometrics.isBiometricsEnabled.mockResolvedValue(true);
      Biometrics.unlockWithBiometrics.mockResolvedValue('refresh-token');
      const bodies = captureBodies('post', '/auth/refreshtoken', () =>
        ok(makeTokens({ access_token: 'new-access-token' })),
      );

      await renderRoutes(ROUTES, { initialUrl: '/unlock' });

      expect(await screen.findByText('Bonjour Awa')).toBeOnTheScreen();
      await screen.findByRole('button', { name: 'Utiliser mon empreinte' });
      await waitFor(() => expect(useSessionStore.getState().status).toBe('signedIn'));
      expect(Biometrics.unlockWithBiometrics).toHaveBeenCalledTimes(1);
      expect(bodies).toEqual([{ refresh_token: 'refresh-token' }]);
      expect(useSessionStore.getState()).toEqual(
        expect.objectContaining({ status: 'signedIn', accessToken: 'new-access-token' }),
      );
    });

    it('does not start the biometrics alone when they are not enabled', async () => {
      lockSession();
      Biometrics.getBiometryKind.mockResolvedValue('fingerprint');

      await renderRoutes(ROUTES, { initialUrl: '/unlock' });

      expect(await screen.findByText('Bonjour Awa')).toBeOnTheScreen();
      expect(
        await screen.findByRole('button', { name: 'Utiliser mon empreinte' }),
      ).toBeOnTheScreen();
      expect(Biometrics.unlockWithBiometrics).not.toHaveBeenCalled();
      expect(useSessionStore.getState().status).toBe('locked');
    });

    it('keeps the code screen when the biometrics are cancelled', async () => {
      lockSession();
      Biometrics.getBiometryKind.mockResolvedValue('fingerprint');
      Biometrics.isBiometricsEnabled.mockResolvedValue(true);
      Biometrics.unlockWithBiometrics.mockResolvedValue(null);

      await renderRoutes(ROUTES, { initialUrl: '/unlock' });

      await screen.findByRole('button', { name: 'Utiliser mon empreinte' });
      expect(screen.getByText(/Entrez votre code secret pour ouvrir GoO/)).toBeOnTheScreen();
      expect(requestsTo(requests, 'POST', '/auth/refreshtoken')).toEqual([]);
      expect(useSessionStore.getState().status).toBe('locked');
    });
  });

  describe('never shows the PIN and never keeps it in plain text', () => {
    it('shows no digit of the code and keeps only the tokens on the phone', async () => {
      const { user } = await openPin();

      await pressDigits(user, '4825');
      expect(screen.queryByText('4825')).not.toBeOnTheScreen();
      await screen.findByText('Accueil');

      expect(storedSecrets()).toContain('refresh-token');
      expect(storedSecrets().some((value) => value.includes('4825'))).toBe(false);
    });
  });
});
