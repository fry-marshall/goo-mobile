import { notImplemented } from '@/lib/not-implemented';

export const APP_TIME_ZONE = 'Africa/Abidjan';

/** 25000 → "25 000 F" */
export function formatAmount(_amount: number): string {
  return notImplemented('formatAmount');
}

/** 63750 → "+63 750 F" */
export function formatSignedAmount(_amount: number): string {
  return notImplemented('formatSignedAmount');
}

/** "ven. 27 nov., 9 h", in the Abidjan time zone */
export function formatDateTime(_iso: string): string {
  return notImplemented('formatDateTime');
}

/** "27 nov." */
export function formatShortDate(_iso: string): string {
  return notImplemented('formatShortDate');
}

/** "novembre" */
export function formatMonth(_iso: string): string {
  return notImplemented('formatMonth');
}
