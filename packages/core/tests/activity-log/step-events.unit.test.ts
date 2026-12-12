import { describe, expect, it } from 'vitest';

import { toTaskEditedEvents } from '../../src/activity-log/task-events.helpers';

describe('step edits in the activity log', () => {
  it('records a step change as an edit of the task’s steps', () => {
    const before = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none' as const,
      status: 'ready' as const,
      title: 'Clean kitchen',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Dishes',
          estimateSeconds: 600,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
          groupId: null,
        },
      ],
      groups: [],
    };
    const after = {
      ...before,
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Dishes',
          estimateSeconds: 300,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
          groupId: null,
        },
      ],
    };

    expect(toTaskEditedEvents(before, after, '2026-12-10T10:05:00.000Z')).toEqual([
      {
        occurredAt: '2026-12-10T10:05:00.000Z',
        itemType: 'task',
        itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
        eventType: 'edited',
        changes: {
          steps: {
            old: [
              {
                id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
                title: 'Dishes',
                estimateSeconds: 600,
                loopCount: 1,
                groupId: null,
              },
            ],
            new: [
              {
                id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
                title: 'Dishes',
                estimateSeconds: 300,
                loopCount: 1,
                groupId: null,
              },
            ],
          },
        },
      },
    ]);
  });

  it('records a loop count change as an edit of the task’s steps', () => {
    const before = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none' as const,
      status: 'ready' as const,
      title: 'Workout',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: '10 push-ups',
          estimateSeconds: 120,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
          groupId: null,
        },
      ],
      groups: [],
    };
    const after = {
      ...before,
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: '10 push-ups',
          estimateSeconds: 120,
          loopCount: 3,
          status: 'ready' as const,
          timeSpentSeconds: null,
          groupId: null,
        },
      ],
    };

    expect(toTaskEditedEvents(before, after, '2026-12-10T10:05:00.000Z')).toEqual([
      {
        occurredAt: '2026-12-10T10:05:00.000Z',
        itemType: 'task',
        itemId: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
        eventType: 'edited',
        changes: {
          steps: {
            old: [
              {
                id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
                title: '10 push-ups',
                estimateSeconds: 120,
                loopCount: 1,
                groupId: null,
              },
            ],
            new: [
              {
                id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
                title: '10 push-ups',
                estimateSeconds: 120,
                loopCount: 3,
                groupId: null,
              },
            ],
          },
        },
      },
    ]);
  });
});
