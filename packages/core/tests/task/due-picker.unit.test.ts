import { describe, expect, it } from 'vitest';

import {
  dueTimeChoices,
  toCalendarWeeks,
  toShortcutDate,
  toUpcomingDates,
} from '../../src/task/due-picker.helpers';

describe('date shortcuts', () => {
  it('picks today, tomorrow, next week, and next month from Sunday, December 13', () => {
    const shortcuts = ['today', 'tomorrow', 'nextWeek', 'nextMonth'] as const;

    const dates = shortcuts.map(shortcut => toShortcutDate(shortcut, '2026-12-13'));

    expect(dates).toEqual(['2026-12-13', '2026-12-14', '2026-12-20', '2027-01-13']);
  });

  it('picks February 28 as next month from January 31', () => {
    expect(toShortcutDate('nextMonth', '2027-01-31')).toBe('2027-02-28');
  });
});

describe('calendar weeks', () => {
  it('starts December 2026 on Monday, November 30, with weeks starting on Monday', () => {
    const weeks = toCalendarWeeks('2026-12', 'monday');

    expect(weeks).toHaveLength(6);
    expect(weeks[0]).toEqual([
      '2026-11-30',
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
    ]);
    expect(weeks[5]?.at(-1)).toBe('2027-01-10');
  });

  it('starts December 2026 on Sunday, November 29, with weeks starting on Sunday', () => {
    const weeks = toCalendarWeeks('2026-12', 'sunday');

    expect(weeks[0]?.[0]).toBe('2026-11-29');
    expect(weeks[5]?.at(-1)).toBe('2027-01-09');
  });
});

describe('upcoming dates', () => {
  it('lists every 4 days after Saturday, December 12, through December 31', () => {
    const dates = toUpcomingDates({
      repeat: {
        type: 'dueDates',
        rule: { frequency: 'daily', interval: 4, skipWeekends: false },
        ends: { type: 'never' },
      },
      dueDate: '2026-12-12',
      firstDayOfWeek: 'monday',
      lastDate: '2026-12-31',
    });

    expect(dates).toEqual(['2026-12-16', '2026-12-20', '2026-12-24', '2026-12-28']);
  });

  it('stops listing at the end of a repeat ending after 3 times', () => {
    const dates = toUpcomingDates({
      repeat: {
        type: 'completionDate',
        interval: 1,
        unit: 'weeks',
        ends: { type: 'afterCount', count: 3 },
      },
      dueDate: '2026-12-12',
      firstDayOfWeek: 'monday',
      lastDate: '2027-03-31',
    });

    expect(dates).toEqual(['2026-12-19', '2026-12-26']);
  });
});

describe('due time choices', () => {
  it('lists every half hour from 00:00 to 23:30', () => {
    expect(dueTimeChoices).toHaveLength(48);
    expect([dueTimeChoices[0], dueTimeChoices[15], dueTimeChoices.at(-1)]).toEqual([
      '00:00',
      '07:30',
      '23:30',
    ]);
  });
});
