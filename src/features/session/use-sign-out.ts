import { notImplemented } from '@/lib/not-implemented';

export type SignOut = { signOut: () => Promise<void>; isPending: boolean };

/** Clears token, PIN and biometrics, removes the push token (POST /auth/logout), stops realtime. */
export function useSignOut(): SignOut {
  return notImplemented('useSignOut');
}
