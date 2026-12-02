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
import { makeOtp, makePhoneStatus, makeTokens } from '@/test/factories/user';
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

/** Types the number with the phone keyboard, then « Suivant ». */
async function typePhone(user: User, digits: string) {
  await user.type(screen.getByLabelText('Numéro de téléphone'), digits);
  await user.press(screen.getByRole('button', { name: 'Suivant' }));
}

/** Types digits on the keypad of the app (secret code screens). */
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

async function openPhone(initialUrl = '/phone') {
  const user = userEvent.setup();
  const router = await renderRoutes(ROUTES, { initialUrl });
  await screen.findByRole('button', { name: /Choisir le pays/ });
  return { user, router };
}

async function chooseCountry(user: User, name: RegExp) {
  await user.press(screen.getByRole('button', { name: /Choisir le pays/ }));
  await screen.findByRole('header', { name: 'Votre pays' });
  await user.press(screen.getByRole('button', { name }));
}

describe('3. Sign in, create an account — PhoneScreen', () => {
  describe("selects Côte d'Ivoire (+225) by default and offers France (+33)", () => {
    it("starts with Côte d'Ivoire, +225", async () => {
      await openPhone();

      expect(screen.getByRole('header', { name: 'Votre numéro' })).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: /Choisir le pays/ })).toHaveTextContent(/\+225/);
    });

    it('offers France, +33, in the list of countries', async () => {
      const { user } = await openPhone();

      await user.press(screen.getByRole('button', { name: /Choisir le pays/ }));

      expect(await screen.findByRole('button', { name: /Côte d'Ivoire/ })).toBeOnTheScreen();
      await user.press(screen.getByRole('button', { name: /France/ }));

      expect(await screen.findByRole('button', { name: /Choisir le pays/ })).toHaveTextContent(
        /\+33/,
      );
    });
  });

  describe('clears the typed number when the country changes', () => {
    it('sends only the digits typed after the change of country', async () => {
      const bodies = captureBodies('post', '/auth/phone-status', () => ok(makePhoneStatus()));
      const { user } = await openPhone();
      await user.type(screen.getByLabelText('Numéro de téléphone'), '0707');

      await chooseCountry(user, /France/);
      await typePhone(user, '612345678');

      expect(await screen.findByText(/Bonjour Awa/)).toBeOnTheScreen();
      expect(bodies).toEqual([{ phone: '+33612345678' }]);
    });
  });

  describe("expects 10 digits in Côte d'Ivoire and 9 in France, with the phone keyboard", () => {
    it('opens the phone keyboard on the number field at once', async () => {
      await openPhone();

      const field = screen.getByLabelText('Numéro de téléphone');
      expect(field).toHaveProp('autoFocus', true);
      expect(field).toHaveProp('keyboardType', 'phone-pad');
    });

    it('keeps « Suivant » off before the 10th digit of an Ivorian number, then sends it as +225', async () => {
      const bodies = captureBodies('post', '/auth/phone-status', () => ok(makePhoneStatus()));
      const { user } = await openPhone();
      const field = screen.getByLabelText('Numéro de téléphone');

      await user.type(field, '070712345');
      expect(screen.getByRole('button', { name: 'Suivant' })).toBeDisabled();
      expect(requestsTo(requests, 'POST', '/auth/phone-status')).toEqual([]);

      await user.type(field, '6');
      await user.press(screen.getByRole('button', { name: 'Suivant' }));

      expect(await screen.findByText(/Bonjour Awa/)).toBeOnTheScreen();
      expect(bodies).toEqual([{ phone: '+2250707123456' }]);
    });

    it('sends a French number after its 9th digit', async () => {
      const bodies = captureBodies('post', '/auth/phone-status', () => ok(makePhoneStatus()));
      const { user } = await openPhone();
      await chooseCountry(user, /France/);

      await typePhone(user, '612345678');

      expect(await screen.findByText(/Bonjour Awa/)).toBeOnTheScreen();
      expect(bodies).toEqual([{ phone: '+33612345678' }]);
    });

    it('keeps only the national digits of a pasted number', async () => {
      const bodies = captureBodies('post', '/auth/phone-status', () => ok(makePhoneStatus()));
      const { user } = await openPhone();

      await user.paste(screen.getByLabelText('Numéro de téléphone'), '+225 07 07 12 34 56');
      await user.press(screen.getByRole('button', { name: 'Suivant' }));

      expect(await screen.findByText(/Bonjour Awa/)).toBeOnTheScreen();
      expect(bodies).toEqual([{ phone: '+2250707123456' }]);
    });
  });

  describe('sends no SMS for a number that has an account and leads to "Bonjour Awa"', () => {
    it('asks for the secret code of the account, without any SMS', async () => {
      server.use(
        http.post(api('/auth/phone-status'), () =>
          ok(makePhoneStatus({ exists: true, display_name: 'Awa' })),
        ),
      );
      const { user, router } = await openPhone();

      await typePhone(user, '0707123456');

      expect(await screen.findByText('Bonjour Awa')).toBeOnTheScreen();
      expect(screen.getByText(/Entrez votre code secret pour ouvrir GoO/)).toBeOnTheScreen();
      expect(router.getPathname()).toBe('/pin');
      expect(requestsTo(requests, 'POST', '/auth/otp')).toEqual([]);
    });
  });

  describe('sends the SMS for a new number', () => {
    it('sends the code by SMS and opens "Code reçu par SMS"', async () => {
      server.use(
        http.post(api('/auth/phone-status'), () =>
          ok(makePhoneStatus({ exists: false, display_name: null })),
        ),
      );
      const bodies = captureBodies('post', '/auth/otp', () => ok(makeOtp()));
      const { user, router } = await openPhone();

      await typePhone(user, '0707123456');

      expect(await screen.findByRole('header', { name: 'Code reçu par SMS' })).toBeOnTheScreen();
      expect(router.getPathname()).toBe('/sms-code');
      expect(bodies).toEqual([{ phone: '+2250707123456' }]);
    });
  });

  describe('creates an account and signs in with a French number like with an Ivorian one', () => {
    it('sends the SMS to a new French number', async () => {
      server.use(
        http.post(api('/auth/phone-status'), () =>
          ok(makePhoneStatus({ exists: false, display_name: null })),
        ),
      );
      const bodies = captureBodies('post', '/auth/otp', () =>
        ok(makeOtp({ sent_to: '+33612345678' })),
      );
      const { user } = await openPhone();
      await chooseCountry(user, /France/);

      await typePhone(user, '612345678');

      expect(await screen.findByRole('header', { name: 'Code reçu par SMS' })).toBeOnTheScreen();
      expect(bodies).toEqual([{ phone: '+33612345678' }]);
    });

    it('signs in a French account with its secret code', async () => {
      const bodies = captureBodies('post', '/auth/signin', () => ok(makeTokens()));
      const { user } = await openPhone();
      await chooseCountry(user, /France/);
      await typePhone(user, '612345678');
      await screen.findByText('Bonjour Awa');

      await pressDigits(user, '4825');

      expect(await screen.findByText('Accueil')).toBeOnTheScreen();
      expect(bodies).toEqual([{ phone: '+33612345678', pin: '4825' }]);
      expect(useSessionStore.getState().status).toBe('signedIn');
    });
  });

  describe('comes back to where the user was after sign-in (returnTo), for example the car page after "Demander"', () => {
    it('comes back to the car page after the secret code', async () => {
      const { user, router } = await openPhone('/phone?returnTo=%2Fcars%2Fvehicle-corolla');
      await typePhone(user, '0707123456');
      await screen.findByText('Bonjour Awa');

      await pressDigits(user, '4825');

      expect(await screen.findByText('Fiche voiture')).toBeOnTheScreen();
      expect(router.getPathname()).toBe('/cars/vehicle-corolla');
    });

    it('comes back to the car page after a new account', async () => {
      server.use(
        http.post(api('/auth/phone-status'), () =>
          ok(makePhoneStatus({ exists: false, display_name: null })),
        ),
      );
      const { user, router } = await openPhone('/phone?returnTo=%2Fcars%2Fvehicle-corolla');
      await typePhone(user, '0707123456');
      await screen.findByRole('header', { name: 'Code reçu par SMS' });
      await user.type(screen.getByLabelText('Code reçu par SMS'), '1234');
      await user.press(screen.getByRole('button', { name: 'Continuer' }));
      await screen.findByRole('header', { name: 'Vous êtes…' });
      await user.press(screen.getByRole('button', { name: 'Un particulier' }));
      await user.type(screen.getByLabelText('Votre prénom'), 'Awa');
      await user.type(screen.getByLabelText('Votre nom'), 'Koné');
      await user.press(screen.getByRole('button', { name: 'Continuer' }));
      await screen.findByRole('header', { name: 'Choisissez votre code secret' });
      await pressDigits(user, '4825');
      await screen.findByRole('header', { name: 'Retapez votre code secret' });

      await pressDigits(user, '4825');

      expect(await screen.findByText('Fiche voiture')).toBeOnTheScreen();
      expect(router.getPathname()).toBe('/cars/vehicle-corolla');
      expect(useSessionStore.getState().status).toBe('signedIn');
    });
  });
});
