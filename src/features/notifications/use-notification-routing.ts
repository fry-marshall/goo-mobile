import { useRouter, type Href } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { InAppBannerProps, InAppNotification } from '@/components/in-app-banner';
import { notificationHref } from '@/features/notifications/notification-routes';
import {
  getInitialPush,
  onForegroundPush,
  onPushOpened,
  type PushMessage,
} from '@/features/notifications/push';
import { useNavigationReady } from '@/features/notifications/use-navigation-ready';
import { useSessionStore } from '@/features/session/session-store';

function bannerOf(message: PushMessage): InAppNotification | null {
  // A silent push (BADGE_UPDATE) has nothing to show.
  if (!message.title && !message.body) return null;
  const href = notificationHref(message.data);
  return {
    title: message.title ?? '',
    body: message.body ?? '',
    href: href === null ? null : String(href),
  };
}

/**
 * Killed (getInitialNotification), background (onNotificationOpenedApp): opens the screen of the
 * push once the session is read. Foreground (onMessage): the in-app banner it returns.
 */
export function useNotificationRouting(): InAppBannerProps {
  const router = useRouter();
  const signedIn = useSessionStore((state) => state.status === 'signedIn');
  const navigationReady = useNavigationReady();
  // The screen to open, kept until the session is signed in; the counter re-runs the effect.
  const pending = useRef<Href | null>(null);
  const [pendingCount, setPendingCount] = useState(0);
  const [banner, setBanner] = useState<InAppNotification | null>(null);

  useEffect(() => {
    let active = true;
    const open = (message: PushMessage | null) => {
      const href = message ? notificationHref(message.data) : null;
      if (!active || !href) return;
      pending.current = href;
      setPendingCount((count) => count + 1);
    };
    getInitialPush().then(open, () => undefined);
    const stopOpened = onPushOpened(open);
    const stopForeground = onForegroundPush((message) => {
      const next = bannerOf(message);
      if (next) setBanner(next);
    });
    return () => {
      active = false;
      stopOpened();
      stopForeground();
    };
  }, []);

  // A locked or hydrating session opens the screen only once the account is signed in.
  useEffect(() => {
    const href = pending.current;
    if (!href || !signedIn || !navigationReady) return;
    pending.current = null;
    router.push(href);
  }, [pendingCount, signedIn, navigationReady, router]);

  const onPress = useCallback(
    (href: string) => {
      setBanner(null);
      router.push(href as Href);
    },
    [router],
  );
  const onDismiss = useCallback(() => setBanner(null), []);

  return { notification: banner, onPress, onDismiss };
}
