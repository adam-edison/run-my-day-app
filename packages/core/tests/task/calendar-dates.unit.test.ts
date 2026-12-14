import { describe, expect, it } from 'vitest';

import {
  isInMonth,
  toDateLabel,
  toDayOfMonth,
  toMonthTitle,
  toShiftedMonth,
  toWeekdayHeaders,
} from '../../src/task/due-picker.helpers';

describe('calendar dates', () => {
  it('shows the month before January 2027 as December 2026, and the month after December 2026 as January 2027', () => {
    expect([toShiftedMonth('2027-01', -1), toShiftedMonth('2026-12', 1)]).toEqual([
      '2026-12',
      '2027-01',
    ]);
  });

  it('names December 2026 and Thursday, December 17, 2026', () => {
    expect([
      toMonthTitle('2026-12'),
      toDateLabel('2026-12-17'),
      toDayOfMonth('2026-12-17'),
    ]).toEqual(['December 2026', 'December 17, 2026', 17]);
  });

  it('orders the weekday headers from Sunday when weeks start on Sunday', () => {
    const headers = toWeekdayHeaders('sunday');

    expect(headers.map(({ letter }) => letter)).toEqual(['S', 'M', 'T', 'W', 'T', 'F', 'S']);
    expect(headers[0]?.day).toBe('sunday');
  });

  it('places November 30 outside December 2026 and December 1 inside it', () => {
    expect([isInMonth('2026-11-30', '2026-12'), isInMonth('2026-12-01', '2026-12')]).toEqual([
      false,
      true,
    ]);
  });
});
