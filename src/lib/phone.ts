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

function countryOf(code: CountryCode): Country {
  const country = COUNTRIES.find((item) => item.code === code);
  if (!country) throw new Error(`Unknown country ${code}`);
  return country;
}

/** National digits → E.164 ("+2250707123456"). */
export function toE164(country: CountryCode, nationalNumber: string): string {
  return `${countryOf(country).dialCode}${nationalNumber}`;
}

function groupByTwo(digits: string): string {
  return digits.replace(/(\d{2})(?=\d)/g, '$1 ');
}

/** E.164 → "+225 07 07 12 34 56" */
export function formatPhone(e164: string): string {
  const country = COUNTRIES.find((item) => e164.startsWith(item.dialCode));
  if (!country) return e164;
  const national = e164.slice(country.dialCode.length);
  // French numbers drop their leading 0 after +33: "6 12 34 56 78".
  const grouped =
    country.code === 'FR'
      ? `${national.slice(0, 1)} ${groupByTwo(national.slice(1))}`
      : groupByTwo(national);
  return `${country.dialCode} ${grouped.trim()}`;
}

export function isCompleteNumber(country: CountryCode, nationalNumber: string): boolean {
  const { code, digits } = countryOf(country);
  if (!/^\d+$/.test(nationalNumber) || nationalNumber.length !== digits) return false;
  return code !== 'FR' || !nationalNumber.startsWith('0');
}
