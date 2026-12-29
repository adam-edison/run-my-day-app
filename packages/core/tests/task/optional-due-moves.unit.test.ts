import { describe, expect, it } from 'vitest';

import type { DayAndTimeHistory } from '../../src/day-and-time/day-and-time.domain';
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

describe('a due date with "Skip it" or "Move it to the next day" that passes without a completion', () => {
  it('moves "Call the bank", one-time, to Tuesday 18:00 and keeps it Started with its done step', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-01T10:00:00.000Z',
      title: 'Call the bank',
      status: 'started' as const,
      priority: 'none' as const,
      notes: '',
      lastCompletedAt: null,
      completionCount: 0,
      due: { date: '2026-12-14', time: '18:00', isOptional: true },
      repeat: null,
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Find the account number',
          estimateSeconds: 120,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'done' as const,
          timeSpentSeconds: 120,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
    };

    const current = toCurrentTask(task, { history, now: '2026-12-15T15:00:00.000Z' });

    expect(current).toEqual({
      ...task,
      due: { date: '2026-12-15', time: '18:00', isOptional: true },
    });
  });

  it('moves a task repeating 2 days after completion to the next day and keeps its progress', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-01T10:00:00.000Z',
      title: 'Water the ferns',
      status: 'started' as const,
      priority: 'none' as const,
      notes: '',
      lastCompletedAt: null,
      completionCount: 0,
      due: { date: '2026-12-14', time: null, isOptional: true },
      repeat: {
        type: 'completionDate' as const,
        interval: 2,
        unit: 'days' as const,
        ends: { type: 'never' as const },
      },
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Water the ferns',
          estimateSeconds: 120,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'done' as const,
          timeSpentSeconds: 120,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
    };

    const current = toCurrentTask(task, { history, now: '2026-12-15T15:00:00.000Z' });

    expect(current).toEqual({ ...task, due: { date: '2026-12-15', time: null, isOptional: true } });
  });

  it('cancels "Watch the lecture" on Dec 19 after its last specific date, keeping Dec 18 and its repeat', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-01T10:00:00.000Z',
      title: 'Watch the lecture',
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      lastCompletedAt: null,
      completionCount: 0,
      due: { date: '2026-12-16', time: null, isOptional: true },
      repeat: { type: 'specificDates' as const, dates: ['2026-12-16', '2026-12-18'] },
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Watch the lecture',
          estimateSeconds: 3600,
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

    const current = toCurrentTask(task, { history, now: '2026-12-19T15:00:00.000Z' });

    expect([current.status, current.due?.date, current.repeat]).toEqual([
      'canceled',
      '2026-12-18',
      task.repeat,
    ]);
  });

  it('leaves a task with "Keep it overdue" where it is', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-01T10:00:00.000Z',
      title: 'Pay rent',
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      lastCompletedAt: null,
      completionCount: 0,
      due: { date: '2026-12-01', time: null, isOptional: false },
      repeat: null,
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Pay rent',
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

    expect(toCurrentTask(task, { history, now: '2026-12-15T15:00:00.000Z' })).toEqual(task);
  });
});
