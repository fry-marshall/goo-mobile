import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { authLogout } from '@/api/generated/auth/auth';
import { disconnectSocket } from '@/api/socket';
import { getPushToken } from '@/features/notifications/push';
import { useSessionStore } from '@/features/session/session-store';

export type SignOut = { signOut: () => Promise<void>; isPending: boolean };

async function unregisterDevice(accessToken: string | null): Promise<void> {
  const deviceToken = await getPushToken().catch(() => null);
  // Without a push token, the API has no device to remove (device_token is required).
  if (!deviceToken) return;
  // Sent while the access token is still there: the API needs it to know whose device it is.
  const headers = accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined;
  await authLogout({ device_token: deviceToken }, { headers }).catch(() => undefined);
}

function stopRealtime(): void {
  try {
    disconnectSocket();
  } catch {
    // Realtime may not be connected (or not built yet, MOB-15): signing out goes on.
  }
}

/** Clears token, PIN and biometrics, removes the push token (POST /auth/logout), stops realtime. */
export function useSignOut(): SignOut {
  const queryClient = useQueryClient();
  const [isPending, setIsPending] = useState(false);

  async function signOut() {
    if (isPending) return;
    setIsPending(true);
    try {
      await unregisterDevice(useSessionStore.getState().accessToken);
      stopRealtime();
      await useSessionStore.getState().clear();
      queryClient.clear();
    } finally {
      setIsPending(false);
    }
  }

  return { signOut, isPending };
}
