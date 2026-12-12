import { describe, expect, it } from 'vitest';

import { toNextDueDate } from '../../src/task/next-due-date.helpers';

describe('a recurring task whose due date was moved by hand', () => {
  it('moves "Take out recycling", weekly from Thursday the 4th, to Thursday the 11th after a finish on Monday the 8th', () => {
    const next = toNextDueDate({
      repeat: {
        rule: { frequency: 'weekly', interval: 1, days: [] },
        basis: 'dueDate',
        startDate: '2026-06-04',
      },
      dueDate: '2026-06-08',
      today: '2026-06-08',
      firstDayOfWeek: 'monday',
    });

    expect(next).toBe('2026-06-11');
  });

  it('moves "Take out recycling", weekly from Thursday the 4th, to Thursday the 18th after a finish on Friday the 12th', () => {
    const next = toNextDueDate({
      repeat: {
        rule: { frequency: 'weekly', interval: 1, days: [] },
        basis: 'dueDate',
        startDate: '2026-06-04',
      },
      dueDate: '2026-06-12',
      today: '2026-06-12',
      firstDayOfWeek: 'monday',
    });

    expect(next).toBe('2026-06-18');
  });

  it('keeps every 7 days counting from Monday the 1st after its due date moves to Wednesday the 3rd', () => {
    const next = toNextDueDate({
      repeat: {
        rule: { frequency: 'daily', interval: 7 },
        basis: 'dueDate',
        startDate: '2026-06-01',
      },
      dueDate: '2026-06-03',
      today: '2026-06-03',
      firstDayOfWeek: 'monday',
    });

    expect(next).toBe('2026-06-08');
  });

  it('keeps "Monthly" on the 15th after its due date moves to the 17th', () => {
    const next = toNextDueDate({
      repeat: {
        rule: { frequency: 'monthly', interval: 1, on: null },
        basis: 'dueDate',
        startDate: '2026-06-15',
      },
      dueDate: '2026-07-17',
      today: '2026-07-17',
      firstDayOfWeek: 'monday',
    });

    expect(next).toBe('2026-08-15');
  });
});
