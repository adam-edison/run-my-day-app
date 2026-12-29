import { describe, expect, it } from 'vitest';

import {
  toStatusChangedEvents,
  toTaskEditedEvents,
} from '../../src/activity-log/task-events.helpers';

describe('status events in the activity log', () => {
  it('records a task status change with the old and new status and no edit', () => {
    const before = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      due: null,
      repeat: null,
      title: 'Paint the bedroom',
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Paint the bedroom',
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
    };
    const after = { ...before, status: 'started' as const };

    expect(toTaskEditedEvents(before, after, '2026-12-10T10:05:00.000Z')).toEqual([]);
    expect(toStatusChangedEvents(before, after, '2026-12-10T10:05:00.000Z')).toEqual([
      {
        occurredAt: '2026-12-10T10:05:00.000Z',
        itemType: 'task',
        itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
        eventType: 'statusChanged',
        changes: { status: { old: 'ready', new: 'started' } },
      },
    ]);
  });

  it('records "Buy stamps" checked off with 35 min time spent, then its task done', () => {
    const before = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      due: null,
      repeat: null,
      title: 'Buy stamps',
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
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
    };
    const after = {
      ...before,
      status: 'done' as const,
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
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
    };

    expect(toStatusChangedEvents(before, after, '2026-12-10T15:00:00.000Z')).toEqual([
      {
        occurredAt: '2026-12-10T15:00:00.000Z',
        itemType: 'step',
        itemId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        eventType: 'statusChanged',
        changes: {
          status: { old: 'ready', new: 'done' },
          timeSpentSeconds: { old: null, new: 2100 },
        },
      },
      {
        occurredAt: '2026-12-10T15:00:00.000Z',
        itemType: 'task',
        itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
        eventType: 'statusChanged',
        changes: { status: { old: 'ready', new: 'done' } },
      },
    ]);
  });

  it('records a step marked done with an empty answer without a time spent', () => {
    const before = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      due: null,
      repeat: null,
      title: 'Clean kitchen',
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Dishes',
          estimateSeconds: 600,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'ready' as const,
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
        },
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e60',
          title: 'Floor',
          estimateSeconds: 600,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'ready' as const,
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
    };
    const after = {
      ...before,
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Dishes',
          estimateSeconds: 600,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'done' as const,
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
        },
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e60',
          title: 'Floor',
          estimateSeconds: 600,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'ready' as const,
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
    };

    expect(toStatusChangedEvents(before, after, '2026-12-10T15:00:00.000Z')).toEqual([
      {
        occurredAt: '2026-12-10T15:00:00.000Z',
        itemType: 'step',
        itemId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        eventType: 'statusChanged',
        changes: { status: { old: 'ready', new: 'done' } },
      },
    ]);
  });
});
