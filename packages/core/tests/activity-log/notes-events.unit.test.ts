import { describe, expect, it } from 'vitest';

import {
  mergeTaskEditedChanges,
  toTaskDeletedEvent,
  toTaskEditedEvents,
} from '../../src/activity-log/task-events.helpers';

describe('notes events in the activity log', () => {
  it('records a notes edit with the old and new notes', () => {
    const before = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: null,
      repeat: null,
      title: 'Fix sink',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Fix sink',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          status: 'ready' as const,
          timeSpentSeconds: null,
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

  it('records the notes as an old value when the task is deleted', () => {
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '- Washer',
      due: null,
      repeat: null,
      title: 'Fix sink',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Fix sink',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };

    const event = toTaskDeletedEvent(task, '2026-12-10T11:00:00.000Z');

    expect(event.changes).toMatchObject({ notes: { old: '- Washer', new: null } });
  });
});
