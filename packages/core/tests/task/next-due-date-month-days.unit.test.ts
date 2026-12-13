import { describe, expect, it } from 'vitest';

import { toNextDueDate } from '../../src/task/next-due-date.helpers';

describe('next due date on days that some months or years lack', () => {
  it('skips February and moves monthly on the 31st from January 31 to March 31', () => {
    const next = toNextDueDate({
      repeat: {
        rule: { frequency: 'monthly', interval: 1, on: { type: 'day', day: 31 } },
        startDate: '2027-01-31',
      },
      dueDate: '2027-01-31',
      today: '2027-01-31',
      firstDayOfWeek: 'monday',
    });

    expect(next).toBe('2027-03-31');
  });

  it('skips April and moves monthly on the 31st from March 31 to May 31', () => {
    const next = toNextDueDate({
      repeat: {
        rule: { frequency: 'monthly', interval: 1, on: { type: 'day', day: 31 } },
        startDate: '2027-01-31',
      },
      dueDate: '2027-03-31',
      today: '2027-03-31',
      firstDayOfWeek: 'monday',
    });

    expect(next).toBe('2027-05-31');
  });

  it('moves monthly on the last day from January 31 to February 28, March 31, and April 30', () => {
    const nextDates = ['2027-01-31', '2027-02-28', '2027-03-31'].map(dueDate =>
      toNextDueDate({
        repeat: {
          rule: { frequency: 'monthly', interval: 1, on: { type: 'lastDay' } },
          startDate: '2027-01-31',
        },
        dueDate,
        today: dueDate,
        firstDayOfWeek: 'monday',
      })
    );

    expect(nextDates).toEqual(['2027-02-28', '2027-03-31', '2027-04-30']);
  });

  it('skips the years without February 29 and moves yearly on February 29 from 2028 to 2032', () => {
    const next = toNextDueDate({
      repeat: {
        rule: { frequency: 'yearly', interval: 1, month: 2, day: 29 },
        startDate: '2028-02-29',
      },
      dueDate: '2028-02-29',
      today: '2028-02-29',
      firstDayOfWeek: 'monday',
    });

    expect(next).toBe('2032-02-29');
  });
});
