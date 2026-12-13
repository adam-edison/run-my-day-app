import { describe, expect, it } from 'vitest';

import { toNextDueDate } from '../../src/task/next-due-date.helpers';

describe('a recurring task whose due date was moved by hand', () => {
  it('moves "Take out recycling", weekly on Thursday, to Thursday the 11th after a finish on Monday the 8th', () => {
    const next = toNextDueDate({
      repeat: {
        rule: { frequency: 'weekly', interval: 1, days: ['thursday'] },
        startDate: '2026-06-04',
      },
      dueDate: '2026-06-08',
      today: '2026-06-08',
      firstDayOfWeek: 'monday',
    });

    expect(next).toBe('2026-06-11');
  });

  it('moves "Take out recycling", weekly on Thursday, to Thursday the 18th after a finish on Friday the 12th', () => {
    const next = toNextDueDate({
      repeat: {
        rule: { frequency: 'weekly', interval: 1, days: ['thursday'] },
        startDate: '2026-06-04',
      },
      dueDate: '2026-06-12',
      today: '2026-06-12',
      firstDayOfWeek: 'monday',
    });

    expect(next).toBe('2026-06-18');
  });

  it('keeps weekly on Monday after its due date moves from Monday the 1st to Wednesday the 3rd', () => {
    const next = toNextDueDate({
      repeat: {
        rule: { frequency: 'weekly', interval: 1, days: ['monday'] },
        startDate: '2026-06-01',
      },
      dueDate: '2026-06-03',
      today: '2026-06-03',
      firstDayOfWeek: 'monday',
    });

    expect(next).toBe('2026-06-08');
  });

  it('keeps monthly on the 15th after its due date moves to the 17th', () => {
    const next = toNextDueDate({
      repeat: {
        rule: { frequency: 'monthly', interval: 1, on: { type: 'day', day: 15 } },
        startDate: '2026-06-15',
      },
      dueDate: '2026-07-17',
      today: '2026-07-17',
      firstDayOfWeek: 'monday',
    });

    expect(next).toBe('2026-08-15');
  });

  it('keeps every 2 weeks on Monday on its weeks when the due date moved before the start date', () => {
    const next = toNextDueDate({
      repeat: {
        rule: { frequency: 'weekly', interval: 2, days: ['monday'] },
        startDate: '2026-12-28',
      },
      dueDate: '2026-12-10',
      today: '2026-12-10',
      firstDayOfWeek: 'monday',
    });

    expect(next).toBe('2026-12-14');
  });
});
