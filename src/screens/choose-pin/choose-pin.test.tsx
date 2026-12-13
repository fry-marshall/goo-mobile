import { screen, userEvent } from '@testing-library/react-native';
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
import { makeSignup, makeTokens } from '@/test/factories/user';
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

async function openChoosePin(purpose: 'signup' | 'reset_pin' = 'signup') {
  useAuthFlowStore.setState({
    phone: AWA_PHONE,
    purpose,
    sentTo: AWA_PHONE,
    otpToken: 'otp-token',
    profile: { role: 'individual', firstName: 'Awa', lastName: 'Koné' },
  });
  const user = userEvent.setup();
  const router = await renderRoutes(ROUTES, { initialUrl: '/choose-pin' });
  await screen.findByRole('header', { name: 'Choisissez votre code secret' });
  return { user, router, queryClient: router.queryClient };
}

describe('3. Sign in, create an account — ChoosePinScreen', () => {
  it('asks for 4 digits, then to type them again', async () => {
    const { user } = await openChoosePin();

    await pressDigits(user, '4825');

    expect(
      await screen.findByRole('header', { name: 'Retapez votre code secret' }),
    ).toBeOnTheScreen();
  });

  describe('refuses an easy code with "Ce code est trop facile. Choisissez-en un autre." and clears the boxes', () => {
    it('refuses an easy code at once, without the API', async () => {
      const { user } = await openChoosePin();

      await pressDigits(user, '1234');

      expect(
        await screen.findByText('Ce code est trop facile. Choisissez-en un autre.'),
      ).toBeOnTheScreen();
      expect(
        screen.getByRole('header', { name: 'Choisissez votre code secret' }),
      ).toBeOnTheScreen();
      expect(requestsTo(requests, 'POST', '/auth/signup')).toEqual([]);
    });

    it('starts again from empty boxes after an easy code', async () => {
      const bodies = captureBodies('post', '/auth/signup', () => ok(makeSignup(), 201));
      const { user } = await openChoosePin();
      await pressDigits(user, '0000');
      await screen.findByText('Ce code est trop facile. Choisissez-en un autre.');

      await pressDigits(user, '4825');
      await screen.findByRole('header', { name: 'Retapez votre code secret' });
      await pressDigits(user, '4825');

      expect(await screen.findByText('Accueil')).toBeOnTheScreen();
      expect(bodies).toEqual([expect.objectContaining({ pin: '4825' })]);
    });

    it('shows the same message when the API finds the code too easy (PIN_TOO_SIMPLE)', async () => {
      server.use(
        http.post(api('/auth/signup'), () =>
          fail(400, 'This PIN is too easy to guess', 'PIN_TOO_SIMPLE'),
        ),
      );
      const { user } = await openChoosePin();
      await pressDigits(user, '4825');
      await screen.findByRole('header', { name: 'Retapez votre code secret' });

      await pressDigits(user, '4825');

      expect(
        await screen.findByText('Ce code est trop facile. Choisissez-en un autre.'),
      ).toBeOnTheScreen();
      expect(screen.queryByText('This PIN is too easy to guess')).not.toBeOnTheScreen();
    });
  });

  describe('refuses a different second code with "Les deux codes ne sont pas pareils. Recommencez." and clears the boxes', () => {
    it('starts again from the first code after a different second code', async () => {
      const bodies = captureBodies('post', '/auth/signup', () => ok(makeSignup(), 201));
      const { user } = await openChoosePin();
      await pressDigits(user, '4825');
      await screen.findByRole('header', { name: 'Retapez votre code secret' });

      await pressDigits(user, '4826');

      expect(
        await screen.findByText('Les deux codes ne sont pas pareils. Recommencez.'),
      ).toBeOnTheScreen();
      expect(
        screen.getByRole('header', { name: 'Choisissez votre code secret' }),
      ).toBeOnTheScreen();
      expect(bodies).toEqual([]);

      await pressDigits(user, '9182');
      await screen.findByRole('header', { name: 'Retapez votre code secret' });
      await pressDigits(user, '9182');

      expect(await screen.findByText('Accueil')).toBeOnTheScreen();
      expect(bodies).toEqual([expect.objectContaining({ pin: '9182' })]);
    });
  });

  describe('after a forgotten code, sets the new code with the SMS token', () => {
    it('sends the new code with the SMS token and opens GoO', async () => {
      const bodies = captureBodies('post', '/auth/pin', () => ok(makeTokens()));
      const { user } = await openChoosePin('reset_pin');
      await pressDigits(user, '4825');
      await screen.findByRole('header', { name: 'Retapez votre code secret' });

      await pressDigits(user, '4825');

      expect(await screen.findByText('Accueil')).toBeOnTheScreen();
      expect(bodies).toEqual([{ otp_token: 'otp-token', pin: '4825' }]);
      expect(requestsTo(requests, 'POST', '/auth/signup')).toEqual([]);
      expect(useSessionStore.getState().status).toBe('signedIn');
    });
  });

  describe('never shows the PIN and never keeps it in plain text', () => {
    it('shows no digit of the code and keeps only the tokens on the phone', async () => {
      const { user } = await openChoosePin();
      await pressDigits(user, '4825');
      expect(screen.queryByText('4825')).not.toBeOnTheScreen();
      expect(screen.queryByDisplayValue('4825')).not.toBeOnTheScreen();
      await screen.findByRole('header', { name: 'Retapez votre code secret' });

      await pressDigits(user, '4825');
      await screen.findByText('Accueil');

      expect(storedSecrets()).toContain('refresh-token');
      expect(storedSecrets().some((value) => value.includes('4825'))).toBe(false);
    });
  });

  describe('offers biometrics after the new account when the phone allows it', () => {
    it('opens the biometrics offer when the phone has a fingerprint', async () => {
      Biometrics.getBiometryKind.mockResolvedValue('fingerprint');
      const { user, router } = await openChoosePin();
      await pressDigits(user, '4825');
      await screen.findByRole('header', { name: 'Retapez votre code secret' });

      await pressDigits(user, '4825');

      expect(
        await screen.findByRole('header', { name: 'Ouvrir avec votre doigt ?' }),
      ).toBeOnTheScreen();
      expect(router.getPathname()).toBe('/biometrics');
    });
  });

  describe('opens the home screen of a new account at once, without waiting for its rentals (Shallmar, 13/12)', () => {
    it('knows right after the sign up that the new account has no rentals', async () => {
      const { user, queryClient } = await openChoosePin();
      await pressDigits(user, '4825');
      await screen.findByRole('header', { name: 'Retapez votre code secret' });

      await pressDigits(user, '4825');
      await screen.findByText('Accueil');

      expect(queryClient.getQueryData(['/rentals/me'])).toEqual({
        as_renter: [],
        as_owner: [],
        summary: {
          to_pay: { count: 0, total: 0 },
          to_answer: { count: 0, owner_amount_total: 0 },
          keys_today: [],
        },
      });
    });

    it('still asks the API for the rentals of an account that already exists', async () => {
      server.use(http.post(api('/auth/pin'), () => ok(makeTokens())));
      const { user, queryClient } = await openChoosePin('reset_pin');
      await pressDigits(user, '4825');
      await screen.findByRole('header', { name: 'Retapez votre code secret' });

      await pressDigits(user, '4825');
      await screen.findByText('Accueil');

      expect(queryClient.getQueryData(['/rentals/me'])).toBeUndefined();
    });
  });
});
