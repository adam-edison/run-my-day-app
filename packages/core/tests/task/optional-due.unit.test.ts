import { describe, expect, it } from 'vitest';

import type { DayAndTimeHistory } from '../../src/day-and-time/day-and-time.domain';
import { toDueStatus } from '../../src/task/due-status.helpers';
import { toCurrentTask } from '../../src/task/optional-due.helpers';

const history: DayAndTimeHistory = [
  {
    effectiveFrom: '2026-12-01T00:00:00.000Z',
    dayStartsAt: '04:00',
    timeZoneMode: 'fixed',
    timeZone: 'America/New_York',
    firstDayOfWeek: 'monday',
  },
];

describe('a due date with "Skip it" or "Move it to the next day"', () => {
  it('never makes "Call the bank" overdue, after its time or after its date', () => {
    const afterTime = toDueStatus({
      due: { date: '2026-12-14', time: '08:00', isOptional: true },
      history,
      now: '2026-12-14T15:00:00.000Z',
    });
    const afterDate = toDueStatus({
      due: { date: '2026-12-14', time: null, isOptional: true },
      history,
      now: '2026-12-16T15:00:00.000Z',
    });

    expect([afterTime, afterDate]).toEqual(['dueToday', 'dueToday']);
  });

  it('moves "Stretch", weekly on Mon, Wed, and Fri, to Wednesday on Tuesday and to Friday on Thursday, Ready with fresh steps', () => {
    const stretch = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-01T10:00:00.000Z',
      title: 'Stretch',
      status: 'started' as const,
      priority: 'none' as const,
      notes: '',
      lastCompletedAt: null,
      completionCount: 0,
      due: { date: '2026-12-14', time: null, isOptional: true },
      repeat: {
        type: 'dueDates' as const,
        rule: {
          frequency: 'weekly' as const,
          interval: 1,
          days: ['monday' as const, 'wednesday' as const, 'friday' as const],
        },
        ifMissed: 'oweAll' as const,
        ends: { type: 'never' as const },
      },
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Hamstrings',
          estimateSeconds: 60,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'done' as const,
          timeSpentSeconds: 60,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
    };

    const tuesday = toCurrentTask(stretch, { history, now: '2026-12-15T15:00:00.000Z' });
    const thursday = toCurrentTask(stretch, { history, now: '2026-12-17T15:00:00.000Z' });

    expect([tuesday.due?.date, tuesday.status, tuesday.steps[0]?.status]).toEqual([
      '2026-12-16',
      'ready',
      'ready',
    ]);
    expect([thursday.due?.date, thursday.repeat]).toEqual(['2026-12-18', stretch.repeat]);
  });

  it('moves an Inbox task to its next date and keeps it in Inbox', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-01T10:00:00.000Z',
      title: 'Clean the gutters',
      status: 'inbox' as const,
      priority: 'none' as const,
      notes: '',
      lastCompletedAt: null,
      completionCount: 0,
      due: { date: '2026-12-14', time: null, isOptional: true },
      repeat: {
        type: 'dueDates' as const,
        rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
        ifMissed: 'oweAll' as const,
        ends: { type: 'afterCount' as const, count: 3, completedCount: 0 },
      },
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Clean the gutters',
          estimateSeconds: 600,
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

    const current = toCurrentTask(task, { history, now: '2026-12-20T15:00:00.000Z' });

    expect([current.due?.date, current.status, current.repeat]).toEqual([
      '2026-12-20',
      'inbox',
      task.repeat,
    ]);
  });
});
