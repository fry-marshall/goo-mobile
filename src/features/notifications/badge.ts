import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { useRentalsFindUserRentals } from '@/api/generated/rentals/rentals';
import { rentalsRoundCount } from '@/features/home/rentals-round-count';
import { onForegroundPush, setIconBadge } from '@/features/notifications/push';
import { invalidateRentalQueries } from '@/features/realtime/use-realtime';
import { useSessionStore } from '@/features/session/session-store';

function showBadge(count: number): void {
  void setIconBadge(count).catch(() => undefined);
}

/** data.badge of a push, when it carries a number. */
function pushBadge(value: string | undefined): number | null {
  if (value === undefined) return null;
  const count = Number(value);
  return Number.isInteger(count) && count >= 0 ? count : null;
}

/**
 * Puts the number of the API on the app icon: the summary of GET /rentals/me, and data.badge of
 * a push (BADGE_UPDATE from another phone). Never a +1 or −1 made here (F5, D-020, D-021).
 */
export function useAppBadge(): void {
  const queryClient = useQueryClient();
  const status = useSessionStore((state) => state.status);
  const signedIn = status === 'signedIn';
  const { data } = useRentalsFindUserRentals({ query: { enabled: signedIn } });
  const count = data ? rentalsRoundCount(data.summary) : null;

  useEffect(() => {
    if (signedIn && count !== null) showBadge(count);
  }, [signedIn, count]);

  useEffect(() => {
    if (status === 'signedOut') showBadge(0);
  }, [status]);

  useEffect(
    () =>
      onForegroundPush((message) => {
        const badge = pushBadge(message.data.badge);
        if (badge !== null) showBadge(badge);
        // The action was done on another phone: the Locations round follows the API too.
        if (message.data.type === 'BADGE_UPDATE') invalidateRentalQueries(queryClient);
      }),
    [queryClient],
  );
}
