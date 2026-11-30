import { notImplemented } from '@/lib/not-implemented';

export type CountryCode = 'CI' | 'FR';

export type Country = {
  code: CountryCode;
  dialCode: string;
  flag: string;
  digits: number;
  name: string;
};

export const COUNTRIES: readonly Country[] = [
  { code: 'CI', dialCode: '+225', flag: '🇨🇮', digits: 10, name: "Côte d'Ivoire" },
  { code: 'FR', dialCode: '+33', flag: '🇫🇷', digits: 9, name: 'France' },
];

export const DEFAULT_COUNTRY: CountryCode = 'CI';

/** National digits → E.164 ("+2250707123456"). */
export function toE164(_country: CountryCode, _nationalNumber: string): string {
  return notImplemented('toE164');
}

/** E.164 → "+225 07 07 12 34 56" */
export function formatPhone(_e164: string): string {
  return notImplemented('formatPhone');
}

export function isCompleteNumber(_country: CountryCode, _nationalNumber: string): boolean {
  return notImplemented('isCompleteNumber');
}
