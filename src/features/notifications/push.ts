import {
  AuthorizationStatus,
  getInitialNotification,
  getMessaging,
  getToken,
  hasPermission,
  onMessage,
  onNotificationOpenedApp,
  onTokenRefresh,
  requestPermission,
} from '@react-native-firebase/messaging';
import { setBadgeCountAsync } from 'expo-notifications';
import { PermissionsAndroid, Platform } from 'react-native';

import type {
  NotificationData,
  NotificationScreen,
} from '@/features/notifications/notification-routes';

// The native side of push (React Native Firebase messaging and the icon badge). Everything the
// app decides about a push lives in the hooks that call these functions.

/** data of a push (contract): type, screen, rental_id, vehicle_id, and badge (F5). */
export type PushData = NotificationData & { badge?: string };

export type PushMessage = { title: string | null; body: string | null; data: PushData };

type RemoteMessage = Parameters<Parameters<typeof onMessage>[1]>[0];

const SCREENS: readonly string[] = ['rental', 'requests', 'vehicle'] satisfies NotificationScreen[];

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value !== '' ? value : undefined;
}

function toPushMessage(message: RemoteMessage): PushMessage {
  const data = message.data ?? {};
  const screen = text(data.screen);
  return {
    title: message.notification?.title ?? null,
    body: message.notification?.body ?? null,
    data: {
      type: text(data.type),
      screen: screen && SCREENS.includes(screen) ? (screen as NotificationScreen) : undefined,
      rental_id: text(data.rental_id),
      vehicle_id: text(data.vehicle_id),
      badge: text(data.badge),
    },
  };
}

function isAllowed(status: number): boolean {
  return status === AuthorizationStatus.AUTHORIZED || status === AuthorizationStatus.PROVISIONAL;
}

export type PushPermissionState = 'allowed' | 'ask' | 'blocked';

/** Where the permission stands, without a prompt: 'ask' when the phone can still show it. */
export async function getPushPermissionState(): Promise<PushPermissionState> {
  if (Platform.OS === 'android') {
    if (Number(Platform.Version) < 33) return 'allowed';
    const granted = await PermissionsAndroid.check(
      PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
    );
    // Android shows its prompt again after one refusal; after that it answers at once.
    return granted ? 'allowed' : 'ask';
  }
  const status = await hasPermission(getMessaging());
  if (isAllowed(status)) return 'allowed';
  return status === AuthorizationStatus.NOT_DETERMINED ? 'ask' : 'blocked';
}

/** The phone's prompt, opened from the notifications screen only. */
export async function requestPushPermission(): Promise<boolean> {
  // Android 13+ asks through POST_NOTIFICATIONS; Firebase does not show that prompt itself.
  if (Platform.OS === 'android' && Number(Platform.Version) >= 33) {
    const result = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
    );
    return result === PermissionsAndroid.RESULTS.GRANTED;
  }
  return isAllowed(await requestPermission(getMessaging()));
}

/** The FCM token, only once notifications are allowed (no prompt here). */
export async function getPushToken(): Promise<string | null> {
  const messaging = getMessaging();
  if (!isAllowed(await hasPermission(messaging))) return null;
  return (await getToken(messaging)) || null;
}

export function onPushTokenRefresh(listener: (token: string) => void): () => void {
  return onTokenRefresh(getMessaging(), listener);
}

/** App open (onMessage): no phone notification is shown. */
export function onForegroundPush(listener: (message: PushMessage) => void): () => void {
  return onMessage(getMessaging(), (message) => listener(toPushMessage(message)));
}

/** App in the background, notification touched (onNotificationOpenedApp). */
export function onPushOpened(listener: (message: PushMessage) => void): () => void {
  return onNotificationOpenedApp(getMessaging(), (message) => listener(toPushMessage(message)));
}

/** App killed, opened by touching a notification (getInitialNotification). */
export async function getInitialPush(): Promise<PushMessage | null> {
  const message = await getInitialNotification(getMessaging());
  return message ? toPushMessage(message) : null;
}

/** The number on the app icon. */
export async function setIconBadge(count: number): Promise<void> {
  await setBadgeCountAsync(count);
}
