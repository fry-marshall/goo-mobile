import { notImplemented } from '@/lib/not-implemented';

export type AvailabilityShortcut = 'alwaysFree' | 'weekendsOnly' | 'notThisWeekend';

export type ClosedDays = { closedWeekdays: number[]; closedDays: string[] };

/** "Le week-end seulement" closes weekdays for good (Q17); "Pas ce week-end" closes dates. */
export function applyShortcut(
  _shortcut: AvailabilityShortcut,
  _current: ClosedDays,
  _today: Date,
): ClosedDays {
  return notImplemented('applyShortcut');
}

export function toggleDay(_day: string, _current: ClosedDays): ClosedDays {
  return notImplemented('toggleDay');
}
