import { describe, expect, it } from 'vitest';

import { mergeTaskEditedChanges } from '../../src/activity-log/task-edit-changes.helpers';
import { toTaskEditedEvents } from '../../src/activity-log/task-events.helpers';

describe('priority events in the activity log', () => {
  it('records a priority change with the old and new priority', () => {
    const before = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: null,
      repeat: null,
      title: 'Call the bank',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Call the bank',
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
    const after = { ...before, priority: 'urgent' as const };

    expect(toTaskEditedEvents(before, after, '2026-12-10T10:05:00.000Z')).toEqual([
      {
        occurredAt: '2026-12-10T10:05:00.000Z',
        itemType: 'task',
        itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
        eventType: 'edited',
        changes: { priority: { old: 'none', new: 'urgent' } },
      },
    ]);
  });

  it('keeps the first old and the last new priority when edits in one session merge', () => {
    const changes = mergeTaskEditedChanges(
      { priority: { old: 'none', new: 'low' } },
      { priority: { old: 'low', new: 'high' } }
    );

    expect(changes).toEqual({ priority: { old: 'none', new: 'high' } });
  });

  it('drops the priority when later edits in one session change it back', () => {
    const changes = mergeTaskEditedChanges(
      { title: { old: 'Call bank', new: 'Call the bank' }, priority: { old: 'none', new: 'low' } },
      { priority: { old: 'low', new: 'none' } }
    );

    expect(changes).toEqual({ title: { old: 'Call bank', new: 'Call the bank' } });
  });
});
