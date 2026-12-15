import { describe, expect, it } from 'vitest';

import { toTaskListItems } from '../../src/task-screen/task-list-items.helpers';

describe('repeat text in task list items', () => {
  it('gives each repeating task its repeat text and a one-time task none', () => {
    const steps = [
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'First step',
        estimateSeconds: 300,
        status: 'ready' as const,
        timeSpentSeconds: null,
      },
    ];
    const tasks = [
      {
        id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
        createdAt: '2026-12-10T10:00:00.000Z',
        status: 'ready' as const,
        title: 'Water plants',
        steps,
        due: { date: '2026-12-14', time: null },
        repeat: {
          type: 'dueDates' as const,
          rule: {
            frequency: 'weekly' as const,
            interval: 1,
            days: ['monday' as const, 'wednesday' as const, 'friday' as const],
          },
          ends: { type: 'never' as const },
        },
      },
      {
        id: '6e9d7c1f-9e4b-4b54-9e3f-1b2a5a8b0d22',
        createdAt: '2026-12-10T10:00:00.000Z',
        status: 'ready' as const,
        title: 'Get a haircut',
        steps,
        due: { date: '2026-12-15', time: null },
        repeat: {
          type: 'completionDate' as const,
          interval: 3,
          unit: 'weeks' as const,
          ends: { type: 'afterCount' as const, count: 2 },
        },
      },
      {
        id: '7fae8d20-af5c-4c65-af40-2c3b6b9c1e33',
        createdAt: '2026-12-10T10:00:00.000Z',
        status: 'ready' as const,
        title: 'Renew passport',
        steps,
        due: { date: '2026-12-16', time: null },
        repeat: null,
      },
    ];

    const items = toTaskListItems({
      tasks,
      dayAndTimeHistory: [],
      deviceTimeZone: 'America/New_York',
      now: '2026-12-14T15:00:00.000Z',
    });

    expect(items.map(({ title, repeatText, dueText }) => ({ title, repeatText, dueText }))).toEqual(
      [
        {
          title: 'Water plants',
          repeatText: 'weekly on Monday, Wednesday, and Friday',
          dueText: 'due today',
        },
        {
          title: 'Get a haircut',
          repeatText: '3 weeks after completion, 2 times left',
          dueText: 'due tomorrow',
        },
        { title: 'Renew passport', repeatText: null, dueText: 'due 16 Dec' },
      ]
    );
  });
});
