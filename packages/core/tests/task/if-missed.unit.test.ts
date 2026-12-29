import { describe, expect, it } from 'vitest';

import { toNextOccurrence } from '../../src/task/next-occurrence.helpers';

describe('the choices "Keep them all" and "Keep just one"', () => {
  it('moves "Push-ups", due Monday and completed on Friday, to Wednesday with "Keep them all" and to next Monday with "Keep just one"', () => {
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

  it('moves a task with "Keep just one" completed before its due date to the next date after the due date', () => {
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
