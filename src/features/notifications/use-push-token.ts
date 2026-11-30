import { useEffect } from 'react';
import { Platform } from 'react-native';

import { usersAddDeviceToken } from '@/api/generated/users/users';
import {
  getPushToken,
  onPushTokenRefresh,
  requestPushPermission,
} from '@/features/notifications/push';
import { useSessionStore } from '@/features/session/session-store';

async function registerDeviceToken(token: string): Promise<void> {
  // A token not sent now is sent again at the next opening.
  await usersAddDeviceToken({ token, device_type: Platform.OS }).catch(() => undefined);
}

async function sendCurrentToken(): Promise<void> {
  const token = await getPushToken().catch(() => null);
  if (token) await registerDeviceToken(token);
}

/**
 * Asks the notification permission after the first rental request or the first car (spec 12),
 * then sends the token. Never at launch nor at sign-in.
 */
export async function askPushPermission(): Promise<void> {
  const granted = await requestPushPermission().catch(() => false);
  if (granted) await sendCurrentToken();
}

/** Sends the FCM token after sign-in and on every refresh (POST /users/devicetokens). */
export function usePushToken(): void {
  const signedIn = useSessionStore((state) => state.status === 'signedIn');

  useEffect(() => {
    if (!signedIn) return;
    void sendCurrentToken();
    return onPushTokenRefresh((token) => void registerDeviceToken(token));
  }, [signedIn]);
}
