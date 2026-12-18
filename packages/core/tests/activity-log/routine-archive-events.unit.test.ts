import { describe, expect, it } from 'vitest';

import { activityEventSchema } from '../../src/activity-log/activity-log.domain';
import { toRoutineArchiveEvent } from '../../src/activity-log/routine-events.helpers';

describe('routine archive events in the activity log', () => {
  it('records archiving the Cleaning routine with its time and the change to archived', () => {
    const event = toRoutineArchiveEvent(
      '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      true,
      '2026-12-11T09:30:00.000Z'
    );

    expect(event).toEqual({
      occurredAt: '2026-12-11T09:30:00.000Z',
      itemType: 'routine',
      itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      eventType: 'archived',
      changes: { isArchived: { old: false, new: true } },
    });
  });

  it('records restoring the Cleaning routine as the change back from archived', () => {
    const event = toRoutineArchiveEvent(
      '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      false,
      '2026-12-11T09:31:00.000Z'
    );

    expect(event).toEqual({
      occurredAt: '2026-12-11T09:31:00.000Z',
      itemType: 'routine',
      itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      eventType: 'restored',
      changes: { isArchived: { old: true, new: false } },
    });
  });

  it('reads back a stored routine archive event and refuses one whose change goes the wrong way', () => {
    const stored = {
      id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      occurredAt: '2026-12-11T09:30:00.000Z',
      itemType: 'routine',
      itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      eventType: 'archived',
      changes: { isArchived: { old: false, new: true } },
    };
    const backwards = { ...stored, changes: { isArchived: { old: true, new: false } } };

    expect(activityEventSchema.safeParse(stored).success).toBe(true);
    expect(activityEventSchema.safeParse(backwards).success).toBe(false);
  });
});
