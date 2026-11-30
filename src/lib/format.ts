export const APP_TIME_ZONE = 'Africa/Abidjan';

const LOCALE = 'fr-FR';

const amountFormat = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });

const dateTimeFormat = new Intl.DateTimeFormat(LOCALE, {
  timeZone: APP_TIME_ZONE,
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
  hourCycle: 'h23',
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

function part(parts: Intl.DateTimeFormatPart[], type: Intl.DateTimeFormatPartTypes): string {
  return parts.find((item) => item.type === type)?.value ?? '';
}

/** "ven. 27 nov., 9 h", in the Abidjan time zone ("9 h 30" when the minutes are not zero) */
export function formatDateTime(iso: string): string {
  const parts = dateTimeFormat.formatToParts(new Date(iso));
  const hour = String(Number(part(parts, 'hour')));
  const minute = part(parts, 'minute');
  const time = minute === '00' ? `${hour} h` : `${hour} h ${minute}`;
  return `${part(parts, 'weekday')} ${part(parts, 'day')} ${part(parts, 'month')}, ${time}`;
}

/** "27 nov." */
export function formatShortDate(iso: string): string {
  return shortDateFormat.format(new Date(iso));
}

/** "novembre" */
export function formatMonth(iso: string): string {
  return monthFormat.format(new Date(iso));
}
