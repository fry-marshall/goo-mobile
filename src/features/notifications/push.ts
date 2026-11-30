import type { NotificationData } from '@/features/notifications/notification-routes';
import { notImplemented } from '@/lib/not-implemented';

// The native side of push (React Native Firebase messaging and the icon badge). Everything the
// app decides about a push lives in the hooks that call these functions.

/** data of a push (contract): type, screen, rental_id, vehicle_id, and badge (F5). */
export type PushData = NotificationData & { badge?: string };

export type PushMessage = { title: string | null; body: string | null; data: PushData };

/** Asked after the first rental request or the first car, never at launch. */
export function requestPushPermission(): Promise<boolean> {
  return notImplemented('requestPushPermission');
}

export function getPushToken(): Promise<string | null> {
  return notImplemented('getPushToken');
}

export function onPushTokenRefresh(_listener: (token: string) => void): () => void {
  return notImplemented('onPushTokenRefresh');
}

/** App open (onMessage): no phone notification is shown. */
export function onForegroundPush(_listener: (message: PushMessage) => void): () => void {
  return notImplemented('onForegroundPush');
}

/** App in the background, notification touched (onNotificationOpenedApp). */
export function onPushOpened(_listener: (message: PushMessage) => void): () => void {
  return notImplemented('onPushOpened');
}

/** App killed, opened by touching a notification (getInitialNotification). */
export function getInitialPush(): Promise<PushMessage | null> {
  return notImplemented('getInitialPush');
}

/** The number on the app icon. */
export function setIconBadge(_count: number): Promise<void> {
  return notImplemented('setIconBadge');
}
