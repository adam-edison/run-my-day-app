import { describe, expect, it } from 'vitest';

import { toHistoryDays } from '../../src/history-screen/history-screen';
describe('History days with status changes', () => {
  it('shows a step marked done and the task status change to Done, and opens each to its old and new values', () => {
    const taskId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const events = [
      {
        id: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
        occurredAt: '2026-12-12T15:00:00.000Z',
        itemType: 'step' as const,
        itemId: stepId,
        eventType: 'statusChanged' as const,
        changes: {
          status: { old: 'ready' as const, new: 'done' as const },
          timeSpentSeconds: { old: null, new: 2100 },
        },
      },
      {
        id: '4d6f8a0b-3e5a-4c7d-9e1f-2a3b4c5d6e7f',
        occurredAt: '2026-12-12T15:00:00.000Z',
        itemType: 'task' as const,
        itemId: taskId,
        eventType: 'statusChanged' as const,
        changes: { status: { old: 'ready' as const, new: 'done' as const } },
      },
    ];
    const tasks = [
      {
        id: taskId,
        createdAt: '2026-12-10T10:00:00.000Z',
        lastCompletedAt: null,
        completionCount: 0,
        title: 'Errands',
        status: 'done' as const,
        priority: 'none' as const,
        notes: '',
        groups: [],
        due: null,
        repeat: null,
        steps: [
          {
            id: stepId,
            title: 'Buy stamps',
            estimateSeconds: 1200,
            loopCount: 1,
            waitForDone: false,
            groupId: null,
            status: 'done' as const,
            timeSpentSeconds: 2100,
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
      now: '2026-12-12T16:00:00.000Z',
      filter: { search: '', kind: 'all', range: 'allTime' },
    });

    expect(days[0]?.entries).toEqual([
      {
        id: '4d6f8a0b-3e5a-4c7d-9e1f-2a3b4c5d6e7f',
        time: '15:00',
        title: 'Errands',
        kind: 'task',
        routineName: null,
        change: 'Status changed',
        details: {
          title: 'Errands',
          heading: 'Task · Status changed · Today · Sat 12 Dec · 15:00',
          fields: [
            {
              label: 'Status',
              type: 'change',
              before: { type: 'text', text: 'Ready' },
              after: { type: 'text', text: 'Done' },
            },
          ],
        },
      },
      {
        id: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
        time: '15:00',
        title: 'Buy stamps',
        kind: 'step',
        routineName: null,
        change: 'Status changed',
        details: {
          title: 'Buy stamps',
          heading: 'Step · Status changed · Today · Sat 12 Dec · 15:00',
          fields: [
            {
              label: 'Status',
              type: 'change',
              before: { type: 'text', text: 'Ready' },
              after: { type: 'text', text: 'Done' },
            },
            {
              label: 'Time spent',
              type: 'change',
              before: { type: 'text', text: 'None' },
              after: { type: 'text', text: '35 min' },
            },
          ],
        },
      },
    ]);
  });
});
