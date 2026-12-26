import { describe, expect, it } from 'vitest';

import { toUserDate } from '../../src/day-and-time/user-date.helpers';
import { toDueText, toRowDueText, toWeekdayAndDayText } from '../../src/task/due-text.helpers';

describe('due text by the day of the user', () => {
  it('counts from Thursday at 1:00 on Friday, December 25, names the date only where a task is edited, and gives a time before 4:00 its weekday in a list', () => {
    const today = toUserDate(
      [
        {
          effectiveFrom: '2026-12-01T00:00:00.000Z',
          dayStartsAt: '04:00',
          timeZoneMode: 'fixed',
          timeZone: 'America/New_York',
          firstDayOfWeek: 'monday',
        },
      ],
      '2026-12-25T06:00:00.000Z'
    );
    const dues = [
      { date: '2026-12-24', time: null, isOptional: false },
      { date: '2026-12-24', time: '01:00', isOptional: false },
      { date: '2026-12-25', time: null, isOptional: false },
      { date: '2026-12-25', time: '02:00', isOptional: false },
      { date: '2026-12-25', time: '04:00', isOptional: false },
    ];

    const texts = dues.map(due => [
      toRowDueText({ due, today, dayStartsAt: '04:00' }),
      toDueText({ due, today }),
    ]);

    expect(texts).toEqual([
      ['Today', 'Today (Thu 24th)'],
      ['Thu 01:00', 'Today (Thu 24th) 01:00'],
      ['Tomorrow', 'Tomorrow (Fri 25th)'],
      ['Fri 02:00', 'Tomorrow (Fri 25th) 02:00'],
      ['Tomorrow 04:00', 'Tomorrow (Fri 25th) 04:00'],
    ]);
  });

  it('calls Friday, December 25, today from 4:00 on', () => {
    const today = toUserDate(
      [
        {
          effectiveFrom: '2026-12-01T00:00:00.000Z',
          dayStartsAt: '04:00',
          timeZoneMode: 'fixed',
          timeZone: 'America/New_York',
          firstDayOfWeek: 'monday',
        },
      ],
      '2026-12-25T09:00:00.000Z'
    );
    const due = { date: '2026-12-25', time: null, isOptional: false };

    expect(toRowDueText({ due, today, dayStartsAt: '04:00' })).toBe('Today');
    expect(toDueText({ due, today })).toBe('Today (Fri 25th)');
  });

  it('keeps the word for 02:00 in a list when the day starts at midnight', () => {
    const due = { date: '2026-12-25', time: '02:00', isOptional: false };

    expect(toRowDueText({ due, today: '2026-12-25', dayStartsAt: '00:00' })).toBe('Today 02:00');
  });

  it('gives a time before the day starts a month and day in a list when the date is over 6 days away', () => {
    const due = { date: '2027-01-04', time: '02:00', isOptional: false };

    expect(toRowDueText({ due, today: '2026-12-25', dayStartsAt: '04:00' })).toBe(
      'Jan 4 2027 02:00'
    );
  });

  it('names January 1 as tomorrow on December 31', () => {
    const due = { date: '2027-01-01', time: null, isOptional: false };

    expect(toDueText({ due, today: '2026-12-31' })).toBe('Tomorrow (Fri 1st)');
  });

  it('ends each day of the month with st, nd, rd, or th', () => {
    const dates = [
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-11',
      '2026-12-12',
      '2026-12-13',
      '2026-12-21',
      '2026-12-22',
      '2026-12-23',
      '2026-12-31',
    ];

    expect(dates.map(toWeekdayAndDayText)).toEqual([
      'Tue 1st',
      'Wed 2nd',
      'Thu 3rd',
      'Fri 4th',
      'Fri 11th',
      'Sat 12th',
      'Sun 13th',
      'Mon 21st',
      'Tue 22nd',
      'Wed 23rd',
      'Thu 31st',
    ]);
  });
});
