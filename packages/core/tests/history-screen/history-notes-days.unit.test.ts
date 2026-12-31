import { describe, expect, it } from 'vitest';

import { listHistoryEntries, toHistoryDays } from '../../src/history-screen/history-screen';

describe('notes changes on the History page', () => {
  it('shows a notes edit as Edited, and opens it to the whole old and new notes', () => {
    const taskId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

    const days = toHistoryDays({
      events: [
        {
          id: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
          occurredAt: '2026-12-12T10:00:00.000Z',
          itemType: 'task',
          itemId: taskId,
          eventType: 'edited',
          changes: { notes: { old: '', new: '## Parts\n\n- Washer' } },
        },
      ],
      routines: [],
      tasks: [
        {
          id: taskId,
          createdAt: '2026-12-01T10:00:00.000Z',
          lastCompletedAt: null,
          completionCount: 0,
          title: 'Fix sink',
          status: 'ready' as const,
          priority: 'none' as const,
          notes: '## Parts\n\n- Washer',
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
          due: null,
          repeat: null,
        },
      ],
      goingStepRuns: [],
      dayAndTimeHistory: [],
      deviceTimeZone: 'UTC',
      now: '2026-12-12T15:00:00.000Z',
      filter: { search: '', range: 'allTime' },
    });

    expect(days[0]?.entries.map(({ title, change }) => ({ title, change }))).toEqual([
      { title: 'Fix sink', change: 'Edited' },
    ]);
    expect(listHistoryEntries(days)[0]?.details.fields).toEqual([
      {
        label: 'Notes',
        type: 'change',
        before: { type: 'text', text: 'No notes' },
        after: { type: 'text', text: '## Parts\n\n- Washer' },
      },
    ]);
  });
});
