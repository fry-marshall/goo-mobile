export const APP_TIME_ZONE = 'Africa/Abidjan';

const LOCALE = 'fr-FR';

const amountFormat = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });

const weekdayFormat = new Intl.DateTimeFormat(LOCALE, {
  timeZone: APP_TIME_ZONE,
  weekday: 'short',
});

const shortDateFormat = new Intl.DateTimeFormat(LOCALE, {
  timeZone: APP_TIME_ZONE,
  day: 'numeric',
  month: 'short',
});

const monthFormat = new Intl.DateTimeFormat(LOCALE, { timeZone: APP_TIME_ZONE, month: 'long' });

const NO_BREAK_SPACE = ' ';

/** 25000 → "25 000 F" */
export function formatAmount(amount: number): string {
  return `${amountFormat.format(amount)}${NO_BREAK_SPACE}F`;
}

/** 63750 → "+63 750 F" */
export function formatSignedAmount(amount: number): string {
  const sign = amount > 0 ? '+' : amount < 0 ? '−' : '';
  return `${sign}${formatAmount(Math.abs(amount))}`;
}

/** "ven. 27 nov., 9 h", in the Abidjan time zone ("9 h 30" when the minutes are not zero) */
export function formatDateTime(iso: string): string {
  // Hermes on iPhone drops the day and the month from formatToParts with these options, so
  // each piece is formatted alone. Abidjan is UTC all year round: the time is the UTC time.
  const date = new Date(iso);
  const hour = date.getUTCHours();
  const minutes = date.getUTCMinutes();
  const time = minutes === 0 ? `${hour} h` : `${hour} h ${String(minutes).padStart(2, '0')}`;
  return `${weekdayFormat.format(date)} ${shortDateFormat.format(date)}, ${time}`;
}

/** "27 nov." */
export function formatShortDate(iso: string): string {
  return shortDateFormat.format(new Date(iso));
}

/** "novembre" */
export function formatMonth(iso: string): string {
  return monthFormat.format(new Date(iso));
}
