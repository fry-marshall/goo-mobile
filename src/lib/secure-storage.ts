import * as SecureStore from 'expo-secure-store';

// Session secrets live in the keychain / keystore only (never AsyncStorage).
export const SECURE_KEYS = {
  refreshToken: 'goo.refresh-token',
  accessToken: 'goo.access-token',
  phone: 'goo.phone',
  displayName: 'goo.display-name',
  biometricsEnabled: 'goo.biometrics-enabled',
} as const;

export type SecureKey = (typeof SECURE_KEYS)[keyof typeof SECURE_KEYS];

export function getSecureItem(key: SecureKey): Promise<string | null> {
  return SecureStore.getItemAsync(key);
}

export function setSecureItem(key: SecureKey, value: string): Promise<void> {
  return SecureStore.setItemAsync(key, value);
}

export function deleteSecureItem(key: SecureKey): Promise<void> {
  return SecureStore.deleteItemAsync(key);
}

export async function clearSecureItems(): Promise<void> {
  await Promise.all(Object.values(SECURE_KEYS).map((key) => SecureStore.deleteItemAsync(key)));
}
