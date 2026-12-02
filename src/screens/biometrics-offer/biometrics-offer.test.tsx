import { screen, userEvent } from '@testing-library/react-native';
import { Platform } from 'react-native';

import ChoosePinRoute from '@/app/(auth)/choose-pin';
import PhoneRoute from '@/app/(auth)/phone';
import PinRoute from '@/app/(auth)/pin';
import ProfileRoute from '@/app/(auth)/profile';
import SmsCodeRoute from '@/app/(auth)/sms-code';
import BiometricsRoute from '@/app/(private)/biometrics';
import UnlockRoute from '@/app/unlock';
import { useAuthFlowStore } from '@/features/auth/auth-flow-store';
import { usePreferencesStore } from '@/features/preferences/preferences-store';
import { SECURE_KEYS } from '@/lib/secure-storage';
import { renderRoutes, setSignedOut } from '@/test/routes';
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

type LocalAuthenticationMock = {
  hasHardwareAsync: jest.Mock;
  isEnrolledAsync: jest.Mock;
  supportedAuthenticationTypesAsync: jest.Mock;
  authenticateAsync: jest.Mock;
};

// Fingerprint, Face ID and Touch ID of the phone (expo-local-authentication, not installed yet).
jest.mock(
  'expo-local-authentication',
  () => ({
    AuthenticationType: { FINGERPRINT: 1, FACIAL_RECOGNITION: 2, IRIS: 3 },
    hasHardwareAsync: jest.fn(async () => true),
    isEnrolledAsync: jest.fn(async () => true),
    supportedAuthenticationTypesAsync: jest.fn(async () => [1]),
    authenticateAsync: jest.fn(async () => ({ success: true })),
  }),
  { virtual: true },
);

const LocalAuthentication = jest.requireMock<LocalAuthenticationMock>('expo-local-authentication');

const realBiometrics = jest.requireActual<typeof import('@/features/auth/biometrics')>(
  '@/features/auth/biometrics',
);

async function openOffer() {
  const user = userEvent.setup();
  const router = await renderRoutes(ROUTES, { initialUrl: '/biometrics' });
  return { user, router };
}

