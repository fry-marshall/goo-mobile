import {
  NEXT_DAYS_COUNT,
  nextDays,
  returnDateTime,
  startDateTime,
} from '@/features/search/day-choices';

describe('2. Find a car — day choices', () => {
  describe('lists today to D+6 and never a past day', () => {
    it('lists the 7 days from today', () => {
      expect(NEXT_DAYS_COUNT).toBe(7);
      expect(nextDays(new Date('2026-11-30T10:00:00.000Z'))).toEqual([
        '2026-11-30',
        '2026-12-01',
        '2026-12-02',
        '2026-12-03',
        '2026-12-04',
        '2026-12-05',
        '2026-12-06',
      ]);
    });

    it('starts at the Abidjan day, late in the evening too', () => {
      const days = nextDays(new Date('2026-11-30T23:30:00.000Z'));

      expect(days[0]).toBe('2026-11-30');
      expect(days).toHaveLength(7);
    });

    it('never starts before today', () => {
      const today = new Date('2026-12-31T08:00:00.000Z');

      expect(nextDays(today)[0]).toBe('2026-12-31');
      expect(nextDays(today)[1]).toBe('2027-01-01');
    });

    it('gives the number of days asked', () => {
      expect(nextDays(new Date('2026-11-30T10:00:00.000Z'), 3)).toEqual([
        '2026-11-30',
        '2026-12-01',
        '2026-12-02',
      ]);
    });
  });

  describe('starts at 9:00 and returns at the same time days × 24 h later', () => {
    it('starts at 9:00, Abidjan time (Q8)', () => {
      expect(startDateTime('2026-12-01')).toBe('2026-12-01T09:00:00.000Z');
    });

    it('returns days × 24 h after the start (D-009)', () => {
      expect(returnDateTime('2026-12-01T09:00:00.000Z', 1)).toBe('2026-12-02T09:00:00.000Z');
      expect(returnDateTime('2026-12-01T09:00:00.000Z', 3)).toBe('2026-12-04T09:00:00.000Z');
      expect(returnDateTime('2026-12-30T09:00:00.000Z', 3)).toBe('2027-01-02T09:00:00.000Z');
    });
  });
});
