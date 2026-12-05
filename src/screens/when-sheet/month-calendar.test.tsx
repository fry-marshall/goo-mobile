import { render, screen } from '@testing-library/react-native';

import { MonthCalendar } from './month-calendar';

describe('MonthCalendar', () => {
  it('puts each day under its weekday, in weeks of 7 (Shallmar, 5/12)', async () => {
    await render(
      <MonthCalendar
        month="2026-12"
        selected=""
        firstDay="2026-12-01"
        blockedDays={[]}
        onMonthChange={jest.fn()}
        onSelect={jest.fn()}
        onBackToNextDays={jest.fn()}
      />,
    );
    // Saturday 5 December: 6th cell of its week, which holds 7 cells.
    const saturday = screen.getByRole('button', { name: /^5 déc/ });
    const week = saturday.parent;
    expect(week?.children).toHaveLength(7);
    expect(week?.children.indexOf(saturday)).toBe(5);
    // Weekdays + always 6 weeks, so the sheet does not jump between months.
    expect(week?.parent?.children).toHaveLength(7);
  });
});
