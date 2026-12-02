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
import { makeOtp } from '@/test/factories/user';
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

const AWA_PHONE = '+2250707123456';

async function openSmsCode(purpose: 'signup' | 'reset_pin' = 'signup') {
  useAuthFlowStore.setState({ phone: AWA_PHONE, displayName: null, purpose, sentTo: AWA_PHONE });
  const user = userEvent.setup();
  const router = await renderRoutes(ROUTES, { initialUrl: '/sms-code' });
  await screen.findByRole('header', { name: 'Code reçu par SMS' });
  return { user, router };
}

async function sendCode(user: User, code: string) {
  await user.type(screen.getByLabelText('Code reçu par SMS'), code);
  await user.press(screen.getByRole('button', { name: 'Continuer' }));
}

describe('3. Sign in, create an account — SmsCodeScreen', () => {
  describe('fills the code alone on Android (sms-otp) and lets the iPhone keyboard propose it (oneTimeCode)', () => {
    it('reads the SMS code from the phone on both platforms', async () => {
      await openSmsCode();

      const input = screen.getByLabelText('Code reçu par SMS');
      expect(input).toHaveProp('textContentType', 'oneTimeCode');
      expect(input).toHaveProp('autoComplete', 'sms-otp');
      expect(input).toHaveProp('keyboardType', 'number-pad');
    });
  });

  describe('has no « Il se remplit tout seul quand le SMS arrive » (Shallmar, 2/12)', () => {
    it('does not show the hint under the code', async () => {
      await openSmsCode();

      expect(screen.queryByText(/Il se remplit tout seul/)).not.toBeOnTheScreen();
    });
  });

  describe('shows where the code was sent ("Envoyé au +225 07 07 12 34 56")', () => {
    it('shows the number the API sent the code to', async () => {
      await openSmsCode();

      expect(screen.getByText('Envoyé au +225 07 07 12 34 56')).toBeOnTheScreen();
    });
  });

  describe('checks the code with the API', () => {
    it('sends the number and the 4 digits, then asks "Vous êtes…" for a new account', async () => {
      const bodies = captureBodies('post', '/auth/otp/verify', () =>
        ok({ otp_token: 'otp-token' }),
      );
      const { user, router } = await openSmsCode();

      await sendCode(user, '1234');

      expect(await screen.findByRole('header', { name: 'Vous êtes…' })).toBeOnTheScreen();
      expect(router.getPathname()).toBe('/profile');
      expect(bodies).toEqual([{ phone: AWA_PHONE, code: '1234' }]);
      expect(useAuthFlowStore.getState().otpToken).toBe('otp-token');
    });

    it.each([
      ['a wrong code', 'Invalid code'],
      ['an expired code', 'Code has expired'],
    ])('shows a simple message for %s, never the server text', async (_case, serverText) => {
      server.use(http.post(api('/auth/otp/verify'), () => fail(401, serverText)));
      const { user, router } = await openSmsCode();

      await sendCode(user, '9999');

      expect(await screen.findByRole('alert')).toBeOnTheScreen();
      expect(screen.queryByText(serverText)).not.toBeOnTheScreen();
      expect(router.getPathname()).toBe('/sms-code');
    });
  });

  describe('after "Code oublié ?", the SMS goes to the number already typed, without the number screen', () => {
    it('sends the SMS to the known number at once and shows where it went', async () => {
      useAuthFlowStore.setState({ phone: AWA_PHONE, displayName: 'Awa' });
      const bodies = captureBodies('post', '/auth/otp', () =>
        ok(makeOtp({ purpose: 'reset_pin', sent_to: AWA_PHONE })),
      );
      const user = userEvent.setup();
      const router = await renderRoutes(ROUTES, { initialUrl: '/pin' });

      await user.press(await screen.findByRole('button', { name: 'Code oublié ?' }));

      expect(await screen.findByRole('header', { name: 'Code reçu par SMS' })).toBeOnTheScreen();
      expect(screen.getByText('Envoyé au +225 07 07 12 34 56')).toBeOnTheScreen();
      expect(router.getPathname()).toBe('/sms-code');
      expect(screen.queryByRole('header', { name: 'Votre numéro' })).not.toBeOnTheScreen();
      expect(bodies).toEqual([{ phone: AWA_PHONE }]);
    });

    it('then asks for a new secret code', async () => {
      const { user, router } = await openSmsCode('reset_pin');

      await sendCode(user, '1234');

      expect(
        await screen.findByRole('header', { name: 'Choisissez votre code secret' }),
      ).toBeOnTheScreen();
      expect(router.getPathname()).toBe('/choose-pin');
    });

    it('uses the number of the account kept on the phone when the app is locked', async () => {
      useSessionStore.setState({
        status: 'locked',
        refreshToken: 'refresh-token',
        profile: { phone: AWA_PHONE, displayName: 'Awa' },
      });
      const bodies = captureBodies('post', '/auth/otp', () =>
        ok(makeOtp({ purpose: 'reset_pin', sent_to: AWA_PHONE })),
      );
      const user = userEvent.setup();
      await renderRoutes(ROUTES, { initialUrl: '/unlock' });

      await user.press(await screen.findByRole('button', { name: 'Code oublié ?' }));

      expect(await screen.findByRole('header', { name: 'Code reçu par SMS' })).toBeOnTheScreen();
      expect(bodies).toEqual([{ phone: AWA_PHONE }]);
    });
  });
});
