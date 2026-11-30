import { notImplemented } from '@/lib/not-implemented';

/** The icon badge is the number sent by the API (BADGE_UPDATE), never counted here (D-020). */
export function applyBadge(_count: number): Promise<void> {
  return notImplemented('applyBadge');
}
