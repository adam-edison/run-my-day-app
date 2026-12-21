import { describe, expect, it } from 'vitest';

import { toTaskEditedEvents } from '../../src/activity-log/task-events.helpers';

describe('due date events in the activity log', () => {
  it('records a due date move with the old and new due date and time', () => {
    const before = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: { date: '2026-12-18', time: null, isOptional: false },
      repeat: null,
      title: 'Submit form',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Submit form',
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
    const after = { ...before, due: { date: '2026-12-19', time: '17:00', isOptional: false } };

    expect(toTaskEditedEvents(before, after, '2026-12-10T10:05:00.000Z')).toEqual([
      {
        occurredAt: '2026-12-10T10:05:00.000Z',
        itemType: 'task',
        itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
        eventType: 'edited',
        changes: {
          due: {
            old: { date: '2026-12-18', time: null, isOptional: false },
            new: { date: '2026-12-19', time: '17:00', isOptional: false },
          },
        },
      },
    ]);
  });

  it('records a cleared due date with a new value of null', () => {
    const before = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: { date: '2026-12-18', time: '17:00', isOptional: false },
      repeat: null,
      title: 'Submit form',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Submit form',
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
    const after = { ...before, due: null };

    const events = toTaskEditedEvents(before, after, '2026-12-10T10:05:00.000Z');

    expect(events.map(event => event.changes)).toEqual([
      { due: { old: { date: '2026-12-18', time: '17:00', isOptional: false }, new: null } },
    ]);
  });
});
