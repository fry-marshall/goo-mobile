import * as LocalAuthentication from 'expo-local-authentication';
import { Platform } from 'react-native';

import { SECURE_KEYS, deleteSecureItem, getSecureItem, setSecureItem } from '@/lib/secure-storage';

export type BiometryKind = 'fingerprint' | 'faceId' | 'touchId';

const { FINGERPRINT, FACIAL_RECOGNITION } = LocalAuthentication.AuthenticationType;

/** null when the phone has no enrolled biometrics. */
export async function getBiometryKind(): Promise<BiometryKind | null> {
  const [hasHardware, isEnrolled] = await Promise.all([
    LocalAuthentication.hasHardwareAsync(),
    LocalAuthentication.isEnrolledAsync(),
  ]);
  if (!hasHardware || !isEnrolled) return null;

  const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
  if (Platform.OS === 'ios') {
    if (types.includes(FACIAL_RECOGNITION)) return 'faceId';
    if (types.includes(FINGERPRINT)) return 'touchId';
    return null;
  }
  return types.includes(FINGERPRINT) ? 'fingerprint' : null;
}

/**
 * Unlocks the refresh token kept in SecureStore; the PIN is never stored.
 * The person is checked by the phone first, then the token is read: SecureStore's own
 * requireAuthentication is not used, so a new finger or face does not lose the token.
 */
export async function unlockWithBiometrics(): Promise<string | null> {
  const result = await LocalAuthentication.authenticateAsync({
    promptMessage: 'Ouvrir GoO',
    cancelLabel: 'Utiliser mon code',
    disableDeviceFallback: true,
  });
  if (!result.success) return null;
  return getSecureItem(SECURE_KEYS.refreshToken);
}

export function setBiometricsEnabled(enabled: boolean): Promise<void> {
  return enabled
    ? setSecureItem(SECURE_KEYS.biometricsEnabled, 'true')
    : deleteSecureItem(SECURE_KEYS.biometricsEnabled);
}

export async function isBiometricsEnabled(): Promise<boolean> {
  return (await getSecureItem(SECURE_KEYS.biometricsEnabled)) === 'true';
}
