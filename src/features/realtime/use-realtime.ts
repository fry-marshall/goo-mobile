import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import {
  getPaymentsGetOwnerPaymentsQueryKey,
  getPaymentsGetRenterPaymentsQueryKey,
} from '@/api/generated/payments/payments';
import { getRentalsFindUserRentalsQueryKey } from '@/api/generated/rentals/rentals';
import {
  connectSocket,
  disconnectSocket,
  ensureSocketConnected,
  onRealtimeEvent,
  onSocketConnect,
} from '@/api/socket';
import { onForegroundPush } from '@/features/notifications/push';
import { getAccessToken, useSessionStore } from '@/features/session/session-store';

/** A rental changed on the API: the rentals and the payments of both sides reload. */
export function invalidateRentalQueries(queryClient: QueryClient): void {
  for (const queryKey of [
    getRentalsFindUserRentalsQueryKey(),
    getPaymentsGetRenterPaymentsQueryKey(),
    getPaymentsGetOwnerPaymentsQueryKey(),
  ]) {
    void queryClient.invalidateQueries({ queryKey });
  }
}

/** A realtime event invalidates the affected queries, never edits the cache by hand. */
export function useRealtime(): void {
  const queryClient = useQueryClient();
  const accessToken = useSessionStore((state) =>
    state.status === 'signedIn' ? state.accessToken : null,
  );

  useEffect(() => {
    if (!accessToken) return;
    connectSocket(accessToken);
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') ensureSocketConnected(getAccessToken() ?? accessToken);
    });
    return () => {
      subscription.remove();
      disconnectSocket();
    };
  }, [accessToken]);

  useEffect(() => {
    const refresh = () => invalidateRentalQueries(queryClient);
    const stopSocket = onRealtimeEvent(refresh);
    // Back online: a payment or an answer may have come while the socket was down.
    const stopConnect = onSocketConnect(refresh);
    const stopPush = onForegroundPush(refresh);
    return () => {
      stopSocket();
      stopConnect();
      stopPush();
    };
  }, [queryClient]);
}
