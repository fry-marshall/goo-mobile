import { useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';

import { useRentalsFindUserRentals } from '@/api/generated/rentals/rentals';
import { useNavigationReady } from '@/features/notifications/use-navigation-ready';
import { useSessionStore } from '@/features/session/session-store';

/** Opens the reminder window once at opening when something is to pay or to answer. */
export function usePendingReminder(): void {
  const router = useRouter();
  const signedIn = useSessionStore((state) => state.status === 'signedIn');
  const navigationReady = useNavigationReady();
  const { data } = useRentalsFindUserRentals({ query: { enabled: signedIn } });
  const checked = useRef(false);

  useEffect(() => {
    if (checked.current || !signedIn || !navigationReady || !data) return;
    // Only the first answer counts: a reload later never recalls it again.
    checked.current = true;
    const { to_pay: toPay, to_answer: toAnswer } = data.summary;
    if (toPay.count > 0 || toAnswer.count > 0) router.push('/reminder');
  }, [signedIn, navigationReady, data, router]);
}
