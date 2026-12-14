import { describe, expect, it } from 'vitest';

import { isCalendarDate } from '../../src/task/calendar-date.helpers';
import { toCalendarWeeks, toShortcutDate } from '../../src/task/due-picker.helpers';

describe('date shortcuts', () => {
  it('picks today, tomorrow, next week, and next month from Sunday, December 13', () => {
    const shortcuts = ['today', 'tomorrow', 'nextWeek', 'nextMonth'] as const;

    const dates = shortcuts.map(shortcut => toShortcutDate(shortcut, '2026-12-13'));

    expect(dates).toEqual(['2026-12-13', '2026-12-14', '2026-12-20', '2027-01-13']);
  });

  it('picks February 28 as next month from January 31', () => {
    expect(toShortcutDate('nextMonth', '2027-01-31')).toBe('2027-02-28');
  });

  it('picks next year as tomorrow and next week from December 31', () => {
    const dates = [
      toShortcutDate('tomorrow', '2026-12-31'),
      toShortcutDate('nextWeek', '2026-12-31'),
    ];

    expect(dates).toEqual(['2027-01-01', '2027-01-07']);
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

describe('calendar date check', () => {
  it('accepts 2026-12-05 and refuses 2027-02-30, 2026-12-5, and 2026-13-40', () => {
    const texts = ['2026-12-05', '2027-02-30', '2026-12-5', '2026-13-40'];

    expect(texts.map(isCalendarDate)).toEqual([true, false, false, false]);
  });
});
