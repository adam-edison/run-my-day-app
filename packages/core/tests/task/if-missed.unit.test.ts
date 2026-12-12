import { describe, expect, it } from 'vitest';

import type { DayAndTimeHistory } from '../../src/day-and-time/day-and-time.domain';
import { toNextDueDate } from '../../src/task/next-due-date.helpers';
import { moveOnMissedTask } from '../../src/task/task-progress.helpers';

describe('"Push-ups", weekly on Monday, Wednesday, and Friday, overdue from Monday on Friday', () => {
  it('moves to next Monday when completed on Friday with stay overdue', () => {
    const next = toNextDueDate({
      repeat: {
        type: 'rule',
        rule: { frequency: 'weekly', interval: 1, days: ['monday', 'wednesday', 'friday'] },
        basis: 'dueDate',
        ifMissed: 'stayOverdue',
        ends: { type: 'never' },
      },
      dueDate: '2026-06-01',
      today: '2026-06-05',
      firstDayOfWeek: 'monday',
    });

    expect(next).toEqual({ type: 'next', date: '2026-06-08' });
  });

  it('moves to the missed Wednesday when completed on Friday with owe all', () => {
    const next = toNextDueDate({
      repeat: {
        type: 'rule',
        rule: { frequency: 'weekly', interval: 1, days: ['monday', 'wednesday', 'friday'] },
        basis: 'dueDate',
        ifMissed: 'oweAll',
        ends: { type: 'never' },
      },
      dueDate: '2026-06-01',
      today: '2026-06-05',
      firstDayOfWeek: 'monday',
    });

    expect(next).toEqual({ type: 'next', date: '2026-06-03' });
  });

  it('is due Friday on Friday with move on, after each missed day ended', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-05-20T10:00:00.000Z',
      notes: '',
      priority: 'none' as const,
      title: 'Push-ups',
      status: 'ready' as const,
      due: { date: '2026-06-01', time: null },
      repeat: {
        type: 'rule' as const,
        rule: {
          frequency: 'weekly' as const,
          interval: 1,
          days: ['monday' as const, 'wednesday' as const, 'friday' as const],
        },
        basis: 'dueDate' as const,
        ifMissed: 'moveOn' as const,
        ends: { type: 'never' as const },
      },
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Push-ups',
          estimateSeconds: 600,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const history: DayAndTimeHistory = [
      {
        effectiveFrom: '2026-01-01T00:00:00.000Z',
        dayStartsAt: '04:00',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
    ];

    const moved = moveOnMissedTask(task, { history, now: '2026-06-05T14:00:00.000Z' });

    expect(moved).toEqual({ ...task, due: { date: '2026-06-05', time: null } });
  });
});

describe('move on at the end of the day', () => {
  it('keeps a task due Monday at 3:00 on calendar Tuesday, before the day starts at 4:00', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-05-20T10:00:00.000Z',
      notes: '',
      priority: 'none' as const,
      title: 'Push-ups',
      status: 'ready' as const,
      due: { date: '2026-06-01', time: null },
      repeat: {
        type: 'rule' as const,
        rule: { frequency: 'daily' as const, interval: 1 },
        basis: 'dueDate' as const,
        ifMissed: 'moveOn' as const,
        ends: { type: 'never' as const },
      },
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Push-ups',
          estimateSeconds: 600,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const history: DayAndTimeHistory = [
      {
        effectiveFrom: '2026-01-01T00:00:00.000Z',
        dayStartsAt: '04:00',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
    ];

    expect(moveOnMissedTask(task, { history, now: '2026-06-02T07:00:00.000Z' })).toBe(task);
  });

  it('leaves a missed stay overdue task overdue', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-05-20T10:00:00.000Z',
      notes: '',
      priority: 'none' as const,
      title: 'Push-ups',
      status: 'ready' as const,
      due: { date: '2026-06-01', time: null },
      repeat: {
        type: 'rule' as const,
        rule: { frequency: 'daily' as const, interval: 1 },
        basis: 'dueDate' as const,
        ifMissed: 'stayOverdue' as const,
        ends: { type: 'never' as const },
      },
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Push-ups',
          estimateSeconds: 600,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const history: DayAndTimeHistory = [
      {
        effectiveFrom: '2026-01-01T00:00:00.000Z',
        dayStartsAt: '04:00',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
    ];

    expect(moveOnMissedTask(task, { history, now: '2026-06-05T14:00:00.000Z' })).toBe(task);
  });
});
