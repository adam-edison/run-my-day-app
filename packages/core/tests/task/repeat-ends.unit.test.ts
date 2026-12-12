import { describe, expect, it } from 'vitest';

import type { DayAndTimeHistory } from '../../src/day-and-time/day-and-time.domain';
import { toNextDueDate } from '../../src/task/next-due-date.helpers';
import { restartRecurringTask } from '../../src/task/task-progress.helpers';

describe('a repeat that ends on a date', () => {
  it('moves to the end date itself', () => {
    const next = toNextDueDate({
      repeat: {
        type: 'rule',
        rule: { frequency: 'weekly', interval: 1, days: [] },
        basis: 'dueDate',
        ifMissed: 'stayOverdue',
        ends: { type: 'onDate', date: '2026-06-08' },
      },
      dueDate: '2026-06-01',
      today: '2026-06-01',
      firstDayOfWeek: 'monday',
    });

    expect(next).toEqual({ type: 'next', date: '2026-06-08' });
  });

  it('has no next due date after the end date, so the completed task stays Done', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-05-20T10:00:00.000Z',
      notes: '',
      priority: 'none' as const,
      title: 'Physical therapy exercises',
      status: 'done' as const,
      due: { date: '2026-06-08', time: null },
      repeat: {
        type: 'rule' as const,
        rule: { frequency: 'weekly' as const, interval: 1, days: [] },
        basis: 'dueDate' as const,
        ifMissed: 'stayOverdue' as const,
        ends: { type: 'onDate' as const, date: '2026-06-14' },
      },
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Physical therapy exercises',
          estimateSeconds: 900,
          status: 'done' as const,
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

    expect(restartRecurringTask(task, { history, now: '2026-06-08T16:00:00.000Z' })).toBe(task);
  });
});

describe('a repeat that ends after a number of repeats', () => {
  it('moves to the next due date and counts one repeat fewer', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-05-20T10:00:00.000Z',
      notes: '',
      priority: 'none' as const,
      title: 'Take the antibiotic',
      status: 'done' as const,
      due: { date: '2026-06-01', time: null },
      repeat: {
        type: 'rule' as const,
        rule: { frequency: 'daily' as const, interval: 1 },
        basis: 'dueDate' as const,
        ifMissed: 'stayOverdue' as const,
        ends: { type: 'afterRepeats' as const, repeats: 2 },
      },
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Take the antibiotic',
          estimateSeconds: 60,
          status: 'done' as const,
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

    const restarted = restartRecurringTask(task, { history, now: '2026-06-01T16:00:00.000Z' });

    expect(restarted).toMatchObject({
      status: 'ready',
      due: { date: '2026-06-02', time: null },
      repeat: { ends: { type: 'afterRepeats', repeats: 1 } },
    });
  });

  it('leaves the task Done when its last repeat is completed', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-05-20T10:00:00.000Z',
      notes: '',
      priority: 'none' as const,
      title: 'Take the antibiotic',
      status: 'done' as const,
      due: { date: '2026-06-02', time: null },
      repeat: {
        type: 'rule' as const,
        rule: { frequency: 'daily' as const, interval: 1 },
        basis: 'dueDate' as const,
        ifMissed: 'stayOverdue' as const,
        ends: { type: 'afterRepeats' as const, repeats: 1 },
      },
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Take the antibiotic',
          estimateSeconds: 60,
          status: 'done' as const,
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

    expect(restartRecurringTask(task, { history, now: '2026-06-02T16:00:00.000Z' })).toBe(task);
  });
});
