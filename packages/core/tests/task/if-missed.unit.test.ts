import { describe, expect, it } from 'vitest';

import { toNextOccurrence } from '../../src/task/next-occurrence.helpers';

describe('the if missed setting', () => {
  it('moves "Push-ups", due Monday and completed on Friday, to Wednesday with Owe all and to next Monday with Stay overdue', () => {
    const rule = {
      frequency: 'weekly' as const,
      interval: 1,
      days: ['monday' as const, 'wednesday' as const, 'friday' as const],
    };
    const ends = { type: 'never' as const };

    const oweAll = toNextOccurrence({
      repeat: { type: 'dueDates', rule, ifMissed: 'oweAll', ends },
      dueDate: '2026-12-14',
      today: '2026-12-18',
      firstDayOfWeek: 'monday',
    });
    const stayOverdue = toNextOccurrence({
      repeat: { type: 'dueDates', rule, ifMissed: 'stayOverdue', ends },
      dueDate: '2026-12-14',
      today: '2026-12-18',
      firstDayOfWeek: 'monday',
    });

    expect([oweAll, stayOverdue]).toMatchObject([
      { type: 'moved', dueDate: '2026-12-16' },
      { type: 'moved', dueDate: '2026-12-21' },
    ]);
  });

  it('moves a Stay overdue task completed before its due date to the next date after the due date', () => {
    const next = toNextOccurrence({
      repeat: {
        type: 'dueDates',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ifMissed: 'stayOverdue',
        ends: { type: 'never' },
      },
      dueDate: '2026-12-16',
      today: '2026-12-15',
      firstDayOfWeek: 'monday',
    });

    expect(next).toMatchObject({ type: 'moved', dueDate: '2026-12-17' });
  });
});
