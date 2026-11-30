import { APP_TIME_ZONE, formatShortDate } from '@/lib/format';

export const RENTAL_START_HOUR = 9;
export const NEXT_DAYS_COUNT = 7;

const DAY_MS = 24 * 60 * 60 * 1000;

const dayParts = new Intl.DateTimeFormat('en-US', {
  timeZone: APP_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

// Days are calendar dates (YYYY-MM-DD): their weekday is read in UTC, where they are midnight.
const weekdayFormat = new Intl.DateTimeFormat('fr-FR', { timeZone: 'UTC', weekday: 'short' });
const longWeekdayFormat = new Intl.DateTimeFormat('fr-FR', { timeZone: 'UTC', weekday: 'long' });
const monthTitleFormat = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'UTC',
  month: 'long',
  year: 'numeric',
});

function dayToUtc(day: string): number {
  return Date.parse(`${day}T00:00:00.000Z`);
}

function utcToDay(time: number): string {
  return new Date(time).toISOString().slice(0, 10);
}

/** The calendar day in Abidjan of an instant, as YYYY-MM-DD. */
export function abidjanDay(date: Date): string {
  const parts = dayParts.formatToParts(date);
  const value = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? '';
  return `${value('year')}-${value('month')}-${value('day')}`;
}

export function addDays(day: string, count: number): string {
  return utcToDay(dayToUtc(day) + count * DAY_MS);
}

/** Today to D+6, as YYYY-MM-DD in the Abidjan time zone. */
export function nextDays(today: Date, count: number = NEXT_DAYS_COUNT): string[] {
  const first = abidjanDay(today);
  return Array.from({ length: count }, (_, index) => addDays(first, index));
}

// Africa/Abidjan is UTC+0 all year, without daylight saving time.
/** The start at 9:00 (Q8), as an ISO date for the API. */
export function startDateTime(day: string): string {
  return new Date(dayToUtc(day) + RENTAL_START_HOUR * 60 * 60 * 1000).toISOString();
}

/** "Vous la rendez le …": the start + days × 24 h. */
export function returnDateTime(startIso: string, days: number): string {
  return new Date(Date.parse(startIso) + days * DAY_MS).toISOString();
}

/** "30 nov.", the name of a day tile or a calendar day. */
export function shortDay(day: string): string {
  return formatShortDate(startDateTime(day));
}

export function weekdayShort(day: string): string {
  return weekdayFormat.format(dayToUtc(day));
}

/** "Aujourd'hui 30 nov.", "Demain 1 déc.", "mercredi 2 déc." */
export function dayLabel(day: string, today: Date): string {
  const first = abidjanDay(today);
  const prefix =
    day === first
      ? "Aujourd'hui"
      : day === addDays(first, 1)
        ? 'Demain'
        : longWeekdayFormat.format(dayToUtc(day));
  return `${prefix} ${shortDay(day)}`;
}

/** "Départ demain", "Départ aujourd'hui", "Départ le mer. 2 déc." */
export function departureLabel(startIso: string, today: Date): string {
  const day = abidjanDay(new Date(startIso));
  const first = abidjanDay(today);
  if (day === first) return "Départ aujourd'hui";
  if (day === addDays(first, 1)) return 'Départ demain';
  return `Départ le ${weekdayShort(day)} ${shortDay(day)}`;
}

export function daysLabel(days: number): string {
  return days > 1 ? `${days} jours` : `${days} jour`;
}

/** YYYY-MM of a day. */
export function monthOf(day: string): string {
  return day.slice(0, 7);
}

export function addMonths(month: string, count: number): string {
  const [year = 0, monthIndex = 1] = month.split('-').map(Number);
  const date = new Date(Date.UTC(year, monthIndex - 1 + count, 1));
  return utcToDay(date.getTime()).slice(0, 7);
}

/** "décembre 2026" */
export function monthTitle(month: string): string {
  return monthTitleFormat.format(dayToUtc(`${month}-01`));
}

/** The days of a month, and how many blank cells come before the 1st in a week from Monday. */
export function monthGrid(month: string): { leadingBlanks: number; days: string[] } {
  const first = `${month}-01`;
  const leadingBlanks = (new Date(dayToUtc(first)).getUTCDay() + 6) % 7;
  const days: string[] = [];
  for (let day = first; monthOf(day) === month; day = addDays(day, 1)) days.push(day);
  return { leadingBlanks, days };
}
