import { usePathname, useRouter } from 'expo-router';
import { useEffect } from 'react';

import { useNotificationsOfferStore } from '@/features/notifications/notifications-offer-store';
import { useNavigationReady } from '@/features/notifications/use-navigation-ready';

// Where each flow lands once sent: the screen opens there, never over a closing screen.
const LANDING = { rental: '/', vehicle: '/vehicles/new/photos' } as const;

/** Opens the notifications screen when the flow that offered it reaches its landing screen. */
export function useNotificationsOffer(): void {
  const router = useRouter();
  const pathname = usePathname();
  const navigationReady = useNavigationReady();
  const pending = useNotificationsOfferStore((state) => state.pending);
  const clear = useNotificationsOfferStore((state) => state.clear);

  useEffect(() => {
    if (!pending || !navigationReady || pathname !== LANDING[pending]) return;
    clear();
    router.push({ pathname: '/notifications-intro', params: { for: pending } });
  }, [pending, navigationReady, pathname, clear, router]);
}
