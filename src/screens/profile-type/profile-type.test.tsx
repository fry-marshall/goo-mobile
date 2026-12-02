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
import { api, ok } from '@/test/envelope';
import { makeSignup } from '@/test/factories/user';
import { renderRoutes, setSignedOut } from '@/test/routes';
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
jest.mock('expo-web-browser', () => ({ openBrowserAsync: jest.fn(async () => undefined) }));

const WebBrowser = jest.requireMock<{ openBrowserAsync: jest.Mock }>('expo-web-browser');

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

async function openProfile() {
  useAuthFlowStore.setState({
    phone: '+2250707123456',
    purpose: 'signup',
    sentTo: '+2250707123456',
    otpToken: 'otp-token',
  });
  const user = userEvent.setup();
  const router = await renderRoutes(ROUTES, { initialUrl: '/profile' });
  await screen.findByRole('header', { name: 'Vous êtes…' });
  return { user, router };
}

async function choosePin(user: User, pin: string) {
  await screen.findByRole('header', { name: 'Choisissez votre code secret' });
  await pressDigits(user, pin);
  await screen.findByRole('header', { name: 'Retapez votre code secret' });
  await pressDigits(user, pin);
}

describe('3. Sign in, create an account — ProfileTypeScreen', () => {
  describe('asks an individual for first and last name, and a company for its company name', () => {
    it('asks an individual for the first and last name', async () => {
      const { user } = await openProfile();

      await user.press(screen.getByRole('button', { name: 'Un particulier' }));

      expect(screen.getByLabelText('Votre prénom')).toBeOnTheScreen();
      expect(screen.getByLabelText('Votre nom')).toBeOnTheScreen();
      expect(screen.queryByLabelText('Nom de la société')).not.toBeOnTheScreen();
    });

    it('asks a company for its name only', async () => {
      const { user } = await openProfile();

      await user.press(screen.getByRole('button', { name: 'Une entreprise' }));

      expect(screen.getByLabelText('Nom de la société')).toBeOnTheScreen();
      expect(screen.queryByLabelText('Votre prénom')).not.toBeOnTheScreen();
    });

    it('waits for the names before "Continuer"', async () => {
      const { user } = await openProfile();
      await user.press(screen.getByRole('button', { name: 'Un particulier' }));

      expect(screen.getByRole('button', { name: 'Continuer' })).toBeDisabled();
      await user.type(screen.getByLabelText('Votre prénom'), 'Awa');
      expect(screen.getByRole('button', { name: 'Continuer' })).toBeDisabled();
      await user.type(screen.getByLabelText('Votre nom'), 'Koné');

      expect(screen.getByRole('button', { name: 'Continuer' })).toBeEnabled();
    });

    it('creates the account of an individual with the SMS token and the secret code', async () => {
      const bodies = captureBodies('post', '/auth/signup', () => ok(makeSignup(), 201));
      const { user, router } = await openProfile();
      await user.press(screen.getByRole('button', { name: 'Un particulier' }));
      await user.type(screen.getByLabelText('Votre prénom'), 'Awa');
      await user.type(screen.getByLabelText('Votre nom'), 'Koné');

      await user.press(screen.getByRole('button', { name: 'Continuer' }));
      expect(router.getPathname()).toBe('/choose-pin');
      await choosePin(user, '4825');

      expect(await screen.findByText('Accueil')).toBeOnTheScreen();
      expect(bodies).toEqual([
        {
          otp_token: 'otp-token',
          role: 'individual',
          first_name: 'Awa',
          last_name: 'Koné',
          pin: '4825',
        },
      ]);
      expect(useSessionStore.getState().status).toBe('signedIn');
    });

    it('creates the account of a company with its name', async () => {
      const bodies = captureBodies('post', '/auth/signup', () => ok(makeSignup(), 201));
      const { user } = await openProfile();
      await user.press(screen.getByRole('button', { name: 'Une entreprise' }));
      await user.type(screen.getByLabelText('Nom de la société'), 'Abidjan Auto');

      await user.press(screen.getByRole('button', { name: 'Continuer' }));
      await choosePin(user, '4825');

      expect(await screen.findByText('Accueil')).toBeOnTheScreen();
      expect(bodies).toEqual([
        { otp_token: 'otp-token', role: 'professional', company_name: 'Abidjan Auto', pin: '4825' },
      ]);
    });
  });

  describe('shows "En continuant, vous acceptez nos règles et la confidentialité" under the button', () => {
    it('shows the rules and privacy sentence', async () => {
      await openProfile();

      expect(
        screen.getByText(/En continuant, vous acceptez nos règles et la confidentialité/),
      ).toBeOnTheScreen();
    });

    it('opens https://goo.rentals/terms-and-conditions from the link (Shallmar, 2/12)', async () => {
      const user = userEvent.setup();
      await openProfile();

      await user.press(screen.getByText('nos règles et la confidentialité'));

      expect(WebBrowser.openBrowserAsync).toHaveBeenCalledWith(
        'https://goo.rentals/terms-and-conditions',
      );
    });
  });
});