describe('3. Sign in, create an account — BiometricsOfferScreen', () => {
  describe('is offered only when the phone supports it, with "Plus tard"', () => {
    it('offers the fingerprint with "Oui, utiliser mon empreinte" and "Plus tard"', async () => {
      Biometrics.getBiometryKind.mockResolvedValue('fingerprint');
      await openOffer();

      expect(
        await screen.findByRole('header', { name: 'Ouvrir avec votre doigt ?' }),
      ).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Oui, utiliser mon empreinte' })).toBeOnTheScreen();
      expect(screen.getByRole('button', { name: 'Plus tard' })).toBeOnTheScreen();
    });

    it('turns the biometrics on with "Oui", then opens GoO', async () => {
      Biometrics.getBiometryKind.mockResolvedValue('fingerprint');
      const { user, router } = await openOffer();

      await user.press(await screen.findByRole('button', { name: 'Oui, utiliser mon empreinte' }));

      expect(await screen.findByText('Accueil')).toBeOnTheScreen();
      expect(Biometrics.setBiometricsEnabled).toHaveBeenCalledWith(true);
      expect(router.getPathname()).toBe('/');
    });

    it('"Plus tard" opens GoO without turning the biometrics on, and does not ask again', async () => {
      Biometrics.getBiometryKind.mockResolvedValue('fingerprint');
      const { user, router } = await openOffer();

      await user.press(await screen.findByRole('button', { name: 'Plus tard' }));

      expect(await screen.findByText('Accueil')).toBeOnTheScreen();
      expect(router.getPathname()).toBe('/');
      expect(Biometrics.setBiometricsEnabled).not.toHaveBeenCalledWith(true);
      expect(usePreferencesStore.getState().biometricsOffered).toBe(true);
    });

    it('is not offered when the phone has no biometrics', async () => {
      Biometrics.getBiometryKind.mockResolvedValue(null);
      const { router } = await openOffer();

      expect(await screen.findByText('Accueil')).toBeOnTheScreen();
      expect(router.getPathname()).toBe('/');
      expect(screen.queryByRole('button', { name: 'Plus tard' })).not.toBeOnTheScreen();
    });
  });

  describe('talks about the fingerprint on Android, and Face ID or Touch ID on iPhone depending on the phone', () => {
    it('talks about the fingerprint', async () => {
      Biometrics.getBiometryKind.mockResolvedValue('fingerprint');
      await openOffer();

      expect(
        await screen.findByRole('header', { name: 'Ouvrir avec votre doigt ?' }),
      ).toBeOnTheScreen();
      expect(screen.getAllByText(/empreinte/).length).toBeGreaterThan(0);
      expect(screen.queryByText(/Face ID|Touch ID/)).not.toBeOnTheScreen();
    });

    it('talks about Face ID on an iPhone with Face ID', async () => {
      Biometrics.getBiometryKind.mockResolvedValue('faceId');
      await openOffer();

      expect(
        await screen.findByRole('header', { name: 'Ouvrir avec votre visage ?' }),
      ).toBeOnTheScreen();
      expect(screen.getAllByText(/Face ID/).length).toBeGreaterThan(0);
      expect(screen.queryByText(/Touch ID|empreinte/)).not.toBeOnTheScreen();
    });

    it('talks about Touch ID on an iPhone with Touch ID', async () => {
      Biometrics.getBiometryKind.mockResolvedValue('touchId');
      await openOffer();

      expect((await screen.findAllByText(/Touch ID/)).length).toBeGreaterThan(0);
      expect(screen.queryByText(/Face ID/)).not.toBeOnTheScreen();
    });
  });

  describe('knows the biometrics of the phone', () => {
    afterEach(() => {
      jest.restoreAllMocks();
      LocalAuthentication.hasHardwareAsync.mockResolvedValue(true);
      LocalAuthentication.isEnrolledAsync.mockResolvedValue(true);
      LocalAuthentication.supportedAuthenticationTypesAsync.mockResolvedValue([1]);
      LocalAuthentication.authenticateAsync.mockResolvedValue({ success: true });
    });

    it('finds nothing without the hardware, or without an enrolled finger or face', async () => {
      LocalAuthentication.hasHardwareAsync.mockResolvedValue(false);
      expect(await realBiometrics.getBiometryKind()).toBeNull();

      LocalAuthentication.hasHardwareAsync.mockResolvedValue(true);
      LocalAuthentication.isEnrolledAsync.mockResolvedValue(false);
      expect(await realBiometrics.getBiometryKind()).toBeNull();
    });

    it('finds the fingerprint on Android', async () => {
      jest.replaceProperty(Platform, 'OS', 'android');
      LocalAuthentication.supportedAuthenticationTypesAsync.mockResolvedValue([1]);

      expect(await realBiometrics.getBiometryKind()).toBe('fingerprint');
    });

    it('finds Face ID or Touch ID on an iPhone', async () => {
      jest.replaceProperty(Platform, 'OS', 'ios');
      LocalAuthentication.supportedAuthenticationTypesAsync.mockResolvedValue([2]);
      expect(await realBiometrics.getBiometryKind()).toBe('faceId');

      LocalAuthentication.supportedAuthenticationTypesAsync.mockResolvedValue([1]);
      expect(await realBiometrics.getBiometryKind()).toBe('touchId');
    });

    it('remembers that the biometrics are on, in SecureStore', async () => {
      await realBiometrics.setBiometricsEnabled(true);
      expect(await realBiometrics.isBiometricsEnabled()).toBe(true);

      await realBiometrics.setBiometricsEnabled(false);
      expect(await realBiometrics.isBiometricsEnabled()).toBe(false);
    });
  });

  describe('only unlocks the token kept in SecureStore', () => {
    afterEach(() => {
      LocalAuthentication.authenticateAsync.mockResolvedValue({ success: true });
    });

    it('gives the refresh token kept on the phone once the finger or face is recognised', async () => {
      SecureStore.values.set(SECURE_KEYS.refreshToken, 'refresh-token');
      LocalAuthentication.authenticateAsync.mockResolvedValue({ success: true });

      expect(await realBiometrics.unlockWithBiometrics()).toBe('refresh-token');
      expect(LocalAuthentication.authenticateAsync).toHaveBeenCalled();
    });

    it('gives nothing when the finger or face is not recognised', async () => {
      SecureStore.values.set(SECURE_KEYS.refreshToken, 'refresh-token');
      LocalAuthentication.authenticateAsync.mockResolvedValue({
        success: false,
        error: 'user_cancel',
      });

      expect(await realBiometrics.unlockWithBiometrics()).toBeNull();
    });

    it('gives nothing when no token is kept on the phone', async () => {
      LocalAuthentication.authenticateAsync.mockResolvedValue({ success: true });

      expect(await realBiometrics.unlockWithBiometrics()).toBeNull();
    });

    it('keeps no secret code on the phone', async () => {
      await realBiometrics.setBiometricsEnabled(true);

      expect(storedSecrets().every((value) => !/^\d{4}$/.test(value))).toBe(true);
      expect([...SecureStore.values.keys()]).not.toContain('pin');
    });
  });
});
