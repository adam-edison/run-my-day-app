import { describe, expect, it } from 'vitest';

import type { DayAndTimeHistory } from '../../src/day-and-time/day-and-time.domain';
import {
  completeAllSteps,
  restartRecurringTask,
  toStatusAfterSteps,
} from '../../src/task/task-progress.helpers';

describe('a canceled recurring task', () => {
  it('stays Canceled and due Monday with its repeat when canceled on Monday', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      title: 'Stretch',
      status: 'canceled' as const,
      priority: 'none' as const,
      notes: '',
      groups: [],
      due: { date: '2026-12-14', time: null, isOptional: false },
      repeat: {
        type: 'dueDates' as const,
        ifMissed: 'oweAll' as const,
        rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
        ends: { type: 'never' as const },
      },
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Stretch',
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

    const restarted = restartRecurringTask(task, { history, now: '2026-12-14T16:00:00.000Z' });

    expect(restarted).toEqual({
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      title: 'Stretch',
      status: 'canceled',
      priority: 'none',
      notes: '',
      groups: [],
      due: { date: '2026-12-14', time: null, isOptional: false },
      repeat: {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'never' },
      },
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Stretch',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'ready',
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
    });
  });

  it('is next due Tuesday when set back to Ready and completed on Tuesday', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      title: 'Stretch',
      status: 'canceled' as const,
      priority: 'none' as const,
      notes: '',
      groups: [],
      due: { date: '2026-12-14', time: null, isOptional: false },
      repeat: {
        type: 'dueDates' as const,
        ifMissed: 'oweAll' as const,
        rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
        ends: { type: 'never' as const },
      },
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Stretch',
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

    const steps = completeAllSteps(task.steps, task.groups);
    const status = toStatusAfterSteps(steps, 'ready');
    const completed = { ...task, status, steps };

    const restarted = restartRecurringTask(completed, {
      history,
      now: '2026-12-15T16:00:00.000Z',
    });

    expect(status).toBe('done');
    expect([restarted.status, restarted.due, restarted.repeat]).toEqual([
      'ready',
      { date: '2026-12-15', time: null, isOptional: false },
      {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'never' },
      },
    ]);
  });
});
