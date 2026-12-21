import { describe, expect, it } from 'vitest';

import { newActivityEventSchema } from '../../src/activity-log/activity-log.domain';
import { toTaskEditedEvents } from '../../src/activity-log/task-events.helpers';

describe('repeat events in the activity log', () => {
  it('records a repeat set on a task with its old and new repeat', () => {
    const before = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: { date: '2026-12-14', time: null, isOptional: false },
      repeat: null,
      title: 'Take out recycling',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Take out recycling',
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
    const after = {
      ...before,
      repeat: {
        type: 'dueDates' as const,
        ifMissed: 'oweAll' as const,
        rule: { frequency: 'weekly' as const, interval: 1, days: ['monday' as const] },
        ends: { type: 'never' as const },
      },
    };

    const events = toTaskEditedEvents(before, after, '2026-12-10T10:05:00.000Z');

    expect(events).toEqual([
      {
        occurredAt: '2026-12-10T10:05:00.000Z',
        itemType: 'task',
        itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
        eventType: 'edited',
        changes: {
          repeat: {
            old: null,
            new: {
              type: 'dueDates',
              ifMissed: 'oweAll',
              rule: { frequency: 'weekly', interval: 1, days: ['monday'] },
              ends: { type: 'never' },
            },
          },
        },
      },
    ]);
    expect(newActivityEventSchema.safeParse(events[0]).success).toBe(true);
  });
});
