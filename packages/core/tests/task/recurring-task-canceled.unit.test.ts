import { describe, expect, it } from 'vitest';

import type { DayAndTimeHistory } from '../../src/day-and-time/day-and-time.domain';
import { restartRecurringTask } from '../../src/task/task-progress.helpers';

describe('a canceled recurring task', () => {
  it('stays Canceled with its due date and repeat unchanged, because only a completion moves the due date', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-05-20T10:00:00.000Z',
      title: 'Water plants',
      status: 'canceled' as const,
      due: { date: '2026-06-01', time: null },
      repeat: {
        type: 'dueDates' as const,
        rule: { frequency: 'weekly' as const, interval: 1, days: ['monday' as const] },
        ends: { type: 'never' as const },
      },
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Fill the can',
          estimateSeconds: 120,
          status: 'ready' as const,
          timeSpentSeconds: null,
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

    expect(restarted).toEqual(task);
  });
});
