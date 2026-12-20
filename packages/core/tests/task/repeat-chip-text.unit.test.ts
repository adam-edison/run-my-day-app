import { describe, expect, it } from 'vitest';

import { toRepeatChipText } from '../../src/task/due-text.helpers';

describe('the repeat on the quick add Repeat chip', () => {
  it('shows Daily for a repeat every day', () => {
    const repeat = {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
      ends: { type: 'never' as const },
    };

    expect(toRepeatChipText(repeat)).toBe('Daily');
  });

  it('shows Weekdays for a repeat every weekday', () => {
    const repeat = {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: {
        frequency: 'weekly' as const,
        interval: 1,
        days: [
          'monday' as const,
          'tuesday' as const,
          'wednesday' as const,
          'thursday' as const,
          'friday' as const,
        ],
      },
      ends: { type: 'never' as const },
    };

    expect(toRepeatChipText(repeat)).toBe('Weekdays');
  });

  it('shows the interval for a repeat after completion', () => {
    const repeat = {
      type: 'completionDate' as const,
      interval: 2,
      unit: 'weeks' as const,
      ends: { type: 'never' as const },
    };

    expect(toRepeatChipText(repeat)).toBe('2 wks after done');
  });

  it('shows On dates for a repeat on specific dates', () => {
    const repeat = { type: 'specificDates' as const, dates: ['2026-12-18', '2027-01-08'] };

    expect(toRepeatChipText(repeat)).toBe('On dates');
  });
});
