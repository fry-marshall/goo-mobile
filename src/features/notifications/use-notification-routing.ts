import { useRouter, type Href } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { onRealtimeEvent, type RealtimeEvent } from '@/api/socket';
import type { InAppBannerProps, InAppNotification } from '@/components/in-app-banner';
import {
  notificationHref,
  type NotificationScreen,
} from '@/features/notifications/notification-routes';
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

/** The socket says the same as the push: shown the same way (a simulator gets no push). */
function messageOf(event: RealtimeEvent): PushMessage {
  const screen = event.data?.screen;
  return {
    title: event.title ?? null,
    body: event.body ?? null,
    data: {
      type: event.type,
      screen: SCREENS.find((item) => item === screen),
      rental_id: event.data?.rental_id,
      vehicle_id: event.data?.vehicle_id,
    },
  };
}

const SCREENS: readonly NotificationScreen[] = ['rental', 'requests', 'vehicle'];

// On a phone the push and the socket bring the same news: it is shown once.
const SAME_NEWS_MS = 10_000;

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
    let last: { key: string; at: number } | null = null;
    const show = (message: PushMessage) => {
      const next = bannerOf(message);
      if (!next) return;
      const key = `${next.title}|${next.body}`;
      const now = Date.now();
      if (last && last.key === key && now - last.at < SAME_NEWS_MS) return;
      last = { key, at: now };
      setBanner(next);
    };
    const stopForeground = onForegroundPush(show);
    const stopSocket = onRealtimeEvent((event) => show(messageOf(event)));
    return () => {
      active = false;
      stopOpened();
      stopForeground();
      stopSocket();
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
