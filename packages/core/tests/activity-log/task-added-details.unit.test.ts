import { describe, expect, it } from 'vitest';

import { newActivityEventSchema } from '../../src/activity-log/activity-log.domain';
import { toTaskAddedEvent } from '../../src/activity-log/task-events.helpers';

describe('details of an added task in the activity log', () => {
  it('records the status, priority, due date, and repeat chosen when a task is added', () => {
    const repeat = {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: { frequency: 'weekly' as const, interval: 1, days: ['friday' as const] },
      ends: { type: 'never' as const },
    };
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'started' as const,
      priority: 'high' as const,
      notes: '',
      due: { date: '2026-12-18', time: '12:00', isOptional: false },
      repeat,
      title: 'Confirm catering',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Confirm catering',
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

    const event = toTaskAddedEvent(task, '2026-12-10T10:00:00.000Z');

    expect(event.changes).toMatchObject({
      status: { old: null, new: 'started' },
      priority: { old: null, new: 'high' },
      due: { old: null, new: { date: '2026-12-18', time: '12:00', isOptional: false } },
      repeat: { old: null, new: repeat },
    });
    expect(newActivityEventSchema.safeParse(event).success).toBe(true);
  });
});
