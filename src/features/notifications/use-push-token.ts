import { useEffect } from 'react';
import { Platform } from 'react-native';

import { usersAddDeviceToken } from '@/api/generated/users/users';
import {
  type NotificationsOfferReason,
  useNotificationsOfferStore,
} from '@/features/notifications/notifications-offer-store';
import {
  getPushPermissionState,
  getPushToken,
  onPushTokenRefresh,
  requestPushPermission,
} from '@/features/notifications/push';
import { usePreferencesStore } from '@/features/preferences/preferences-store';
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
 * After the first rental request or the first car (spec 12), offers the screen that explains
 * notifications, once. Never at launch nor at sign-in. Already allowed: the token is sent.
 */
export async function offerNotifications(reason: NotificationsOfferReason): Promise<void> {
  const state = await getPushPermissionState().catch(() => 'blocked' as const);
  if (state === 'allowed') {
    await sendCurrentToken();
    return;
  }
  if (state === 'ask' && !usePreferencesStore.getState().notificationsIntroSeen) {
    useNotificationsOfferStore.getState().offer(reason);
  }
}

/** "Activer les notifications": the phone's prompt, then the token. */
export async function allowNotifications(): Promise<void> {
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
