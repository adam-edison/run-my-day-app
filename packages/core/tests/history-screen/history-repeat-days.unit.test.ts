import { describe, expect, it } from 'vitest';

import { listHistoryEntries, toHistoryDays } from '../../src/history-screen/history-screen';

describe('repeat changes on the History page', () => {
  it('opens a repeat set on a task and a repeat removed from it to the old and new repeat', () => {
    const taskId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const weekly = {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: { frequency: 'weekly' as const, interval: 1, days: ['thursday' as const] },
      ends: { type: 'never' as const },
    };

    const days = toHistoryDays({
      events: [
        {
          id: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
          occurredAt: '2026-12-12T10:00:00.000Z',
          itemType: 'task',
          itemId: taskId,
          eventType: 'edited',
          changes: { repeat: { old: null, new: weekly } },
        },
        {
          id: '4d6f8a0b-3e5a-4c7d-9e1f-2a3b4c5d6e7f',
          occurredAt: '2026-12-12T11:00:00.000Z',
          itemType: 'task',
          itemId: taskId,
          eventType: 'edited',
          changes: { repeat: { old: weekly, new: null } },
        },
      ],
      routines: [],
      tasks: [
        {
          id: taskId,
          createdAt: '2026-12-01T10:00:00.000Z',
          lastCompletedAt: null,
          completionCount: 0,
          repeat: null,
          title: 'Take out recycling',
          status: 'ready' as const,
          priority: 'none' as const,
          notes: '',
          groups: [],
          steps: [
            {
              id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
              title: 'Take out recycling',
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
          due: { date: '2026-12-17', time: null, isOptional: false },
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
          label: 'Repeat',
          type: 'change',
          before: { type: 'text', text: 'Repeats weekly on Thursday' },
          after: { type: 'text', text: 'No repeat' },
        },
      ],
      [
        {
          label: 'Repeat',
          type: 'change',
          before: { type: 'text', text: 'No repeat' },
          after: { type: 'text', text: 'Repeats weekly on Thursday' },
        },
      ],
    ]);
  });

  it('opens the repeat edits of two completions to the completions before and after, and the repeat ended by the last one', () => {
    const taskId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const twice = {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
      ends: { type: 'afterCount' as const, count: 2, completedCount: 0 },
    };
    const once = { ...twice, ends: { type: 'afterCount' as const, count: 2, completedCount: 1 } };

    const days = toHistoryDays({
      events: [
        {
          id: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
          occurredAt: '2026-12-12T10:00:00.000Z',
          itemType: 'task',
          itemId: taskId,
          eventType: 'statusChanged',
          changes: { status: { old: 'ready', new: 'done' } },
        },
        {
          id: '2b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d6e',
          occurredAt: '2026-12-12T10:00:00.000Z',
          itemType: 'task',
          itemId: taskId,
          eventType: 'edited',
          changes: { repeat: { old: twice, new: once } },
        },
        {
          id: '3c4d5e6f-7a8b-4c9d-8e1f-2a3b4c5d6e7f',
          occurredAt: '2026-12-12T11:00:00.000Z',
          itemType: 'task',
          itemId: taskId,
          eventType: 'statusChanged',
          changes: { status: { old: 'ready', new: 'done' } },
        },
        {
          id: '4d5e6f7a-8b9c-4d0e-9f2a-3b4c5d6e7f80',
          occurredAt: '2026-12-12T11:00:00.000Z',
          itemType: 'task',
          itemId: taskId,
          eventType: 'edited',
          changes: { repeat: { old: once, new: null } },
        },
      ],
      routines: [],
      tasks: [
        {
          id: taskId,
          createdAt: '2026-12-01T10:00:00.000Z',
          lastCompletedAt: null,
          completionCount: 0,
          repeat: null,
          title: 'Vitamins',
          status: 'done' as const,
          priority: 'none' as const,
          notes: '',
          groups: [],
          steps: [
            {
              id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
              title: 'Vitamins',
              estimateSeconds: 300,
              loopCount: 1,
              waitForDone: false,
              groupId: null,
              status: 'done' as const,
              timeSpentSeconds: 300,
              finishedRounds: 0,
              finishedLoops: 0,
            },
          ],
          due: { date: '2026-12-13', time: null, isOptional: false },
        },
      ],
      goingStepRuns: [],
      dayAndTimeHistory: [],
      deviceTimeZone: 'UTC',
      now: '2026-12-12T15:00:00.000Z',
      filter: { search: '', range: 'allTime' },
    });

    expect(days[0]?.entries.map(({ change }) => change)).toEqual([
      'Edited',
      'Done',
      'Edited',
      'Done',
    ]);
    expect([
      listHistoryEntries(days)[0]?.details.fields,
      listHistoryEntries(days)[2]?.details.fields,
    ]).toEqual([
      [
        {
          label: 'Repeat',
          type: 'change',
          before: { type: 'text', text: 'Repeats daily, 2 times · 1 done, 1 left' },
          after: { type: 'text', text: 'No repeat' },
        },
      ],
      [
        {
          label: 'Repeat',
          type: 'change',
          before: { type: 'text', text: 'Repeats daily, 2 times · 0 done, 2 left' },
          after: { type: 'text', text: 'Repeats daily, 2 times · 1 done, 1 left' },
        },
      ],
    ]);
  });
});
