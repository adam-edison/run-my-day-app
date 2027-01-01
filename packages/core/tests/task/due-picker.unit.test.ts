import { describe, expect, it } from 'vitest';

import {
  isInMonth,
  toCalendarMonths,
  toCalendarWeeks,
  toCalendarYears,
  toDateLabel,
  toDayOfMonth,
  toMonthChange,
  toMonthTitle,
  toShiftedMonth,
  toShortcutDate,
  toWeekdayHeaders,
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

  it('orders the weekday headers from Sunday when weeks start on Sunday', () => {
    const headers = toWeekdayHeaders('sunday');

    expect(headers.map(({ letter }) => letter)).toEqual(['S', 'M', 'T', 'W', 'T', 'F', 'S']);
    expect(headers[0]?.day).toBe('sunday');
  });
});

describe('calendar years and months', () => {
  it('lists 2020 to 2030 for April 2025, and marks 2025', () => {
    const years = toCalendarYears('2025-04');

    expect(years.map(({ label }) => label)).toEqual([
      '2020',
      '2021',
      '2022',
      '2023',
      '2024',
      '2025',
      '2026',
      '2027',
      '2028',
      '2029',
      '2030',
    ]);
    expect(years.filter(({ isShown }) => isShown).map(({ value }) => value)).toEqual(['2025']);
  });

  it('lists 2022 to 2032 for June 2027', () => {
    const years = toCalendarYears('2027-06');

    expect([years[0]?.label, years.at(-1)?.label]).toEqual(['2022', '2032']);
  });

  it('lists no year before 1 and no year after 9999', () => {
    const first = toCalendarYears('0003-01');
    const last = toCalendarYears('9998-01');

    expect([first[0]?.label, first.at(-1)?.label]).toEqual(['1', '8']);
    expect([last[0]?.label, last.at(-1)?.label]).toEqual(['9993', '9999']);
  });

  it('lists the 12 months of 2027 without a mark while the calendar shows April 2025', () => {
    const months = toCalendarMonths('2025-04', '2027');

    expect(months).toHaveLength(12);
    expect(months[0]).toEqual({ value: '2027-01', label: 'January', isShown: false });
    expect(months[11]).toEqual({ value: '2027-12', label: 'December', isShown: false });
    expect(months.some(({ isShown }) => isShown)).toBe(false);
  });

  it('marks June in the months of 2027 while the calendar shows June 2027', () => {
    const months = toCalendarMonths('2027-06', '2027');

    expect(months.filter(({ isShown }) => isShown).map(({ label }) => label)).toEqual(['June']);
  });

  it('moves from April 2025 to June 2027 by 26 months, and back by 26 months', () => {
    expect([toMonthChange('2025-04', '2027-06'), toMonthChange('2027-06', '2025-04')]).toEqual([
      26, -26,
    ]);
  });

  it('moves from June 2027 to June 2027 by 0 months', () => {
    expect(toMonthChange('2027-06', '2027-06')).toBe(0);
  });
});

describe('calendar dates', () => {
  it('shows the month before January 2027 as December 2026, and the month after December 2026 as January 2027', () => {
    expect([toShiftedMonth('2027-01', -1), toShiftedMonth('2026-12', 1)]).toEqual([
      '2026-12',
      '2027-01',
    ]);
  });

  it('names December 2026, the day December 17, 2026, and its day of the month, 17', () => {
    expect([
      toMonthTitle('2026-12'),
      toDateLabel('2026-12-17'),
      toDayOfMonth('2026-12-17'),
    ]).toEqual(['December 2026', 'December 17, 2026', 17]);
  });

  it('places November 30 outside December 2026 and December 1 inside it', () => {
    expect([isInMonth('2026-11-30', '2026-12'), isInMonth('2026-12-01', '2026-12')]).toEqual([
      false,
      true,
    ]);
  });
});
