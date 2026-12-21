import { describe, expect, it } from 'vitest';

import { newActivityEventSchema } from '../../src/activity-log/activity-log.domain';
import { toTaskEditedEvents } from '../../src/activity-log/task-events.helpers';

describe('task event checks in the activity log', () => {
  it('records no edit when a save changes no field', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: null,
      repeat: null,
      title: 'Pay rent',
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

    expect(toTaskEditedEvents(task, { ...task }, '2026-12-10T10:05:00.000Z')).toEqual([]);
  });

  it('refuses an edit event that changes no field', () => {
    const result = newActivityEventSchema.safeParse({
      occurredAt: '2026-12-10T10:05:00.000Z',
      itemType: 'task',
      itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      eventType: 'edited',
      changes: {},
    });

    expect(result.success).toBe(false);
  });

  it('refuses an add event with an old title', () => {
    const result = newActivityEventSchema.safeParse({
      occurredAt: '2026-12-10T10:00:00.000Z',
      itemType: 'task',
      itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      eventType: 'added',
      changes: {
        title: { old: 'Pay rent', new: 'Pay rent' },
        steps: {
          old: null,
          new: [
            {
              id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
              title: 'Pay rent',
              estimateSeconds: 300,
              loopCount: 1,
              waitForDone: false,
              groupId: null,
            },
          ],
        },
      },
    });

    expect(result.success).toBe(false);
  });
});
