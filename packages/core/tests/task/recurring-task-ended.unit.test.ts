import { describe, expect, it } from 'vitest';

import type { DayAndTimeHistory } from '../../src/day-and-time/day-and-time.domain';
import { restartRecurringTask } from '../../src/task/task-progress.helpers';

describe('a recurring task at the end of its repeat', () => {
  it('counts each completion, then stays Done with its due date unchanged and its repeat removed', () => {
    const history: DayAndTimeHistory = [
      {
        effectiveFrom: '2026-01-01T00:00:00.000Z',
        timeZoneMode: 'fixed' as const,
        dayStartsAt: '04:00',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
    ];
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-01T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      title: 'Take antibiotics',
      status: 'done' as const,
      priority: 'none' as const,
      notes: '',
      due: { date: '2026-12-16', time: null, isOptional: false },
      repeat: {
        type: 'dueDates' as const,
        ifMissed: 'oweAll' as const,
        rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
        ends: { type: 'afterCount' as const, count: 2, completedCount: 0 },
      },
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Take antibiotics',
          estimateSeconds: 60,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'done' as const,
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
    };

    const restarted = restartRecurringTask(task, { history, now: '2026-12-16T15:00:00.000Z' });
    const lastCompleted = { ...restarted, status: 'done' as const };
    const ended = restartRecurringTask(lastCompleted, {
      history,
      now: '2026-12-17T15:00:00.000Z',
    });

    expect([restarted.status, restarted.due, restarted.repeat]).toEqual([
      'ready',
      { date: '2026-12-17', time: null, isOptional: false },
      {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'afterCount', count: 2, completedCount: 1 },
      },
    ]);
    expect(ended).toEqual({ ...lastCompleted, repeat: null });
  });
});
