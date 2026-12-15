import { describe, expect, it } from 'vitest';

import { toNextOccurrence } from '../../src/task/next-occurrence.helpers';

describe('months after completion', () => {
  it('moves "Pay card", 1 month after, completed January 31, 2027, to February 28, 2027', () => {
    const repeat = {
      type: 'completionDate' as const,
      interval: 1,
      unit: 'months' as const,
      ends: { type: 'never' as const },
    };

    const next = toNextOccurrence({
      repeat,
      dueDate: '2027-01-31',
      today: '2027-01-31',
      firstDayOfWeek: 'monday',
    });

    expect(next).toEqual({ type: 'moved', dueDate: '2027-02-28', repeat });
  });

  it('moves "Pay card", 1 month after, completed January 31, 2028, to February 29, 2028', () => {
    const repeat = {
      type: 'completionDate' as const,
      interval: 1,
      unit: 'months' as const,
      ends: { type: 'never' as const },
    };

    const next = toNextOccurrence({
      repeat,
      dueDate: '2028-01-31',
      today: '2028-01-31',
      firstDayOfWeek: 'monday',
    });

    expect(next).toEqual({ type: 'moved', dueDate: '2028-02-29', repeat });
  });
});

describe('years after completion', () => {
  it('moves a 1 year after repeat completed February 29, 2028 to February 28, 2029', () => {
    const repeat = {
      type: 'completionDate' as const,
      interval: 1,
      unit: 'years' as const,
      ends: { type: 'never' as const },
    };

    const next = toNextOccurrence({
      repeat,
      dueDate: '2028-02-29',
      today: '2028-02-29',
      firstDayOfWeek: 'monday',
    });

    expect(next).toEqual({ type: 'moved', dueDate: '2029-02-28', repeat });
  });
});
