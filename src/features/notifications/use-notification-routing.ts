import type { InAppBannerProps } from '@/components/in-app-banner';
import { notImplemented } from '@/lib/not-implemented';

/**
 * Killed (getInitialNotification), background (onNotificationOpenedApp): opens the screen of the
 * push once the session is read. Foreground (onMessage): the in-app banner it returns.
 */
export function useNotificationRouting(): InAppBannerProps {
  return notImplemented('useNotificationRouting');
}
