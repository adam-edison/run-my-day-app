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

describe('an optional due date', () => {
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
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Hamstrings',
          estimateSeconds: 60,
          status: 'done' as const,
          timeSpentSeconds: 60,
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

  it('moves a Backlog task to its next date and keeps it in Backlog', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-01T10:00:00.000Z',
      title: 'Clean the gutters',
      status: 'backlog' as const,
      priority: 'none' as const,
      due: { date: '2026-12-14', time: null, isOptional: true },
      repeat: {
        type: 'dueDates' as const,
        rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
        ifMissed: 'oweAll' as const,
        ends: { type: 'afterCount' as const, count: 3, completedCount: 0 },
      },
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Clean the gutters',
          estimateSeconds: 600,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };

    const current = toCurrentTask(task, { history, now: '2026-12-20T15:00:00.000Z' });

    expect([current.due?.date, current.status, current.repeat]).toEqual([
      '2026-12-20',
      'backlog',
      task.repeat,
    ]);
  });

  it('moves "Call the bank", one-time, to Tuesday 18:00 and keeps it Started with its done step', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-01T10:00:00.000Z',
      title: 'Call the bank',
      status: 'started' as const,
      priority: 'none' as const,
      due: { date: '2026-12-14', time: '18:00', isOptional: true },
      repeat: null,
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Find the account number',
          estimateSeconds: 120,
          status: 'done' as const,
          timeSpentSeconds: 120,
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
      due: { date: '2026-12-14', time: null, isOptional: true },
      repeat: {
        type: 'completionDate' as const,
        interval: 2,
        unit: 'days' as const,
        ends: { type: 'never' as const },
      },
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Water the ferns',
          estimateSeconds: 120,
          status: 'done' as const,
          timeSpentSeconds: 120,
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
      due: { date: '2026-12-16', time: null, isOptional: true },
      repeat: { type: 'specificDates' as const, dates: ['2026-12-16', '2026-12-18'] },
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Watch the lecture',
          estimateSeconds: 3600,
          status: 'ready' as const,
          timeSpentSeconds: null,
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

  it('leaves a task that is not optional where it is', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-01T10:00:00.000Z',
      title: 'Pay rent',
      status: 'ready' as const,
      priority: 'none' as const,
      due: { date: '2026-12-01', time: null, isOptional: false },
      repeat: null,
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Pay rent',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };

    expect(toCurrentTask(task, { history, now: '2026-12-15T15:00:00.000Z' })).toEqual(task);
  });
});
