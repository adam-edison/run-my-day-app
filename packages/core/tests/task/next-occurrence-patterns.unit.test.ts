import { describe, expect, it } from 'vitest';

import { toUpcomingDates } from '../../src/task/due-picker.helpers';
import { toNextOccurrence } from '../../src/task/next-occurrence.helpers';

describe('skip weekends', () => {
  it('drops Saturday Dec 19 from every 3 days due Wednesday Dec 16, and moves to Tuesday Dec 22', () => {
    const repeat = {
      type: 'dueDates' as const,
      rule: { frequency: 'daily' as const, interval: 3, skipWeekends: true },
      ends: { type: 'never' as const },
    };

    const next = toNextOccurrence({
      repeat,
      dueDate: '2026-12-16',
      today: '2026-12-13',
      firstDayOfWeek: 'monday',
    });

    expect(next).toEqual({ type: 'moved', dueDate: '2026-12-22', repeat });
  });

  it('moves daily skipping weekends from Friday Dec 18 to Monday Dec 21', () => {
    const repeat = {
      type: 'dueDates' as const,
      rule: { frequency: 'daily' as const, interval: 1, skipWeekends: true },
      ends: { type: 'never' as const },
    };

    const next = toNextOccurrence({
      repeat,
      dueDate: '2026-12-18',
      today: '2026-12-18',
      firstDayOfWeek: 'monday',
    });

    expect(next).toEqual({ type: 'moved', dueDate: '2026-12-21', repeat });
  });
});

describe('days of the month', () => {
  it('skips February and April for monthly on the 31st, due January 31', () => {
    const dates = toUpcomingDates({
      repeat: {
        type: 'dueDates',
        rule: { frequency: 'monthly', interval: 1, on: { type: 'day', day: 31 } },
        ends: { type: 'never' },
      },
      dueDate: '2027-01-31',
      firstDayOfWeek: 'monday',
      lastDate: '2027-05-31',
    });

    expect(dates).toEqual(['2027-03-31', '2027-05-31']);
  });

  it('lands monthly on the last day on February 28, March 31, and April 30, due January 31', () => {
    const dates = toUpcomingDates({
      repeat: {
        type: 'dueDates',
        rule: { frequency: 'monthly', interval: 1, on: { type: 'lastDay' } },
        ends: { type: 'never' },
      },
      dueDate: '2027-01-31',
      firstDayOfWeek: 'monday',
      lastDate: '2027-04-30',
    });

    expect(dates).toEqual(['2027-02-28', '2027-03-31', '2027-04-30']);
  });

  it('lands monthly on the 3rd Thursday on January 21 and February 18, due Thursday December 17', () => {
    const dates = toUpcomingDates({
      repeat: {
        type: 'dueDates',
        rule: {
          frequency: 'monthly',
          interval: 1,
          on: { type: 'position', position: 3, day: 'thursday' },
        },
        ends: { type: 'never' },
      },
      dueDate: '2026-12-17',
      firstDayOfWeek: 'monday',
      lastDate: '2027-02-28',
    });

    expect(dates).toEqual(['2027-01-21', '2027-02-18']);
  });

  it('lands monthly on the last Thursday on January 28 and February 25, due Thursday December 31', () => {
    const dates = toUpcomingDates({
      repeat: {
        type: 'dueDates',
        rule: {
          frequency: 'monthly',
          interval: 1,
          on: { type: 'position', position: -1, day: 'thursday' },
        },
        ends: { type: 'never' },
      },
      dueDate: '2026-12-31',
      firstDayOfWeek: 'monday',
      lastDate: '2027-02-28',
    });

    expect(dates).toEqual(['2027-01-28', '2027-02-25']);
  });

  it('moves yearly on February 29 from 2028 to 2032', () => {
    const repeat = {
      type: 'dueDates' as const,
      rule: { frequency: 'yearly' as const, interval: 1, month: 2, day: 29 },
      ends: { type: 'never' as const },
    };

    const next = toNextOccurrence({
      repeat,
      dueDate: '2028-02-29',
      today: '2028-02-29',
      firstDayOfWeek: 'monday',
    });

    expect(next).toEqual({ type: 'moved', dueDate: '2032-02-29', repeat });
  });
});
