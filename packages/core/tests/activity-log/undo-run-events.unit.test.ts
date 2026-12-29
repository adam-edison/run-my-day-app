import { describe, expect, it } from 'vitest';

import { toUndoneEventIds } from '../../src/activity-log/progress-events.helpers';

describe('run events after an undo of progress', () => {
  it('keeps the end of the run of the task, which has the same time as the completion', () => {
    const taskId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const occurredAt = '2026-12-28T19:35:00.000Z';
    const events = [
      {
        id: '1b7c2d3e-4f5a-4b6c-9d7e-8f9a0b1c2d3e',
        occurredAt,
        itemType: 'task' as const,
        itemId: taskId,
        eventType: 'statusChanged' as const,
        changes: { status: { old: 'ready' as const, new: 'done' as const } },
      },
      {
        id: '2c8d3e4f-5a6b-4c7d-8e8f-9a0b1c2d3e4f',
        occurredAt,
        itemType: 'task' as const,
        itemId: taskId,
        eventType: 'runEnded' as const,
        changes: {
          runId: '9d1e2f3a-4b5c-4d6e-8f7a-0b1c2d3e4f5a',
          outcome: 'complete' as const,
        },
      },
    ];

    const undone = toUndoneEventIds(events, {
      occurredAt,
      changedStepIds: [],
      isTaskChange: true,
      isReopened: true,
    });

    expect(undone).toEqual(['1b7c2d3e-4f5a-4b6c-9d7e-8f9a0b1c2d3e']);
  });
});
