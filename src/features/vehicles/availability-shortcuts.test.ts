import {
  applyShortcut,
  toggleDay,
  type ClosedDays,
} from '@/features/vehicles/availability-shortcuts';

const OPEN: ClosedDays = { closedWeekdays: [], closedDays: [] };

// Wednesday 2 December 2026, in Abidjan (UTC).
const WEDNESDAY = new Date('2026-12-02T10:00:00.000Z');
const SATURDAY = new Date('2026-12-05T10:00:00.000Z');

describe('7. Manage your cars — availability shortcuts', () => {
  describe('"Toujours libre" opens every day, "Le week-end seulement" closes Monday to Friday for good', () => {
    it('"Toujours libre" opens the closed weekdays and the closed days', () => {
      const closed: ClosedDays = { closedWeekdays: [1, 2], closedDays: ['2026-12-12'] };

      expect(applyShortcut('alwaysFree', closed, WEDNESDAY)).toEqual(OPEN);
    });

    it('"Le week-end seulement" closes Monday to Friday every week (0 is Sunday)', () => {
      const result = applyShortcut('weekendsOnly', OPEN, WEDNESDAY);

      expect([...result.closedWeekdays].sort()).toEqual([1, 2, 3, 4, 5]);
    });

    it('"Le week-end seulement" opens Saturday and Sunday', () => {
      const result = applyShortcut(
        'weekendsOnly',
        { closedWeekdays: [0, 6], closedDays: [] },
        WEDNESDAY,
      );

      expect(result.closedWeekdays).not.toContain(0);
      expect(result.closedWeekdays).not.toContain(6);
    });
  });

  describe('"Pas ce week-end" closes the next Saturday and Sunday', () => {
    it('closes the coming Saturday and Sunday on a weekday', () => {
      const result = applyShortcut('notThisWeekend', OPEN, WEDNESDAY);

      expect([...result.closedDays].sort()).toEqual(['2026-12-05', '2026-12-06']);
    });

    it('closes this Saturday and Sunday on a Saturday', () => {
      const result = applyShortcut('notThisWeekend', OPEN, SATURDAY);

      expect([...result.closedDays].sort()).toEqual(['2026-12-05', '2026-12-06']);
    });

    it('keeps the weekdays and the days already closed', () => {
      const result = applyShortcut(
        'notThisWeekend',
        { closedWeekdays: [1], closedDays: ['2026-12-15'] },
        WEDNESDAY,
      );

      expect(result.closedWeekdays).toEqual([1]);
      expect([...result.closedDays].sort()).toEqual(['2026-12-05', '2026-12-06', '2026-12-15']);
    });
  });

  describe('touching a day closes it or opens it', () => {
    it('closes an open day', () => {
      expect(toggleDay('2026-12-10', OPEN)).toEqual({
        closedWeekdays: [],
        closedDays: ['2026-12-10'],
      });
    });

    it('opens a closed day', () => {
      expect(
        toggleDay('2026-12-10', { closedWeekdays: [], closedDays: ['2026-12-10', '2026-12-11'] }),
      ).toEqual({ closedWeekdays: [], closedDays: ['2026-12-11'] });
    });
  });
});
