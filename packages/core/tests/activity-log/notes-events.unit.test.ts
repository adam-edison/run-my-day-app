import { describe, expect, it } from 'vitest';

import { toTaskEditedEvents } from '../../src/activity-log/task-events.helpers';

describe('notes events in the activity log', () => {
  it('records a notes edit with only the old and new notes', () => {
    const steps = [
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Fix sink',
        estimateSeconds: 300,
        status: 'ready' as const,
        timeSpentSeconds: null,
      },
    ];
    const before = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none' as const,
      due: null,
      repeat: null,
      notes: '- Buy a washer',
      status: 'ready' as const,
      title: 'Fix sink',
      steps,
    };
    const after = { ...before, notes: '- Buy a washer\n- Buy a wrench' };

    expect(toTaskEditedEvents(before, after, '2026-12-10T10:05:00.000Z')).toEqual([
      {
        occurredAt: '2026-12-10T10:05:00.000Z',
        itemType: 'task',
        itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
        eventType: 'edited',
        changes: { notes: { old: '- Buy a washer', new: '- Buy a washer\n- Buy a wrench' } },
      },
    ]);
  });
});
