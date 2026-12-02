import { io, type Socket } from 'socket.io-client';

import { apiBaseUrl } from '@/api/fetcher';

/** Payload of the socket event rental_notification (goo-api NotificationData). */
export type RealtimeEvent = {
  type: string;
  title?: string;
  body?: string;
  data?: { rental_id?: string; vehicle_id?: string; screen?: string };
  badge?: number;
};

// The gateway (goo-api notifications.gateway.ts) sends it to the private room of the user.
const RENTAL_EVENT = 'rental_notification';

let socket: Socket | null = null;
const handlers = new Set<(event: RealtimeEvent) => void>();
const connectHandlers = new Set<() => void>();

function isRealtimeEvent(payload: unknown): payload is RealtimeEvent {
  return (
    typeof payload === 'object' &&
    payload !== null &&
    typeof (payload as { type?: unknown }).type === 'string'
  );
}

// Every (re)connection: what happened while the socket was down was never received.
function connected(): void {
  connectHandlers.forEach((handler) => handler());
}

function dispatch(payload: unknown): void {
  if (!isRealtimeEvent(payload)) return;
  handlers.forEach((handler) => handler(payload));
}

/** Joins the private room of the user: the gateway reads the token in handshake.auth.token. */
export function connectSocket(accessToken: string): void {
  disconnectSocket();
  // The gateway listens on the root namespace of the API host, not under its path prefix.
  socket = io(new URL(apiBaseUrl()).origin, {
    auth: { token: accessToken },
    transports: ['websocket'],
  });
  socket.on(RENTAL_EVENT, dispatch);
  socket.on('connect', connected);
}

/**
 * iOS cuts the socket in the background; socket.io comes back by itself, except when the
 * gateway closed it (a token that expired meanwhile). Back in the app, it reconnects then.
 */
export function ensureSocketConnected(accessToken: string): void {
  if (socket?.connected) return;
  connectSocket(accessToken);
}

export function disconnectSocket(): void {
  if (!socket) return;
  socket.off(RENTAL_EVENT, dispatch);
  socket.off('connect', connected);
  socket.disconnect();
  socket = null;
}

export function onRealtimeEvent(handler: (event: RealtimeEvent) => void): () => void {
  handlers.add(handler);
  return () => {
    handlers.delete(handler);
  };
}

export function onSocketConnect(handler: () => void): () => void {
  connectHandlers.add(handler);
  return () => {
    connectHandlers.delete(handler);
  };
}
