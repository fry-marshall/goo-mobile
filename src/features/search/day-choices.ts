import { notImplemented } from '@/lib/not-implemented';

export const RENTAL_START_HOUR = 9;
export const NEXT_DAYS_COUNT = 7;

/** Today to D+6, as YYYY-MM-DD in the Abidjan time zone. */
export function nextDays(_today: Date, _count?: number): string[] {
  return notImplemented('nextDays');
}

/** The start at 9:00 (Q8), as an ISO date for the API. */
export function startDateTime(_day: string): string {
  return notImplemented('startDateTime');
}

/** "Vous la rendez le …": the start + days × 24 h. */
export function returnDateTime(_startIso: string, _days: number): string {
  return notImplemented('returnDateTime');
}
