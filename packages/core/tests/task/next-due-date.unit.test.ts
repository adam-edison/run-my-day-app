import { describe, expect, it } from 'vitest';

import { toNextDueDate } from '../../src/task/next-due-date.helpers';

describe('"Water plants", due Monday the 1st', () => {
  it('moves to Monday the 8th when finished on time, weekly on Monday', () => {
    const next = toNextDueDate({
      repeat: {
        rule: { frequency: 'weekly', interval: 1, days: ['monday'] },
        startDate: '2026-06-01',
      },
      dueDate: '2026-06-01',
      today: '2026-06-01',
      firstDayOfWeek: 'monday',
    });

    expect(next).toBe('2026-06-08');
  });

  it('moves to Monday the 8th, 4 days later, when finished late on Thursday the 4th, weekly on Monday', () => {
    const next = toNextDueDate({
      repeat: {
        rule: { frequency: 'weekly', interval: 1, days: ['monday'] },
        startDate: '2026-06-01',
      },
      dueDate: '2026-06-01',
      today: '2026-06-04',
      firstDayOfWeek: 'monday',
    });

    expect(next).toBe('2026-06-08');
  });

  it('moves to Monday the 8th, 9 days later, when finished early on Saturday the 30th, weekly on Monday', () => {
    const next = toNextDueDate({
      repeat: {
        rule: { frequency: 'weekly', interval: 1, days: ['monday'] },
        startDate: '2026-06-01',
      },
      dueDate: '2026-06-01',
      today: '2026-05-30',
      firstDayOfWeek: 'monday',
    });

    expect(next).toBe('2026-06-08');
  });

  it('moves to Monday the 8th when finished on Tuesday the 2nd, weekly on Monday', () => {
    const next = toNextDueDate({
      repeat: {
        rule: { frequency: 'weekly', interval: 1, days: ['monday'] },
        startDate: '2026-06-01',
      },
      dueDate: '2026-06-01',
      today: '2026-06-02',
      firstDayOfWeek: 'monday',
    });

    expect(next).toBe('2026-06-08');
  });

  it('moves to Monday the 8th when finished on time, 7 days after completion', () => {
    const next = toNextDueDate({
      repeat: {
        rule: { frequency: 'afterCompletion', interval: 7, unit: 'days' },
        startDate: '2026-06-01',
      },
      dueDate: '2026-06-01',
      today: '2026-06-01',
      firstDayOfWeek: 'monday',
    });

    expect(next).toBe('2026-06-08');
  });

  it('moves to Thursday the 11th when finished late on Thursday the 4th, 7 days after completion', () => {
    const next = toNextDueDate({
      repeat: {
        rule: { frequency: 'afterCompletion', interval: 7, unit: 'days' },
        startDate: '2026-06-01',
      },
      dueDate: '2026-06-01',
      today: '2026-06-04',
      firstDayOfWeek: 'monday',
    });

    expect(next).toBe('2026-06-11');
  });

  it('moves to Saturday the 6th when finished early on Saturday the 30th, 7 days after completion', () => {
    const next = toNextDueDate({
      repeat: {
        rule: { frequency: 'afterCompletion', interval: 7, unit: 'days' },
        startDate: '2026-06-01',
      },
      dueDate: '2026-06-01',
      today: '2026-05-30',
      firstDayOfWeek: 'monday',
    });

    expect(next).toBe('2026-06-06');
  });

  it('moves to Saturday the 19th when watered on Saturday the 12th while due Wednesday the 30th, 7 days after completion', () => {
    const next = toNextDueDate({
      repeat: {
        rule: { frequency: 'afterCompletion', interval: 7, unit: 'days' },
        startDate: '2026-12-02',
      },
      dueDate: '2026-12-30',
      today: '2026-12-12',
      firstDayOfWeek: 'monday',
    });

    expect(next).toBe('2026-12-19');
  });
});
