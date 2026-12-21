import { describe, expect, it } from 'vitest';

import type { DayAndTimeHistory } from '../../src/day-and-time/day-and-time.domain';
import { restartRecurringTask } from '../../src/task/task-progress.helpers';

describe('a task that does not restart', () => {
  it('leaves a completed one-time task Done', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-05-20T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      title: 'Buy stamps',
      status: 'done' as const,
      priority: 'none' as const,
      notes: '',
      groups: [],
      due: { date: '2026-06-01', time: null, isOptional: false },
      repeat: null,
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Buy stamps',
          estimateSeconds: 1200,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'done' as const,
          timeSpentSeconds: 2100,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
    };
    const history: DayAndTimeHistory = [
      {
        effectiveFrom: '2026-01-01T00:00:00.000Z',
        timeZoneMode: 'fixed' as const,
        dayStartsAt: '04:00',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
    ];

    expect(restartRecurringTask(task, { history, now: '2026-06-04T16:00:00.000Z' })).toBe(task);
  });

  it('leaves an open recurring task as it is', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-05-20T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      title: 'Water plants',
      status: 'started' as const,
      priority: 'none' as const,
      notes: '',
      groups: [],
      due: { date: '2026-06-01', time: null, isOptional: false },
      repeat: {
        type: 'dueDates' as const,
        ifMissed: 'oweAll' as const,
        rule: { frequency: 'weekly' as const, interval: 1, days: ['monday' as const] },
        ends: { type: 'never' as const },
      },
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Water plants',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'ready' as const,
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
    };
    const history: DayAndTimeHistory = [
      {
        effectiveFrom: '2026-01-01T00:00:00.000Z',
        timeZoneMode: 'fixed' as const,
        dayStartsAt: '04:00',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
    ];

    expect(restartRecurringTask(task, { history, now: '2026-06-04T16:00:00.000Z' })).toBe(task);
  });
});
