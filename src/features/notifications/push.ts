import { notImplemented } from '@/lib/not-implemented';

/** Asked after the first rental request or the first car, never at launch. */
export function requestPushPermission(): Promise<boolean> {
  return notImplemented('requestPushPermission');
}

export function getPushToken(): Promise<string | null> {
  return notImplemented('getPushToken');
}
