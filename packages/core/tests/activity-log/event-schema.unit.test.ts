import { describe, expect, it } from 'vitest';

import { newActivityEventSchema } from '../../src/activity-log/activity-log.domain';

describe('activity log event shapes', () => {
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
              groupId: null,
            },
          ],
        },
      },
    });

    expect(result.success).toBe(false);
  });
});
