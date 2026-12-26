import { describe, expect, it } from 'vitest';

import { toHistoryDays } from '../../src/history-screen/history-screen';

describe('History entry details', () => {
  it('opens a task added with a priority, a due date, and a repeat to each value and its steps', () => {
    const days = toHistoryDays({
      events: [
        {
          id: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
          occurredAt: '2026-12-18T08:15:00.000Z',
          itemType: 'task',
          itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
          eventType: 'added',
          changes: {
            title: { old: null, new: 'Clean kitchen' },
            steps: {
              old: null,
              new: [
                {
                  id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
                  title: 'Wash dishes',
                  estimateSeconds: 600,
                  loopCount: 1,
                  waitForDone: false,
                },
                {
                  id: '6e8a0c2d-4f6b-4d8e-a0b1-c2d3e4f5a6b7',
                  title: 'Mop floor',
                  estimateSeconds: 300,
                  loopCount: 2,
                  waitForDone: false,
                },
              ],
            },
            priority: { old: null, new: 'high' },
            due: { old: null, new: { date: '2026-12-18', time: '09:30', isOptional: false } },
            repeat: {
              old: null,
              new: {
                type: 'dueDates',
                ifMissed: 'oweAll',
                rule: { frequency: 'weekly', interval: 1, days: ['friday'] },
                ends: { type: 'never' },
              },
            },
          },
        },
      ],
      routines: [],
      tasks: [],
      dayAndTimeHistory: [],
      deviceTimeZone: 'UTC',
      now: '2026-12-18T12:00:00.000Z',
      filter: { search: '', kind: 'all', range: 'allTime' },
    });

    expect(days[0]?.entries[0]?.details).toEqual({
      title: 'Clean kitchen',
      heading: 'Task, Today, Fri, Dec 18, 08:15',
      fields: [
        { label: 'Priority', type: 'value', value: { type: 'text', text: 'P2 High' } },
        { label: 'Due', type: 'value', value: { type: 'text', text: 'Dec 18 09:30' } },
        {
          label: 'Repeat',
          type: 'value',
          value: { type: 'text', text: 'Repeats weekly on Friday' },
        },
        {
          label: 'Steps',
          type: 'value',
          value: { type: 'list', items: ['Wash dishes · 10 min', 'Mop floor · 5 min × 2'] },
        },
      ],
    });
  });

  it('opens a deleted step to its length and loops at that moment', () => {
    const days = toHistoryDays({
      events: [
        {
          id: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
          occurredAt: '2026-12-18T10:00:00.000Z',
          itemType: 'step',
          itemId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          eventType: 'deleted',
          changes: {
            title: { old: 'Dry dishes', new: null },
            estimateSeconds: { old: 120, new: null },
            loopCount: { old: 3, new: null },
            waitForDone: { old: false, new: null },
          },
        },
      ],
      routines: [],
      tasks: [],
      dayAndTimeHistory: [],
      deviceTimeZone: 'UTC',
      now: '2026-12-18T12:00:00.000Z',
      filter: { search: '', kind: 'all', range: 'allTime' },
    });

    expect(days[0]?.entries[0]?.details).toEqual({
      title: 'Dry dishes',
      heading: 'Step, Today, Fri, Dec 18, 10:00',
      fields: [
        { label: 'Length', type: 'value', value: { type: 'text', text: '2 min' } },
        { label: 'Loops', type: 'value', value: { type: 'text', text: '3' } },
        { label: 'Wait for done', type: 'value', value: { type: 'text', text: 'Off' } },
      ],
    });
  });

  it('opens an edited step to its changed wait for done setting', () => {
    const days = toHistoryDays({
      events: [
        {
          id: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
          occurredAt: '2026-12-18T10:00:00.000Z',
          itemType: 'step',
          itemId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          eventType: 'edited',
          changes: { waitForDone: { old: false, new: true } },
        },
      ],
      routines: [],
      tasks: [],
      dayAndTimeHistory: [],
      deviceTimeZone: 'UTC',
      now: '2026-12-18T12:00:00.000Z',
      filter: { search: '', kind: 'all', range: 'allTime' },
    });

    expect(days[0]?.entries[0]?.details.fields).toEqual([
      {
        label: 'Wait for done',
        type: 'change',
        before: { type: 'text', text: 'Off' },
        after: { type: 'text', text: 'On' },
      },
    ]);
  });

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
      dayAndTimeHistory: [],
      deviceTimeZone: 'UTC',
      now: '2026-12-18T12:00:00.000Z',
      filter: { search: '', kind: 'all', range: 'allTime' },
    });

    expect(days[0]?.entries[0]?.details).toEqual({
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
