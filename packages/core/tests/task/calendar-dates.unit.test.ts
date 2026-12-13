import { describe, expect, it } from 'vitest';

import {
  hasLaterOccurrence,
  isInMonth,
  toDateLabel,
  toDayOfMonth,
  toDueWeekday,
  toMonthTitle,
  toPreviewDates,
  toShiftedMonth,
  toWeekdayOrder,
} from '../../src/task/due-picker.helpers';
import { emptyRepeatDraft } from '../../src/task/repeat-draft.helpers';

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

  it('finds Thursday as the weekday of December 17, 2026, and Sunday as the weekday of December 13', () => {
    expect([toDueWeekday('2026-12-17'), toDueWeekday('2026-12-13')]).toEqual([
      'thursday',
      'sunday',
    ]);
  });

  it('orders the weekday headers from Sunday when weeks start on Sunday', () => {
    expect(toWeekdayOrder('sunday')).toEqual([
      'sunday',
      'monday',
      'tuesday',
      'wednesday',
      'thursday',
      'friday',
      'saturday',
    ]);
  });

  it('places November 30 outside December 2026 and December 1 inside it', () => {
    expect([isInMonth('2026-11-30', '2026-12'), isInMonth('2026-12-01', '2026-12')]).toEqual([
      false,
      true,
    ]);
  });
});

describe('repeat preview in the date picker', () => {
  it('shades every Thursday after Thursday, December 17, through the end of March 2027', () => {
    const dates = toPreviewDates({
      dueDate: '2026-12-17',
      repeat: { ...emptyRepeatDraft, preset: 'weekly' },
      firstDayOfWeek: 'monday',
    });

    expect([dates.length, dates[0], dates.at(-1)]).toEqual([14, '2026-12-24', '2027-03-25']);
  });

  it('shades nothing for a repeat with an interval that is not a number', () => {
    const dates = toPreviewDates({
      dueDate: '2026-12-17',
      repeat: { ...emptyRepeatDraft, preset: 'custom', interval: 'two' },
      firstDayOfWeek: 'monday',
    });

    expect(dates).toEqual([]);
  });

  it('allows a skip for daily ending after 2 times, and refuses it at the last time left', () => {
    const twoLeft = { ...emptyRepeatDraft, preset: 'daily' as const, ends: 'afterCount' as const };
    const allowed = hasLaterOccurrence({
      dueDate: '2026-12-16',
      repeat: { ...twoLeft, endCount: '2' },
      firstDayOfWeek: 'monday',
    });
    const refused = hasLaterOccurrence({
      dueDate: '2026-12-16',
      repeat: { ...twoLeft, endCount: '1' },
      firstDayOfWeek: 'monday',
    });

    expect([allowed, refused]).toEqual([true, false]);
  });
});
