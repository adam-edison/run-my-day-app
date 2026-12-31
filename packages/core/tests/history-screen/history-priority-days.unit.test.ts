import { describe, expect, it } from 'vitest';

import { listHistoryEntries, toHistoryDays } from '../../src/history-screen/history-screen';

describe('priority changes on the History page', () => {
  it('opens a priority edit to the old and new priority, including No priority', () => {
    const taskId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

    const days = toHistoryDays({
      events: [
        {
          id: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
          occurredAt: '2026-12-12T10:00:00.000Z',
          itemType: 'task',
          itemId: taskId,
          eventType: 'edited',
          changes: { priority: { old: 'none', new: 'urgent' } },
        },
        {
          id: '4d6f8a0b-3e5a-4c7d-9e1f-2a3b4c5d6e7f',
          occurredAt: '2026-12-12T11:00:00.000Z',
          itemType: 'task',
          itemId: taskId,
          eventType: 'edited',
          changes: {
            title: { old: 'Call bank', new: 'Call the bank' },
            priority: { old: 'urgent', new: 'none' },
          },
        },
      ],
      routines: [],
      tasks: [
        {
          id: taskId,
          createdAt: '2026-12-01T10:00:00.000Z',
          lastCompletedAt: null,
          completionCount: 0,
          title: 'Call the bank',
          status: 'ready' as const,
          priority: 'none' as const,
          notes: '',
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

    expect(listHistoryEntries(days).map(({ details }) => details.fields)).toEqual([
      [
        {
          label: 'Title',
          type: 'change',
          before: { type: 'text', text: 'Call bank' },
          after: { type: 'text', text: 'Call the bank' },
        },
        {
          label: 'Priority',
          type: 'change',
          before: { type: 'text', text: 'P1 Urgent' },
          after: { type: 'text', text: 'No priority' },
        },
      ],
      [
        {
          label: 'Priority',
          type: 'change',
          before: { type: 'text', text: 'No priority' },
          after: { type: 'text', text: 'P1 Urgent' },
        },
      ],
    ]);
  });
});
