export type AvailabilityShortcut = 'alwaysFree' | 'weekendsOnly' | 'notThisWeekend';

export type ClosedDays = { closedWeekdays: number[]; closedDays: string[] };

const WEEKDAYS = [1, 2, 3, 4, 5];
const SATURDAY = 6;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Days are dates in Abidjan, which is UTC all year round. */
function isoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function nextWeekend(today: Date): [string, string] {
  const weekday = today.getUTCDay();
  const daysToSaturday = weekday === 0 ? -1 : SATURDAY - weekday;
  const saturday = new Date(today.getTime() + daysToSaturday * DAY_MS);
  return [isoDay(saturday), isoDay(new Date(saturday.getTime() + DAY_MS))];
}

/** "Le week-end seulement" closes weekdays for good (Q17); "Pas ce week-end" closes dates. */
export function applyShortcut(
  shortcut: AvailabilityShortcut,
  current: ClosedDays,
  today: Date,
): ClosedDays {
  switch (shortcut) {
    case 'alwaysFree':
      return { closedWeekdays: [], closedDays: [] };
    case 'weekendsOnly':
      return { closedWeekdays: [...WEEKDAYS], closedDays: current.closedDays };
    case 'notThisWeekend':
      return {
        closedWeekdays: current.closedWeekdays,
        closedDays: [...new Set([...current.closedDays, ...nextWeekend(today)])],
      };
  }
}

export function toggleDay(day: string, current: ClosedDays): ClosedDays {
  const closedDays = current.closedDays.includes(day)
    ? current.closedDays.filter((closed) => closed !== day)
    : [...current.closedDays, day];
  return { closedWeekdays: current.closedWeekdays, closedDays };
}

/** Closes or opens one day of the week for good (0 is Sunday, as in the API). */
export function toggleWeekday(weekday: number, current: ClosedDays): ClosedDays {
  const closedWeekdays = current.closedWeekdays.includes(weekday)
    ? current.closedWeekdays.filter((closed) => closed !== weekday)
    : [...current.closedWeekdays, weekday].sort();
  return { closedWeekdays, closedDays: current.closedDays };
}
