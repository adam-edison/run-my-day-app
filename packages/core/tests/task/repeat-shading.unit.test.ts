import { describe, expect, it } from 'vitest';

import { toShadedDates } from '../../src/task/repeat-shading.helpers';

describe('shaded repeat dates on the calendar', () => {
  it('shades every day after Monday, December 14, through the last shown day, January 10', () => {
    const dates = toShadedDates({
      repeat: {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'never' },
      },
      dueDate: '2026-12-14',
      month: '2026-12',
      firstDayOfWeek: 'monday',
    });

    expect([dates.length, dates[0], dates.at(-1)]).toEqual([27, '2026-12-15', '2027-01-10']);
  });

  it('shades the next three Mondays for weekly on Monday', () => {
    const dates = toShadedDates({
      repeat: {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'weekly', interval: 1, days: ['monday'] },
        ends: { type: 'never' },
      },
      dueDate: '2026-12-14',
      month: '2026-12',
      firstDayOfWeek: 'monday',
    });

    expect(dates).toEqual(['2026-12-21', '2026-12-28', '2027-01-04']);
  });

  it('shades the 26 weekdays from Friday, January 1, to Friday, February 5, skipping weekends', () => {
    const dates = toShadedDates({
      repeat: {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: {
          frequency: 'weekly',
          interval: 1,
          days: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
        },
        ends: { type: 'never' },
      },
      dueDate: '2026-12-31',
      month: '2027-01',
      firstDayOfWeek: 'monday',
    });

    expect([dates.length, dates[0], dates[1], dates.at(-1)]).toEqual([
      26,
      '2027-01-01',
      '2027-01-04',
      '2027-02-05',
    ]);
  });

  it('shades January 14 for monthly on the 14th from December 14', () => {
    const dates = toShadedDates({
      repeat: {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'monthly', interval: 1, on: { type: 'day', day: 14 } },
        ends: { type: 'never' },
      },
      dueDate: '2026-12-14',
      month: '2027-01',
      firstDayOfWeek: 'monday',
    });

    expect(dates).toEqual(['2027-01-14']);
  });

  it('shades December 14, 2027 for yearly on December 14', () => {
    const dates = toShadedDates({
      repeat: {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'yearly', interval: 1, month: 12, day: 14 },
        ends: { type: 'never' },
      },
      dueDate: '2026-12-14',
      month: '2027-12',
      firstDayOfWeek: 'monday',
    });

    expect(dates).toEqual(['2027-12-14']);
  });

  it('shades the dates a repeat by completion date gives when each completion is on its due date', () => {
    const dates = toShadedDates({
      repeat: { type: 'completionDate', interval: 1, unit: 'months', ends: { type: 'never' } },
      dueDate: '2027-01-31',
      month: '2027-03',
      firstDayOfWeek: 'monday',
    });

    expect(dates).toEqual(['2027-03-28']);
  });

  it('stops the shading at an end date of December 17', () => {
    const dates = toShadedDates({
      repeat: {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'onDate', date: '2026-12-17' },
      },
      dueDate: '2026-12-14',
      month: '2026-12',
      firstDayOfWeek: 'monday',
    });

    expect(dates).toEqual(['2026-12-15', '2026-12-16', '2026-12-17']);
  });

  it('shades two dates after the due date when 3 times are left', () => {
    const dates = toShadedDates({
      repeat: {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'afterCount', count: 3, completedCount: 0 },
      },
      dueDate: '2026-12-14',
      month: '2026-12',
      firstDayOfWeek: 'monday',
    });

    expect(dates).toEqual(['2026-12-15', '2026-12-16']);
  });

  it('shades nothing in November when the due date is December 14', () => {
    const dates = toShadedDates({
      repeat: {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'weekly', interval: 1, days: ['monday'] },
        ends: { type: 'never' },
      },
      dueDate: '2026-12-14',
      month: '2026-11',
      firstDayOfWeek: 'monday',
    });

    expect(dates).toEqual([]);
  });

  it('shades only the dates inside the shown weeks of February 2027', () => {
    const dates = toShadedDates({
      repeat: {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'weekly', interval: 1, days: ['monday'] },
        ends: { type: 'never' },
      },
      dueDate: '2026-12-14',
      month: '2027-02',
      firstDayOfWeek: 'sunday',
    });

    expect(dates).toEqual([
      '2027-02-01',
      '2027-02-08',
      '2027-02-15',
      '2027-02-22',
      '2027-03-01',
      '2027-03-08',
    ]);
  });

  it('shades nothing while the number of times is not a number', () => {
    const dates = toShadedDates({
      repeat: {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'afterCount', count: Number.NaN, completedCount: 0 },
      },
      dueDate: '2026-12-14',
      month: '2026-12',
      firstDayOfWeek: 'monday',
    });

    expect(dates).toEqual([]);
  });

  it('shades nothing for every 12 months on the 31st from February, which never comes due again', () => {
    const dates = toShadedDates({
      repeat: {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'monthly', interval: 12, on: { type: 'day', day: 31 } },
        ends: { type: 'never' },
      },
      dueDate: '2027-02-15',
      month: '2027-02',
      firstDayOfWeek: 'monday',
    });

    expect(dates).toEqual([]);
  });

  it('shades nothing while the due date is not a date', () => {
    const dates = toShadedDates({
      repeat: {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'never' },
      },
      dueDate: '2026-12',
      month: '2026-12',
      firstDayOfWeek: 'monday',
    });

    expect(dates).toEqual([]);
  });
});
