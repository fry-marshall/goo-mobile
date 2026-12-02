import AsyncStorage from '@react-native-async-storage/async-storage';

import { useSessionStore } from '@/features/session/session-store';
import { SECURE_KEYS } from '@/lib/secure-storage';

const mockValues = new Map<string, string>();

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async (key: string) => mockValues.get(key) ?? null),
  setItemAsync: jest.fn(async (key: string, value: string) => {
    mockValues.set(key, value);
  }),
  deleteItemAsync: jest.fn(async (key: string) => {
    mockValues.delete(key);
  }),
}));

function keepSessionInKeychain() {
  mockValues.set(SECURE_KEYS.refreshToken, 'refresh-token');
  mockValues.set(SECURE_KEYS.phone, '+2250707123456');
  mockValues.set(SECURE_KEYS.displayName, 'Awa');
}

beforeEach(async () => {
  mockValues.clear();
  await AsyncStorage.clear();
  useSessionStore.setState({ status: 'hydrating', profile: null, refreshToken: null });
});

describe('3. Sign in — the session kept on the phone', () => {
  it('opens locked on "Bonjour Awa" when the app was already opened on this phone', async () => {
    await AsyncStorage.setItem('goo.installed', '1');
    keepSessionInKeychain();

    await useSessionStore.getState().hydrate();

    expect(useSessionStore.getState().status).toBe('locked');
    expect(useSessionStore.getState().profile).toEqual({
      phone: '+2250707123456',
      displayName: 'Awa',
    });
  });

  it('forgets a session left in the keychain by a removed app (iOS keeps it)', async () => {
    keepSessionInKeychain();

    await useSessionStore.getState().hydrate();

    expect(useSessionStore.getState().status).toBe('signedOut');
    expect(mockValues.size).toBe(0);
  });
});
