import { describe, expect, it } from 'vitest';

import { toNextOccurrence } from '../../src/task/next-occurrence.helpers';

describe('ends', () => {
  it('moves daily ending after 2 times from Dec 16 to Dec 17 with 1 done, then ends', () => {
    const first = toNextOccurrence({
      repeat: {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'afterCount', count: 2, completedCount: 0 },
      },
      dueDate: '2026-12-16',
      today: '2026-12-13',
      firstDayOfWeek: 'monday',
    });
    const second = toNextOccurrence({
      repeat: {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'afterCount', count: 2, completedCount: 1 },
      },
      dueDate: '2026-12-17',
      today: '2026-12-13',
      firstDayOfWeek: 'monday',
    });

    expect([first, second]).toEqual([
      {
        type: 'moved',
        dueDate: '2026-12-17',
        repeat: {
          type: 'dueDates',
          ifMissed: 'oweAll',
          rule: { frequency: 'daily', interval: 1, skipWeekends: false },
          ends: { type: 'afterCount', count: 2, completedCount: 1 },
        },
      },
      { type: 'ended' },
    ]);
  });

  it('moves daily ending on Dec 17 from Dec 16 to Dec 17, then ends', () => {
    const repeat = {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
      ends: { type: 'onDate' as const, date: '2026-12-17' },
    };

    const nextOccurrences = ['2026-12-16', '2026-12-17'].map(dueDate =>
      toNextOccurrence({ repeat, dueDate, today: '2026-12-13', firstDayOfWeek: 'monday' })
    );

    expect(nextOccurrences).toEqual([
      { type: 'moved', dueDate: '2026-12-17', repeat },
      { type: 'ended' },
    ]);
  });

  it('moves specific dates Dec 16 and Dec 18 from Dec 16 to Dec 18, then ends', () => {
    const repeat = { type: 'specificDates' as const, dates: ['2026-12-16', '2026-12-18'] };

    const nextOccurrences = ['2026-12-16', '2026-12-18'].map(dueDate =>
      toNextOccurrence({ repeat, dueDate, today: '2026-12-13', firstDayOfWeek: 'monday' })
    );

    expect(nextOccurrences).toEqual([
      { type: 'moved', dueDate: '2026-12-18', repeat },
      { type: 'ended' },
    ]);
  });

  it('ends 3 days after completion ending after 1 time at its first completion', () => {
    const next = toNextOccurrence({
      repeat: {
        type: 'completionDate',
        interval: 3,
        unit: 'days',
        ends: { type: 'afterCount', count: 1, completedCount: 0 },
      },
      dueDate: '2026-12-16',
      today: '2026-12-16',
      firstDayOfWeek: 'monday',
    });

    expect(next).toEqual({ type: 'ended' });
  });
});
