import { describe, expect, it } from 'vitest';

import { toHistoryDays } from '../../src/history-screen/history-screen';

describe('History search and filters', () => {
  it('shows only events whose title matches the search, of the chosen kind, within the date range', () => {
    const steps = [
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Pay',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
      },
    ];
    const events = [
      {
        id: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
        occurredAt: '2026-12-01T10:00:00.000Z',
        itemType: 'task' as const,
        itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
        eventType: 'added' as const,
        changes: { title: { old: null, new: 'Pay rent' }, steps: { old: null, new: steps } },
      },
      {
        id: '4d6f8a0b-3e5a-4c7d-9e1f-2a3b4c5d6e7f',
        occurredAt: '2026-12-11T10:00:00.000Z',
        itemType: 'task' as const,
        itemId: '6e8a0c2d-4f6b-4d8e-a0b1-c2d3e4f5a6b7',
        eventType: 'added' as const,
        changes: {
          title: { old: null, new: 'Pay the phone bill' },
          steps: { old: null, new: steps },
        },
      },
      {
        id: '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60',
        occurredAt: '2026-12-12T10:00:00.000Z',
        itemType: 'task' as const,
        itemId: '9b3e4f50-6d7c-4e8f-a0b1-2c3d4e5f6071',
        eventType: 'added' as const,
        changes: { title: { old: null, new: 'Water plants' }, steps: { old: null, new: steps } },
      },
    ];
    const input = {
      events,
      routines: [],
      tasks: [],
      dayAndTimeHistory: [],
      deviceTimeZone: 'UTC',
      now: '2026-12-12T15:00:00.000Z',
    };

    const searched = toHistoryDays({
      ...input,
      filter: { search: 'PAY', kind: 'all', range: 'last7Days' },
    });
    const allTime = toHistoryDays({
      ...input,
      filter: { search: 'pay', kind: 'all', range: 'allTime' },
    });
    const today = toHistoryDays({ ...input, filter: { search: '', kind: 'all', range: 'today' } });
    const routines = toHistoryDays({
      ...input,
      filter: { search: '', kind: 'routine', range: 'allTime' },
    });

    expect(searched.flatMap(day => day.entries.map(entry => entry.title))).toEqual([
      'Pay the phone bill',
    ]);
    expect(allTime.flatMap(day => day.entries.map(entry => entry.title))).toEqual([
      'Pay the phone bill',
      'Pay rent',
    ]);
    expect(today.flatMap(day => day.entries.map(entry => entry.title))).toEqual(['Water plants']);
    expect(routines).toEqual([]);
  });

  it('matches the search against what happened and the kind of each entry', () => {
    const taskId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const events = [
      {
        id: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
        occurredAt: '2026-12-12T09:00:00.000Z',
        itemType: 'task' as const,
        itemId: taskId,
        eventType: 'statusChanged' as const,
        changes: { status: { old: 'ready' as const, new: 'done' as const } },
      },
      {
        id: '4d6f8a0b-3e5a-4c7d-9e1f-2a3b4c5d6e7f',
        occurredAt: '2026-12-12T10:00:00.000Z',
        itemType: 'step' as const,
        itemId: stepId,
        eventType: 'edited' as const,
        changes: { title: { old: 'Stamps', new: 'Buy stamps' } },
      },
    ];
    const input = {
      events,
      routines: [],
      tasks: [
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
              status: 'ready' as const,
              timeSpentSeconds: null,
              finishedRounds: 0,
              finishedLoops: 0,
            },
          ],
        },
      ],
      dayAndTimeHistory: [],
      deviceTimeZone: 'UTC',
      now: '2026-12-12T15:00:00.000Z',
    };

    const statusSearch = toHistoryDays({
      ...input,
      filter: { search: 'status changed', kind: 'all', range: 'allTime' },
    });
    const kindSearch = toHistoryDays({
      ...input,
      filter: { search: 'step', kind: 'all', range: 'allTime' },
    });

    expect(statusSearch.flatMap(day => day.entries.map(entry => entry.title))).toEqual(['Errands']);
    expect(kindSearch.flatMap(day => day.entries.map(entry => entry.title))).toEqual([
      'Buy stamps',
    ]);
  });
});
