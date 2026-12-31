import { describe, expect, it } from 'vitest';

import { listHistoryEntries, toHistoryDays } from '../../src/history-screen/history-screen';

describe('History days with step edits', () => {
  it('shows step edits and an added step as step rows, a reorder as a task row, and opens each to its changes', () => {
    const taskId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const dishesId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const floorId = '6e8a0c2d-4f6b-4d8e-a0b1-c2d3e4f5a6b7';
    const events = [
      {
        id: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
        occurredAt: '2026-12-12T11:01:00.000Z',
        itemType: 'step' as const,
        itemId: floorId,
        eventType: 'added' as const,
        changes: {
          title: { old: null, new: 'Mop floor' },
          estimateSeconds: { old: null, new: 300 },
          loopCount: { old: null, new: 1 },
          groupId: null,
          waitForDone: { old: null, new: false },
        },
      },
      {
        id: '2b3c4d5e-6f7a-4b8c-9d0e-1f2a3b4c5d6e',
        occurredAt: '2026-12-12T11:02:00.000Z',
        itemType: 'step' as const,
        itemId: dishesId,
        eventType: 'edited' as const,
        changes: {
          title: { old: 'Dishes', new: 'Wash dishes' },
          estimateSeconds: { old: 600, new: 900 },
          loopCount: { old: 1, new: 3 },
          groupId: null,
        },
      },
      {
        id: '3c4d5e6f-7a8b-4c9d-8e0f-2a3b4c5d6e7f',
        occurredAt: '2026-12-12T11:03:00.000Z',
        itemType: 'task' as const,
        itemId: taskId,
        eventType: 'edited' as const,
        changes: { stepOrder: { old: [dishesId, floorId], new: [floorId, dishesId] } },
      },
    ];
    const tasks = [
      {
        id: taskId,
        createdAt: '2026-12-10T10:00:00.000Z',
        lastCompletedAt: null,
        completionCount: 0,
        title: 'Clean kitchen',
        status: 'ready' as const,
        priority: 'none' as const,
        notes: '',
        groups: [],
        due: null,
        repeat: null,
        steps: [
          {
            id: floorId,
            title: 'Mop floor',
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
            id: dishesId,
            title: 'Wash dishes',
            estimateSeconds: 900,
            loopCount: 3,
            waitForDone: false,
            groupId: null,
            status: 'ready' as const,
            timeSpentSeconds: null,
            finishedRounds: 0,
            finishedLoops: 0,
          },
        ],
      },
    ];

    const days = toHistoryDays({
      events,
      routines: [],
      tasks,
      goingStepRuns: [],
      dayAndTimeHistory: [
        {
          effectiveFrom: '2026-01-01T00:00:00.000Z',
          dayStartsAt: '04:00',
          timeZoneMode: 'fixed',
          timeZone: 'UTC',
          firstDayOfWeek: 'monday',
        },
      ],
      deviceTimeZone: 'UTC',
      now: '2026-12-12T12:00:00.000Z',
      filter: { search: '', range: 'allTime' },
    });

    expect(days[0]?.entries.map(({ title, kind, change }) => [title, kind, change])).toEqual([
      ['Clean kitchen', 'task', 'Steps changed'],
      ['Wash dishes', 'step', 'Edited'],
      ['Mop floor', 'step', 'Added'],
    ]);
    expect(listHistoryEntries(days).map(({ details }) => details)).toEqual([
      {
        title: 'Clean kitchen',
        heading: 'Task, Today, Sat, Dec 12, 11:03',
        fields: [
          {
            label: 'Step order',
            type: 'change',
            before: { type: 'list', items: ['Wash dishes', 'Mop floor'] },
            after: { type: 'list', items: ['Mop floor', 'Wash dishes'] },
          },
        ],
      },
      {
        title: 'Wash dishes',
        heading: 'Step, Today, Sat, Dec 12, 11:02',
        fields: [
          {
            label: 'Title',
            type: 'change',
            before: { type: 'text', text: 'Dishes' },
            after: { type: 'text', text: 'Wash dishes' },
          },
          {
            label: 'Length',
            type: 'change',
            before: { type: 'text', text: '10 min' },
            after: { type: 'text', text: '15 min' },
          },
          {
            label: 'Loops',
            type: 'change',
            before: { type: 'text', text: '1' },
            after: { type: 'text', text: '3' },
          },
        ],
      },
      {
        title: 'Mop floor',
        heading: 'Step, Today, Sat, Dec 12, 11:01',
        fields: [
          { label: 'Length', type: 'value', value: { type: 'text', text: '5 min' } },
          { label: 'Loops', type: 'value', value: { type: 'text', text: '1' } },
          { label: 'Wait for done', type: 'value', value: { type: 'text', text: 'Off' } },
        ],
      },
    ]);
  });
});
