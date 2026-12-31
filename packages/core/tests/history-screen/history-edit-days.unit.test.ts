import { describe, expect, it } from 'vitest';

import { listHistoryEntries, toHistoryDays } from '../../src/history-screen/history-screen';

describe('History edit days', () => {
  it('names an edit by the title the task had then, and opens it to each changed field', () => {
    const taskId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const steps = [
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Pay',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready' as const,
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
      {
        id: '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60',
        title: 'Check',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready' as const,
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ];

    const days = toHistoryDays({
      events: [
        {
          id: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
          occurredAt: '2026-12-12T10:00:00.000Z',
          itemType: 'task',
          itemId: taskId,
          eventType: 'edited',
          changes: {
            stepOrder: {
              old: ['7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60'],
              new: ['8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60', '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f'],
            },
            due: { old: { date: '2026-12-18', time: null, isOptional: false }, new: null },
          },
        },
        {
          id: '4d6f8a0b-3e5a-4c7d-9e1f-2a3b4c5d6e7f',
          occurredAt: '2026-12-12T11:00:00.000Z',
          itemType: 'task',
          itemId: taskId,
          eventType: 'edited',
          changes: { title: { old: 'Pay rent', new: 'Pay December rent' } },
        },
      ],
      routines: [],
      tasks: [
        {
          id: taskId,
          createdAt: '2026-12-01T10:00:00.000Z',
          lastCompletedAt: null,
          completionCount: 0,
          title: 'Pay December rent',
          status: 'ready' as const,
          priority: 'none' as const,
          notes: '',
          steps,
          groups: [],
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
      { title: 'Pay December rent', change: 'Edited' },
      { title: 'Pay rent', change: 'Edited' },
    ]);
    expect(listHistoryEntries(days)[1]?.details.fields).toEqual([
      {
        label: 'Due',
        type: 'change',
        before: { type: 'text', text: 'Dec 18' },
        after: { type: 'text', text: 'No due date' },
      },
      {
        label: 'Step order',
        type: 'change',
        before: { type: 'list', items: ['Pay', 'Check'] },
        after: { type: 'list', items: ['Check', 'Pay'] },
      },
    ]);
  });
});
