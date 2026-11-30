import { notImplemented } from '@/lib/not-implemented';

/** Payload of the socket event rental_notification (goo-api NotificationData). */
export type RealtimeEvent = {
  type: string;
  title?: string;
  body?: string;
  data?: { rental_id?: string; vehicle_id?: string; screen?: string };
  badge?: number;
};

export function connectSocket(_accessToken: string): void {
  notImplemented('connectSocket');
}

export function disconnectSocket(): void {
  notImplemented('disconnectSocket');
}

export function onRealtimeEvent(_handler: (event: RealtimeEvent) => void): () => void {
  return notImplemented('onRealtimeEvent');
}
