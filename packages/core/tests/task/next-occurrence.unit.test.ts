import { describe, expect, it } from 'vitest';

import { toNextOccurrence } from '../../src/task/next-occurrence.helpers';

describe('"Water plants", due Monday the 1st, by due dates or by completion date', () => {
  it('moves weekly on Monday to Monday the 8th, whether finished on time, late, or early', () => {
    const repeat = {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: { frequency: 'weekly' as const, interval: 1, days: ['monday' as const] },
      ends: { type: 'never' as const },
    };

    const nextDates = ['2026-06-01', '2026-06-04', '2026-05-30'].map(today =>
      toNextOccurrence({ repeat, dueDate: '2026-06-01', today, firstDayOfWeek: 'monday' })
    );

    expect(nextDates).toEqual([
      { type: 'moved', dueDate: '2026-06-08', repeat },
      { type: 'moved', dueDate: '2026-06-08', repeat },
      { type: 'moved', dueDate: '2026-06-08', repeat },
    ]);
  });

  it('moves 7 days after completion to the 8th on time, the 11th when late, and the 6th when early', () => {
    const repeat = {
      type: 'completionDate' as const,
      interval: 7,
      unit: 'days' as const,
      ends: { type: 'never' as const },
    };

    const nextDates = ['2026-06-01', '2026-06-04', '2026-05-30'].map(today =>
      toNextOccurrence({ repeat, dueDate: '2026-06-01', today, firstDayOfWeek: 'monday' })
    );

    expect(nextDates).toEqual([
      { type: 'moved', dueDate: '2026-06-08', repeat },
      { type: 'moved', dueDate: '2026-06-11', repeat },
      { type: 'moved', dueDate: '2026-06-06', repeat },
    ]);
  });
});

describe('finishing late by due dates', () => {
  it('moves "Stretch", daily, due Thursday Dec 10 and completed Sunday Dec 13, to Friday Dec 11', () => {
    const repeat = {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
      ends: { type: 'never' as const },
    };

    const next = toNextOccurrence({
      repeat,
      dueDate: '2026-12-10',
      today: '2026-12-13',
      firstDayOfWeek: 'monday',
    });

    expect(next).toEqual({ type: 'moved', dueDate: '2026-12-11', repeat });
  });

  it('moves "Rent", monthly on the 1st, due December 1 and completed December 3, to January 1', () => {
    const repeat = {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: { frequency: 'monthly' as const, interval: 1, on: { type: 'day' as const, day: 1 } },
      ends: { type: 'never' as const },
    };

    const next = toNextOccurrence({
      repeat,
      dueDate: '2026-12-01',
      today: '2026-12-03',
      firstDayOfWeek: 'monday',
    });

    expect(next).toEqual({ type: 'moved', dueDate: '2027-01-01', repeat });
  });
});

describe('moving the due date', () => {
  it('moves "Take out recycling", weekly on Thursday, from Friday the 12th to Thursday the 18th', () => {
    const repeat = {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: { frequency: 'weekly' as const, interval: 1, days: ['thursday' as const] },
      ends: { type: 'never' as const },
    };

    const next = toNextOccurrence({
      repeat,
      dueDate: '2026-06-12',
      today: '2026-06-12',
      firstDayOfWeek: 'monday',
    });

    expect(next).toEqual({ type: 'moved', dueDate: '2026-06-18', repeat });
  });

  it('moves "Sprint review", every 2 weeks on Monday, from Monday Jan 4 to Monday Jan 18', () => {
    const repeat = {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: { frequency: 'weekly' as const, interval: 2, days: ['monday' as const] },
      ends: { type: 'never' as const },
    };

    const next = toNextOccurrence({
      repeat,
      dueDate: '2027-01-04',
      today: '2027-01-04',
      firstDayOfWeek: 'monday',
    });

    expect(next).toEqual({ type: 'moved', dueDate: '2027-01-18', repeat });
  });
});
