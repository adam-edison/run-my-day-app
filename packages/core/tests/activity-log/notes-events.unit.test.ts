import { describe, expect, it } from 'vitest';

import { mergeTaskEditedChanges } from '../../src/activity-log/task-edit-changes.helpers';
import { toTaskEditedEvents } from '../../src/activity-log/task-events.helpers';

describe('notes events in the activity log', () => {
  it('records a notes edit with the old and new notes', () => {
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
      title: 'Fix sink',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Fix sink',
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
    const after = { ...before, notes: '## Parts\n\n- Washer' };

    expect(toTaskEditedEvents(before, after, '2026-12-10T10:05:00.000Z')).toEqual([
      {
        occurredAt: '2026-12-10T10:05:00.000Z',
        itemType: 'task',
        itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
        eventType: 'edited',
        changes: { notes: { old: '', new: '## Parts\n\n- Washer' } },
      },
    ]);
  });

  it('keeps the first old and the last new notes when edits in one session merge', () => {
    const changes = mergeTaskEditedChanges(
      { notes: { old: '', new: '- Washer' } },
      { notes: { old: '- Washer', new: '- Washer\n- Wrench' } }
    );

    expect(changes).toEqual({ notes: { old: '', new: '- Washer\n- Wrench' } });
  });
});
