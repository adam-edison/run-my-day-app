import { describe, expect, it } from 'vitest';

import { isReversalOf } from '../../src/activity-log/task-events.helpers';

describe('an undo in the activity log', () => {
  it('finds that undoing "Floor" done reverses its done event, so that event is removed', () => {
    const floorId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const doneEvent = {
      id: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
      occurredAt: '2026-12-12T15:00:00.000Z',
      itemType: 'step' as const,
      itemId: floorId,
      eventType: 'statusChanged' as const,
      changes: {
        status: { old: 'ready' as const, new: 'done' as const },
        timeSpentSeconds: { old: null, new: 300 },
      },
    };
    const undoChange = {
      occurredAt: '2026-12-12T15:01:00.000Z',
      itemType: 'step' as const,
      itemId: floorId,
      eventType: 'statusChanged' as const,
      changes: {
        status: { old: 'done' as const, new: 'ready' as const },
        timeSpentSeconds: { old: 300, new: null },
      },
    };

    expect(isReversalOf(doneEvent, undoChange)).toBe(true);
  });

  it('does not count a change to another step, or in the same direction, as a reversal', () => {
    const doneEvent = {
      id: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
      occurredAt: '2026-12-12T15:00:00.000Z',
      itemType: 'step' as const,
      itemId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      eventType: 'statusChanged' as const,
      changes: { status: { old: 'ready' as const, new: 'done' as const } },
    };
    const otherStep = {
      occurredAt: '2026-12-12T15:01:00.000Z',
      itemType: 'step' as const,
      itemId: '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60',
      eventType: 'statusChanged' as const,
      changes: { status: { old: 'done' as const, new: 'ready' as const } },
    };
    const sameDirection = {
      occurredAt: '2026-12-12T15:01:00.000Z',
      itemType: 'step' as const,
      itemId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
      eventType: 'statusChanged' as const,
      changes: { status: { old: 'ready' as const, new: 'done' as const } },
    };

    expect(isReversalOf(doneEvent, otherStep)).toBe(false);
    expect(isReversalOf(doneEvent, sameDirection)).toBe(false);
  });
});
