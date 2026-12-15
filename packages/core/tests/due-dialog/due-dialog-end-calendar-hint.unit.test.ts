import { describe, expect, it } from 'vitest';

import {
  isBeforeFirstEndDate,
  toEndCalendarHint,
  toFirstEndDate,
} from '../../src/due-dialog/due-dialog';

describe('end date calendar hint', () => {
  it('asks for a date on or after the due date in the same year', () => {
    expect(toEndCalendarHint('2026-12-16', '2026-12-15')).toBe('Choose a date on or after Dec 16');
  });

  it('adds the year when the due date is in another year', () => {
    expect(toEndCalendarHint('2027-01-11', '2026-12-15')).toBe(
      'Choose a date on or after Jan 11 2027'
    );
  });

  it('gives no hint when the due date is not a date', () => {
    expect(toEndCalendarHint('2026-12', '2026-12-15')).toBe('');
  });

  it('blocks a day before the due date in the end date calendar', () => {
    expect(isBeforeFirstEndDate('2026-12-15', '2026-12-16')).toBe(true);
  });

  it('lets the due date itself be pressed in the end date calendar', () => {
    expect(isBeforeFirstEndDate('2026-12-16', '2026-12-16')).toBe(false);
  });

  it('blocks no day while the due date is not a date', () => {
    expect(isBeforeFirstEndDate('2026-12-01', '')).toBe(false);
  });

  it('lets the end date start on the due date', () => {
    expect(toFirstEndDate(' 2026-12-16 ')).toBe('2026-12-16');
  });

  it('sets no first end date while the due date is not a date', () => {
    expect(toFirstEndDate('2026-12')).toBe('');
  });
});
