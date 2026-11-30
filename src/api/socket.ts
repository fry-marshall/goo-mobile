import { notImplemented } from '@/lib/not-implemented';

export type RealtimeEvent = { type: string; rental_id?: string; vehicle_id?: string };

export function connectSocket(_accessToken: string): void {
  notImplemented('connectSocket');
}

export function disconnectSocket(): void {
  notImplemented('disconnectSocket');
}

export function onRealtimeEvent(_handler: (event: RealtimeEvent) => void): () => void {
  return notImplemented('onRealtimeEvent');
}
