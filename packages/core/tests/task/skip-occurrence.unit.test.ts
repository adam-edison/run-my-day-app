import { describe, expect, it } from 'vitest';

import type { DayAndTimeHistory } from '../../src/day-and-time/day-and-time.domain';
import { skipRecurringOccurrence } from '../../src/task/task-progress.helpers';

describe('skipping the occurrence of a recurring task', () => {
  it('moves daily ending after 3 times from Dec 16 to Dec 17, with 2 times left and its steps unchanged', () => {
    const history: DayAndTimeHistory = [
      {
        effectiveFrom: '2026-01-01T00:00:00.000Z',
        timeZoneMode: 'fixed',
        dayStartsAt: '04:00',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
    ];
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-01T10:00:00.000Z',
      title: 'Take antibiotics',
      status: 'started' as const,
      due: { date: '2026-12-16', time: '08:00' },
      repeat: {
        type: 'dueDates' as const,
        rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
        ends: { type: 'afterCount' as const, count: 3 },
      },
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Take antibiotics',
          estimateSeconds: 60,
          status: 'current' as const,
          timeSpentSeconds: null,
        },
      ],
    };

    const skipped = skipRecurringOccurrence(task, { history, now: '2026-12-13T15:00:00.000Z' });

    expect(skipped).toEqual({
      type: 'skipped',
      task: {
        ...task,
        due: { date: '2026-12-17', time: '08:00' },
        repeat: { ...task.repeat, ends: { type: 'afterCount', count: 2 } },
      },
    });
  });

  it('ends at the last time left, and for a task without a repeat', () => {
    const history: DayAndTimeHistory = [
      {
        effectiveFrom: '2026-01-01T00:00:00.000Z',
        timeZoneMode: 'fixed',
        dayStartsAt: '04:00',
        timeZone: 'America/New_York',
        firstDayOfWeek: 'monday',
      },
    ];
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-01T10:00:00.000Z',
      title: 'Take antibiotics',
      status: 'ready' as const,
      due: { date: '2026-12-16', time: null },
      repeat: {
        type: 'dueDates' as const,
        rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
        ends: { type: 'afterCount' as const, count: 1 },
      },
      steps: [],
    };
    const now = '2026-12-13T15:00:00.000Z';

    const lastTime = skipRecurringOccurrence(task, { history, now });
    const noRepeat = skipRecurringOccurrence({ ...task, repeat: null }, { history, now });

    expect([lastTime, noRepeat]).toEqual([{ type: 'ended' }, { type: 'ended' }]);
  });
});
