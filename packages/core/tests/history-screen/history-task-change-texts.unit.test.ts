import { describe, expect, it } from 'vitest';

import { toHistoryEntryRows } from '../_fixtures/history-screen/history-entry-rows';

describe('What a History row says about a task change', () => {
  it('shows the new status of a status change', () => {
    const taskId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const events = [
      {
        id: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
        occurredAt: '2026-12-12T10:00:00.000Z',
        itemType: 'task' as const,
        itemId: taskId,
        eventType: 'statusChanged' as const,
        changes: { status: { old: 'ready' as const, new: 'canceled' as const } },
      },
      {
        id: '2b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d6e',
        occurredAt: '2026-12-12T10:10:00.000Z',
        itemType: 'task' as const,
        itemId: taskId,
        eventType: 'statusChanged' as const,
        changes: { status: { old: 'canceled' as const, new: 'archived' as const } },
      },
    ];

    expect(toHistoryEntryRows(events, 'task').map(([, , change]) => change)).toEqual([
      'Archived',
      'Canceled',
    ]);
  });

  it('shows Steps changed for an edit of only the step order, and Edited when the title changed too', () => {
    const taskId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const dishesId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const floorId = '6e8a0c2d-4f6b-4d8e-a0b1-c2d3e4f5a6b7';
    const stepOrder = { old: [dishesId, floorId], new: [floorId, dishesId] };
    const events = [
      {
        id: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
        occurredAt: '2026-12-12T10:00:00.000Z',
        itemType: 'task' as const,
        itemId: taskId,
        eventType: 'edited' as const,
        changes: { stepOrder },
      },
      {
        id: '2b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d6e',
        occurredAt: '2026-12-12T10:10:00.000Z',
        itemType: 'task' as const,
        itemId: taskId,
        eventType: 'edited' as const,
        changes: { title: { old: 'Kitchen', new: 'Clean kitchen' }, stepOrder },
      },
    ];

    expect(toHistoryEntryRows(events, 'task').map(([, , change]) => change)).toEqual([
      'Edited',
      'Steps changed',
    ]);
  });

  it('shows Steps changed for a step moved into a group', () => {
    const roundId = '9a1b2c3d-4e5f-4a6b-8c7d-0e1f2a3b4c5d';
    const setBreakId = '6e8a0c2d-4f6b-4d8e-a0b1-c2d3e4f5a6b7';
    const events = [
      {
        id: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
        occurredAt: '2026-12-12T10:00:00.000Z',
        itemType: 'task' as const,
        itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
        eventType: 'edited' as const,
        changes: {
          stepGroups: {
            old: [{ stepId: setBreakId, groupId: null }],
            new: [{ stepId: setBreakId, groupId: roundId }],
          },
        },
      },
    ];

    expect(toHistoryEntryRows(events, 'task').map(([, , change]) => change)).toEqual([
      'Steps changed',
    ]);
  });
});
