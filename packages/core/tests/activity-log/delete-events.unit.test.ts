import { describe, expect, it } from 'vitest';

import { newActivityEventSchema } from '../../src/activity-log/activity-log.domain';
import { toTaskDeletedEvent } from '../../src/activity-log/task-events.helpers';

describe('task delete events in the activity log', () => {
  it('records a task delete with its time, its task, and each old value', () => {
    const repeat = {
      type: 'dueDates' as const,
      rule: { frequency: 'weekly' as const, interval: 1, days: ['friday' as const] },
      ends: { type: 'never' as const },
    };
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      status: 'backlog' as const,
      priority: 'high' as const,
      notes: '',
      due: { date: '2026-12-18', time: '17:00' },
      repeat,
      title: 'Pay rent',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Pay rent',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };

    const event = toTaskDeletedEvent(task, '2026-12-11T09:30:00.000Z');

    expect(event).toEqual({
      occurredAt: '2026-12-11T09:30:00.000Z',
      itemType: 'task',
      itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      eventType: 'deleted',
      changes: {
        title: { old: 'Pay rent', new: null },
        steps: {
          old: [
            {
              id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
              title: 'Pay rent',
              estimateSeconds: 300,
              loopCount: 1,
              waitForDone: false,
            },
          ],
          new: null,
        },
        status: { old: 'backlog', new: null },
        priority: { old: 'high', new: null },
        notes: { old: '', new: null },
        due: { old: { date: '2026-12-18', time: '17:00' }, new: null },
        repeat: {
          old: {
            type: 'dueDates',
            rule: { frequency: 'weekly', interval: 1, days: ['friday'] },
            ends: { type: 'never' },
          },
          new: null,
        },
      },
    });
    expect(newActivityEventSchema.safeParse(event).success).toBe(true);
  });

  it('records a task delete with no due date and no repeat as old values of null', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: null,
      repeat: null,
      title: 'Pay rent',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Pay rent',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };

    const event = toTaskDeletedEvent(task, '2026-12-11T09:30:00.000Z');

    expect(event.changes).toMatchObject({
      status: { old: 'ready', new: null },
      priority: { old: 'none', new: null },
      notes: { old: '', new: null },
      due: { old: null, new: null },
      repeat: { old: null, new: null },
    });
    expect(newActivityEventSchema.safeParse(event).success).toBe(true);
  });
});
