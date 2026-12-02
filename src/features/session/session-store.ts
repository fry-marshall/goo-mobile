import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

import type { AuthTokensResponseDto } from '@/api/generated/model';
import { identify } from '@/features/monitoring/monitoring';
import { closeOverlays } from '@/features/session/close-overlays';
import {
  SECURE_KEYS,
  clearSecureItems,
  deleteSecureItem,
  getSecureItem,
  setSecureItem,
} from '@/lib/secure-storage';

// signedOut: no account on the phone. locked: a refresh token is kept, the PIN or biometrics
// unlock it ("Bonjour Awa"). signedIn: tokens in memory.
export type SessionStatus = 'hydrating' | 'signedOut' | 'locked' | 'signedIn';

export type SessionProfile = { phone: string; displayName: string | null };

type SessionState = {
  status: SessionStatus;
  accessToken: string | null;
  refreshToken: string | null;
  profile: SessionProfile | null;
  hydrate: () => Promise<void>;
  signIn: (tokens: AuthTokensResponseDto, profile: SessionProfile) => Promise<void>;
  lock: () => void;
  clear: () => Promise<void>;
};

export const useSessionStore = create<SessionState>((set) => ({
  status: 'hydrating',
  accessToken: null,
  refreshToken: null,
  profile: null,

  hydrate: async () => {
    await forgetSessionOfRemovedApp();
    const [refreshToken, phone, displayName] = await Promise.all([
      getSecureItem(SECURE_KEYS.refreshToken),
      getSecureItem(SECURE_KEYS.phone),
      getSecureItem(SECURE_KEYS.displayName),
    ]);
    set(
      refreshToken && phone
        ? { status: 'locked', refreshToken, profile: { phone, displayName } }
        : { status: 'signedOut', refreshToken: null, profile: null },
    );
  },

  signIn: async (tokens, profile) => {
    await Promise.all([
      setSecureItem(SECURE_KEYS.refreshToken, tokens.refresh_token),
      setSecureItem(SECURE_KEYS.phone, profile.phone),
      profile.displayName ? setSecureItem(SECURE_KEYS.displayName, profile.displayName) : null,
    ]);
    set({
      status: 'signedIn',
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      profile,
    });
  },

  // The access token is dropped; the saved account stays, so the PIN screen can unlock it.
  lock: () => {
    closeOverlays();
    set((state) =>
      state.refreshToken && state.profile
        ? { status: 'locked', accessToken: null }
        : { status: 'signedOut', accessToken: null, refreshToken: null, profile: null },
    );
    void deleteSecureItem(SECURE_KEYS.accessToken).catch(() => undefined);
  },

  clear: async () => {
    closeOverlays();
    identify(null);
    await clearSecureItems();
    set({ status: 'signedOut', accessToken: null, refreshToken: null, profile: null });
  },
}));

const INSTALLED_KEY = 'goo.installed';

/**
 * The iOS keychain survives removing the app, AsyncStorage does not: on the first opening
 * after an install, a session left in the keychain belongs to the removed app and is forgotten.
 */
async function forgetSessionOfRemovedApp(): Promise<void> {
  const installed = await AsyncStorage.getItem(INSTALLED_KEY).catch(() => 'unknown');
  if (installed) return;
  await clearSecureItems().catch(() => undefined);
  await AsyncStorage.setItem(INSTALLED_KEY, '1').catch(() => undefined);
}

export function getAccessToken(): string | null {
  return useSessionStore.getState().accessToken;
}

export function signInHref(returnTo: string): string {
  return `/phone?returnTo=${encodeURIComponent(returnTo)}`;
}
