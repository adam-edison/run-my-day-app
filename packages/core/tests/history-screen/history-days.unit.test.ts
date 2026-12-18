import { describe, expect, it } from 'vitest';

import { toHistoryDays } from '../../src/history-screen/history-screen';

describe('History days', () => {
  it('lists a task added, renamed, and deleted by day, newest first', () => {
    const taskId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const steps = [
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Pay',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        status: 'ready' as const,
        timeSpentSeconds: null,
      },
    ];
    const events = [
      {
        id: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
        occurredAt: '2026-12-10T10:00:00.000Z',
        itemType: 'task' as const,
        itemId: taskId,
        eventType: 'added' as const,
        changes: { title: { old: null, new: 'Pay rent' }, steps: { old: null, new: steps } },
      },
      {
        id: '4d6f8a0b-3e5a-4c7d-9e1f-2a3b4c5d6e7f',
        occurredAt: '2026-12-12T09:00:00.000Z',
        itemType: 'task' as const,
        itemId: taskId,
        eventType: 'edited' as const,
        changes: { title: { old: 'Pay rent', new: 'Pay December rent' } },
      },
      {
        id: '6e8a0c2d-4f6b-4d8e-a0b1-c2d3e4f5a6b7',
        occurredAt: '2026-12-12T09:30:00.000Z',
        itemType: 'task' as const,
        itemId: taskId,
        eventType: 'deleted' as const,
        changes: {
          title: { old: 'Pay December rent', new: null },
          steps: { old: steps, new: null },
          status: { old: 'ready' as const, new: null },
          priority: { old: 'none' as const, new: null },
          notes: { old: '' as const, new: null },
          due: { old: null, new: null },
          repeat: { old: null, new: null },
        },
      },
    ];

    const days = toHistoryDays({
      events,
      routines: [],
      tasks: [],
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
      now: '2026-12-12T15:00:00.000Z',
      filter: { search: '', kind: 'all', range: 'allTime' },
    });

    expect(days).toEqual([
      {
        date: '2026-12-12',
        label: 'Today · Sat 12 Dec',
        entries: [
          {
            id: '6e8a0c2d-4f6b-4d8e-a0b1-c2d3e4f5a6b7',
            time: '9:30',
            title: 'Pay December rent',
            kind: 'task',
            routineName: null,
            change: 'Deleted',
          },
          {
            id: '4d6f8a0b-3e5a-4c7d-9e1f-2a3b4c5d6e7f',
            time: '9:00',
            title: 'Pay December rent',
            kind: 'task',
            routineName: null,
            change: 'Renamed from Pay rent',
          },
        ],
      },
      {
        date: '2026-12-10',
        label: 'Thu 10 Dec',
        entries: [
          {
            id: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
            time: '10:00',
            title: 'Pay rent',
            kind: 'task',
            routineName: null,
            change: 'Added',
          },
        ],
      },
    ]);
  });

  it('names an edit by the title the task had then, and lists each changed field', () => {
    const taskId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const oneStep = [
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Pay',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        status: 'ready' as const,
        timeSpentSeconds: null,
      },
    ];
    const twoSteps = [
      ...oneStep,
      {
        id: '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60',
        title: 'Check',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        status: 'ready' as const,
        timeSpentSeconds: null,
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
            steps: { old: oneStep, new: twoSteps },
            due: { old: { date: '2026-12-18', time: null }, new: null },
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
          title: 'Pay December rent',
          status: 'ready' as const,
          priority: 'none' as const,
          notes: '',
          steps: twoSteps,
          due: null,
          repeat: null,
        },
      ],
      dayAndTimeHistory: [],
      deviceTimeZone: 'UTC',
      now: '2026-12-12T15:00:00.000Z',
      filter: { search: '', kind: 'all', range: 'allTime' },
    });

    expect(days[0]?.entries.map(({ title, change }) => ({ title, change }))).toEqual([
      { title: 'Pay December rent', change: 'Renamed from Pay rent' },
      { title: 'Pay rent', change: 'Due date removed · Steps changed' },
    ]);
  });
});
