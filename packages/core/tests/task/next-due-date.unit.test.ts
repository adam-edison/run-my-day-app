import { describe, expect, it } from 'vitest';

import { toNextDueDate } from '../../src/task/next-due-date.helpers';

describe('"Water plants", every 7 days, due Monday the 1st', () => {
  it('moves to Monday the 8th when finished on time by due date', () => {
    const next = toNextDueDate({
      repeat: {
        type: 'rule',
        rule: { frequency: 'daily', interval: 7 },
        basis: 'dueDate',
        ifMissed: 'stayOverdue',
        ends: { type: 'never' },
      },
      dueDate: '2026-06-01',
      today: '2026-06-01',
      firstDayOfWeek: 'monday',
    });

    expect(next).toEqual({ type: 'next', date: '2026-06-08' });
  });

  it('moves to Monday the 8th, 4 days later, when finished late on Thursday the 4th by due date', () => {
    const next = toNextDueDate({
      repeat: {
        type: 'rule',
        rule: { frequency: 'daily', interval: 7 },
        basis: 'dueDate',
        ifMissed: 'stayOverdue',
        ends: { type: 'never' },
      },
      dueDate: '2026-06-01',
      today: '2026-06-04',
      firstDayOfWeek: 'monday',
    });

    expect(next).toEqual({ type: 'next', date: '2026-06-08' });
  });

  it('moves to Monday the 8th, 9 days later, when finished early on Saturday the 30th by due date', () => {
    const next = toNextDueDate({
      repeat: {
        type: 'rule',
        rule: { frequency: 'daily', interval: 7 },
        basis: 'dueDate',
        ifMissed: 'stayOverdue',
        ends: { type: 'never' },
      },
      dueDate: '2026-06-01',
      today: '2026-05-30',
      firstDayOfWeek: 'monday',
    });

    expect(next).toEqual({ type: 'next', date: '2026-06-08' });
  });

  it('moves to Monday the 8th when finished on time by completion date', () => {
    const next = toNextDueDate({
      repeat: {
        type: 'rule',
        rule: { frequency: 'daily', interval: 7 },
        basis: 'completionDate',
        ifMissed: 'stayOverdue',
        ends: { type: 'never' },
      },
      dueDate: '2026-06-01',
      today: '2026-06-01',
      firstDayOfWeek: 'monday',
    });

    expect(next).toEqual({ type: 'next', date: '2026-06-08' });
  });

  it('moves to Thursday the 11th, 7 days later, when finished late on Thursday the 4th by completion date', () => {
    const next = toNextDueDate({
      repeat: {
        type: 'rule',
        rule: { frequency: 'daily', interval: 7 },
        basis: 'completionDate',
        ifMissed: 'stayOverdue',
        ends: { type: 'never' },
      },
      dueDate: '2026-06-01',
      today: '2026-06-04',
      firstDayOfWeek: 'monday',
    });

    expect(next).toEqual({ type: 'next', date: '2026-06-11' });
  });

  it('moves to Saturday the 6th, 7 days later, when finished early on Saturday the 30th by completion date', () => {
    const next = toNextDueDate({
      repeat: {
        type: 'rule',
        rule: { frequency: 'daily', interval: 7 },
        basis: 'completionDate',
        ifMissed: 'stayOverdue',
        ends: { type: 'never' },
      },
      dueDate: '2026-06-01',
      today: '2026-05-30',
      firstDayOfWeek: 'monday',
    });

    expect(next).toEqual({ type: 'next', date: '2026-06-06' });
  });
});
