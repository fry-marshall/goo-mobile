import { notImplemented } from '@/lib/not-implemented';

export type BiometryKind = 'fingerprint' | 'faceId' | 'touchId';

/** null when the phone has no enrolled biometrics. */
export function getBiometryKind(): Promise<BiometryKind | null> {
  return notImplemented('getBiometryKind');
}

/** Unlocks the refresh token kept in SecureStore; the PIN is never stored. */
export function unlockWithBiometrics(): Promise<string | null> {
  return notImplemented('unlockWithBiometrics');
}

export function setBiometricsEnabled(_enabled: boolean): Promise<void> {
  return notImplemented('setBiometricsEnabled');
}

export function isBiometricsEnabled(): Promise<boolean> {
  return notImplemented('isBiometricsEnabled');
}
