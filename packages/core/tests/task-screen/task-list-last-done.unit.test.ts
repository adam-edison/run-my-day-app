import { describe, expect, it } from 'vitest';

import { toTaskListItems } from '../../src/task-screen/task-list-items.helpers';

const weekly = {
  type: 'dueDates' as const,
  ifMissed: 'oweAll' as const,
  rule: { frequency: 'weekly' as const, interval: 1, days: ['wednesday' as const] },
  ends: { type: 'never' as const },
};

const steps = [
  {
    id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
    title: 'Water the plants',
    estimateSeconds: 300,
    loopCount: 1,
    waitForDone: false,
    groupId: null,
    status: 'ready' as const,
    timeSpentSeconds: null,
    finishedRounds: 0,
    finishedLoops: 0,
  },
];

describe('the last done text in task list items', () => {
  it('gives a repeating task its last completion date in the user time zone, with a year only when it is not this year, and leaves out a task never done or without a repeat', () => {
    const tasks = [
      {
        id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
        createdAt: '2026-12-01T10:00:00.000Z',
        lastCompletedAt: '2026-12-17T03:30:00.000Z',
        completionCount: 0,
        title: 'Water the plants',
        status: 'ready' as const,
        priority: 'none' as const,
        notes: '',
        groups: [],
        due: { date: '2026-12-23', time: null, isOptional: false },
        repeat: weekly,
        steps,
      },
      {
        id: '6e9d7c1f-9e4b-4b54-9e3f-1b2a5a8b0d22',
        createdAt: '2025-11-01T10:00:00.000Z',
        lastCompletedAt: '2025-11-04T15:00:00.000Z',
        completionCount: 0,
        title: 'Take out recycling',
        status: 'ready' as const,
        priority: 'none' as const,
        notes: '',
        groups: [],
        due: { date: '2025-11-12', time: null, isOptional: false },
        repeat: weekly,
        steps,
      },
      {
        id: '7fae8d20-af5c-4c65-af40-2c3b6b9c1e33',
        createdAt: '2026-12-01T10:00:00.000Z',
        lastCompletedAt: null,
        completionCount: 0,
        title: 'Clean the gutters',
        status: 'ready' as const,
        priority: 'none' as const,
        notes: '',
        groups: [],
        due: { date: '2026-12-23', time: null, isOptional: false },
        repeat: weekly,
        steps,
      },
      {
        id: '80bf9e31-b06d-4d76-b051-3d4c7cad2f44',
        createdAt: '2026-12-01T10:00:00.000Z',
        lastCompletedAt: '2026-12-15T15:00:00.000Z',
        completionCount: 0,
        title: 'Buy stamps',
        status: 'done' as const,
        priority: 'none' as const,
        notes: '',
        groups: [],
        due: null,
        repeat: null,
        steps,
      },
    ];

    const items = toTaskListItems({
      tasks,
      dayAndTimeHistory: [],
      deviceTimeZone: 'America/New_York',
      now: '2026-12-18T15:00:00.000Z',
    });

    expect(items.map(item => item.lastDoneText)).toEqual([
      'last done Dec 16',
      'last done Nov 4 2025',
      null,
      null,
    ]);
  });
});
