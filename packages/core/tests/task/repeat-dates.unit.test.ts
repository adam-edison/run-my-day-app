import { describe, expect, it } from 'vitest';

import { toNextDueDate } from '../../src/task/next-due-date.helpers';

describe('next due date from repeat dates March 3, April 19, and June 2', () => {
  it('moves from March 3 to April 19', () => {
    const next = toNextDueDate({
      repeat: {
        type: 'dates',
        dates: ['2026-03-03', '2026-04-19', '2026-06-02'],
        ifMissed: 'stayOverdue',
      },
      dueDate: '2026-03-03',
      today: '2026-03-03',
      firstDayOfWeek: 'monday',
    });

    expect(next).toEqual({ type: 'next', date: '2026-04-19' });
  });

  it('moves past a missed April 19 to June 2 when completed on May 1 with stay overdue', () => {
    const next = toNextDueDate({
      repeat: {
        type: 'dates',
        dates: ['2026-03-03', '2026-04-19', '2026-06-02'],
        ifMissed: 'stayOverdue',
      },
      dueDate: '2026-03-03',
      today: '2026-05-01',
      firstDayOfWeek: 'monday',
    });

    expect(next).toEqual({ type: 'next', date: '2026-06-02' });
  });

  it('moves to the missed April 19 when completed on May 1 with owe all', () => {
    const next = toNextDueDate({
      repeat: {
        type: 'dates',
        dates: ['2026-03-03', '2026-04-19', '2026-06-02'],
        ifMissed: 'oweAll',
      },
      dueDate: '2026-03-03',
      today: '2026-05-01',
      firstDayOfWeek: 'monday',
    });

    expect(next).toEqual({ type: 'next', date: '2026-04-19' });
  });

  it('has no next due date after June 2, the last date', () => {
    const next = toNextDueDate({
      repeat: {
        type: 'dates',
        dates: ['2026-03-03', '2026-04-19', '2026-06-02'],
        ifMissed: 'stayOverdue',
      },
      dueDate: '2026-06-02',
      today: '2026-06-02',
      firstDayOfWeek: 'monday',
    });

    expect(next).toEqual({ type: 'ended' });
  });
});
