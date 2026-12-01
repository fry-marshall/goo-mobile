import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import {
  getPaymentsGetOwnerPaymentsQueryKey,
  getPaymentsGetRenterPaymentsQueryKey,
} from '@/api/generated/payments/payments';
import { getRentalsFindUserRentalsQueryKey } from '@/api/generated/rentals/rentals';
import { connectSocket, disconnectSocket, onRealtimeEvent } from '@/api/socket';
import { onForegroundPush } from '@/features/notifications/push';
import { useSessionStore } from '@/features/session/session-store';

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
    return () => disconnectSocket();
  }, [accessToken]);

  useEffect(() => {
    const refresh = () => invalidateRentalQueries(queryClient);
    const stopSocket = onRealtimeEvent(refresh);
    const stopPush = onForegroundPush(refresh);
    return () => {
      stopSocket();
      stopPush();
    };
  }, [queryClient]);
}
