import { describe, expect, it } from 'vitest';

import type { DayAndTimeHistory } from '../../src/day-and-time/day-and-time.domain';
import { restartRecurringTask } from '../../src/task/task-progress.helpers';

describe('a completed recurring task', () => {
  it('gets the Ready status, its next due date, and its steps back at Ready', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-05-20T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      title: 'Water plants',
      status: 'done' as const,
      priority: 'none' as const,
      notes: '',
      groups: [],
      due: { date: '2026-06-01', time: '08:00', isOptional: false },
      repeat: {
        type: 'dueDates' as const,
        ifMissed: 'oweAll' as const,
        rule: { frequency: 'weekly' as const, interval: 1, days: ['monday' as const] },
        ends: { type: 'never' as const },
      },
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Fill the can',
          estimateSeconds: 120,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'done' as const,
          timeSpentSeconds: 180,
          finishedRounds: 0,
          finishedLoops: 0,
        },
        {
          id: '8a2d3e4f-5c6b-4d7e-9f0a-1b2c3d4e5f60',
          title: 'Water',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'skipped' as const,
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

    const restarted = restartRecurringTask(task, { history, now: '2026-06-04T16:00:00.000Z' });

    expect(restarted).toEqual({
      ...task,
      status: 'ready',
      due: { date: '2026-06-08', time: '08:00', isOptional: false },
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Fill the can',
          estimateSeconds: 120,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'ready',
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
        },
        {
          id: '8a2d3e4f-5c6b-4d7e-9f0a-1b2c3d4e5f60',
          title: 'Water',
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

  it('counts a completion at 1:00 on calendar Friday as Thursday when the day starts at 4:00', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-05-20T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      title: 'Water plants',
      status: 'done' as const,
      priority: 'none' as const,
      notes: '',
      groups: [],
      due: { date: '2026-06-01', time: null, isOptional: false },
      repeat: {
        type: 'completionDate' as const,
        interval: 7,
        unit: 'days' as const,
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
          status: 'done' as const,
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

    const restarted = restartRecurringTask(task, { history, now: '2026-06-05T05:00:00.000Z' });

    expect(restarted.due).toEqual({ date: '2026-06-11', time: null, isOptional: false });
  });

  it('keeps the due time: "Vitamins", daily, due Monday 08:00 and completed Monday, is next due Tuesday 08:00', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-01T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      title: 'Vitamins',
      status: 'done' as const,
      priority: 'none' as const,
      notes: '',
      groups: [],
      due: { date: '2026-12-14', time: '08:00', isOptional: false },
      repeat: {
        type: 'dueDates' as const,
        ifMissed: 'oweAll' as const,
        rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
        ends: { type: 'never' as const },
      },
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Vitamins',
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
    const history: DayAndTimeHistory = [
      {
        effectiveFrom: '2026-01-01T00:00:00.000Z',
        timeZoneMode: 'fixed' as const,
        dayStartsAt: '04:00',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
    ];

    const restarted = restartRecurringTask(task, { history, now: '2026-12-14T14:00:00.000Z' });

    expect(restarted.due).toEqual({ date: '2026-12-15', time: '08:00', isOptional: false });
  });
});
