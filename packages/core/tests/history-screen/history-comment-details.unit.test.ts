import { describe, expect, it } from 'vitest';

import { listHistoryEntries, toHistoryDays } from '../../src/history-screen/history-screen';

describe('the details of a comment in History', () => {
  it('opens a comment edit under its new text, with its task and the old and new comment', () => {
    const taskId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const days = toHistoryDays({
      events: [
        {
          id: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
          occurredAt: '2026-12-18T10:00:00.000Z',
          itemType: 'comment',
          taskId,
          itemId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          eventType: 'edited',
          changes: { text: { old: 'Ask about fees', new: 'Ask about the fees' } },
        },
      ],
      routines: [],
      tasks: [
        {
          id: taskId,
          createdAt: '2026-12-10T10:00:00.000Z',
          lastCompletedAt: null,
          completionCount: 0,
          title: 'Call the bank',
          status: 'ready',
          priority: 'none',
          notes: '',
          groups: [],
          due: null,
          repeat: null,
          steps: [
            {
              id: '6e8a0c2d-4f6b-4d8e-a0b1-c2d3e4f5a6b7',
              title: 'Call',
              estimateSeconds: 300,
              loopCount: 1,
              waitForDone: false,
              groupId: null,
              status: 'ready',
              timeSpentSeconds: null,
              finishedRounds: 0,
              finishedLoops: 0,
            },
          ],
        },
      ],
      goingStepRuns: [],
      dayAndTimeHistory: [],
      deviceTimeZone: 'UTC',
      now: '2026-12-18T12:00:00.000Z',
      filter: { search: '', range: 'allTime' },
    });

    expect(listHistoryEntries(days)[0]?.details).toEqual({
      title: 'Ask about the fees',
      heading: 'Comment, Today, Fri, Dec 18, 10:00',
      fields: [
        { label: 'Task', type: 'value', value: { type: 'text', text: 'Call the bank' } },
        {
          label: 'Comment',
          type: 'change',
          before: { type: 'text', text: 'Ask about fees' },
          after: { type: 'text', text: 'Ask about the fees' },
        },
      ],
    });
  });
});
