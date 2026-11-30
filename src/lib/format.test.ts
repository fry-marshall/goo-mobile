// A device set to another time zone must still show Abidjan dates.
process.env.TZ = 'Europe/Paris';

/* eslint-disable import/first -- the time zone is set before Intl is used. */
import {
  APP_TIME_ZONE,
  formatAmount,
  formatDateTime,
  formatMonth,
  formatShortDate,
  formatSignedAmount,
} from '@/lib/format';

// Intl writes the thousands separator as a narrow no-break space (U+202F).
function plain(text: string): string {
  return text.replace(/[  ]/g, ' ');
}

describe('Common rules — format', () => {
  describe('writes an amount as "25 000 F"', () => {
    it.each([
      [25000, '25 000 F'],
      [0, '0 F'],
      [500, '500 F'],
      [1500000, '1 500 000 F'],
    ])('%d → %s', (amount, expected) => {
      expect(plain(formatAmount(amount))).toBe(expected);
    });
  });

  it('writes a received amount as "+63 750 F"', () => {
    expect(plain(formatSignedAmount(63750))).toBe('+63 750 F');
  });

  describe('shows a date at the Abidjan time', () => {
    it('uses the Africa/Abidjan time zone', () => {
      expect(APP_TIME_ZONE).toBe('Africa/Abidjan');
    });

    it('writes a date and time as "ven. 27 nov., 9 h"', () => {
      expect(plain(formatDateTime('2026-11-27T09:00:00.000Z'))).toBe('ven. 27 nov., 9 h');
    });

    it('keeps the Abidjan day late in the evening, whatever the phone time zone', () => {
      expect(plain(formatShortDate('2026-11-30T23:30:00.000Z'))).toBe('30 nov.');
      expect(plain(formatDateTime('2026-11-30T23:30:00.000Z'))).toContain('30 nov.');
      expect(plain(formatDateTime('2026-11-30T23:30:00.000Z'))).toContain('23');
    });

    it('writes the month of a date at the Abidjan time', () => {
      expect(formatMonth('2026-11-30T23:30:00.000Z')).toBe('novembre');
    });
  });
});
