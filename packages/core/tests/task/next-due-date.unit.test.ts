import { describe, expect, it } from 'vitest';

import { toNextDueDate } from '../../src/task/next-due-date.helpers';

describe('"Water plants", every 7 days, due Monday the 1st', () => {
  it('moves to Monday the 8th when finished on time by due date', () => {
    const next = toNextDueDate({
      repeat: {
        rule: { frequency: 'daily', interval: 7 },
        basis: 'dueDate',
        startDate: '2026-06-01',
      },
      dueDate: '2026-06-01',
      today: '2026-06-01',
      firstDayOfWeek: 'monday',
    });

    expect(next).toBe('2026-06-08');
  });

  it('moves to Monday the 8th, 4 days later, when finished late on Thursday the 4th by due date', () => {
    const next = toNextDueDate({
      repeat: {
        rule: { frequency: 'daily', interval: 7 },
        basis: 'dueDate',
        startDate: '2026-06-01',
      },
      dueDate: '2026-06-01',
      today: '2026-06-04',
      firstDayOfWeek: 'monday',
    });

    expect(next).toBe('2026-06-08');
  });

  it('moves to Monday the 8th, 9 days later, when finished early on Saturday the 30th by due date', () => {
    const next = toNextDueDate({
      repeat: {
        rule: { frequency: 'daily', interval: 7 },
        basis: 'dueDate',
        startDate: '2026-06-01',
      },
      dueDate: '2026-06-01',
      today: '2026-05-30',
      firstDayOfWeek: 'monday',
    });

    expect(next).toBe('2026-06-08');
  });

  it('moves to Monday the 8th when finished on time by completion date', () => {
    const next = toNextDueDate({
      repeat: {
        rule: { frequency: 'daily', interval: 7 },
        basis: 'completionDate',
        startDate: '2026-06-01',
      },
      dueDate: '2026-06-01',
      today: '2026-06-01',
      firstDayOfWeek: 'monday',
    });

    expect(next).toBe('2026-06-08');
  });

  it('moves to Thursday the 11th, 7 days later, when finished late on Thursday the 4th by completion date', () => {
    const next = toNextDueDate({
      repeat: {
        rule: { frequency: 'daily', interval: 7 },
        basis: 'completionDate',
        startDate: '2026-06-01',
      },
      dueDate: '2026-06-01',
      today: '2026-06-04',
      firstDayOfWeek: 'monday',
    });

    expect(next).toBe('2026-06-11');
  });

  it('moves to Saturday the 6th, 7 days later, when finished early on Saturday the 30th by completion date', () => {
    const next = toNextDueDate({
      repeat: {
        rule: { frequency: 'daily', interval: 7 },
        basis: 'completionDate',
        startDate: '2026-06-01',
      },
      dueDate: '2026-06-01',
      today: '2026-05-30',
      firstDayOfWeek: 'monday',
    });

    expect(next).toBe('2026-06-06');
  });

  it('moves to Saturday the 19th, 7 days later, when watered on Saturday the 12th while due Wednesday the 30th by completion date', () => {
    const next = toNextDueDate({
      repeat: {
        rule: { frequency: 'daily', interval: 7 },
        basis: 'completionDate',
        startDate: '2026-12-02',
      },
      dueDate: '2026-12-30',
      today: '2026-12-12',
      firstDayOfWeek: 'monday',
    });

    expect(next).toBe('2026-12-19');
  });
});
