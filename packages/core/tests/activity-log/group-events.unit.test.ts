import { describe, expect, it } from 'vitest';

import { toTaskEditedEvents } from '../../src/activity-log/task-events.helpers';

describe('group edits in the activity log', () => {
  it('records grouping a step as an edit of the task’s steps and groups', () => {
    const before = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none' as const,
      status: 'ready' as const,
      title: 'Workout',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Squats',
          estimateSeconds: 60,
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
          title: 'Squats',
          estimateSeconds: 60,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
          groupId: '1a2b3c4d-0000-4000-8000-000000000001',
        },
      ],
      groups: [
        {
          id: '1a2b3c4d-0000-4000-8000-000000000001',
          title: 'Circuit',
          loopCount: 3,
          parentGroupId: null,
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
                title: 'Squats',
                estimateSeconds: 60,
                loopCount: 1,
                groupId: null,
              },
            ],
            new: [
              {
                id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
                title: 'Squats',
                estimateSeconds: 60,
                loopCount: 1,
                groupId: '1a2b3c4d-0000-4000-8000-000000000001',
              },
            ],
          },
          groups: {
            old: [],
            new: [
              {
                id: '1a2b3c4d-0000-4000-8000-000000000001',
                title: 'Circuit',
                loopCount: 3,
                parentGroupId: null,
              },
            ],
          },
        },
      },
    ]);
  });

  it('records a group loop count change as an edit of the task’s groups only', () => {
    const before = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none' as const,
      status: 'ready' as const,
      title: 'Workout',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Squats',
          estimateSeconds: 60,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
          groupId: '1a2b3c4d-0000-4000-8000-000000000001',
        },
      ],
      groups: [
        {
          id: '1a2b3c4d-0000-4000-8000-000000000001',
          title: 'Circuit',
          loopCount: 3,
          parentGroupId: null,
        },
      ],
    };
    const after = {
      ...before,
      groups: [
        {
          id: '1a2b3c4d-0000-4000-8000-000000000001',
          title: 'Circuit',
          loopCount: 4,
          parentGroupId: null,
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
          groups: {
            old: [
              {
                id: '1a2b3c4d-0000-4000-8000-000000000001',
                title: 'Circuit',
                loopCount: 3,
                parentGroupId: null,
              },
            ],
            new: [
              {
                id: '1a2b3c4d-0000-4000-8000-000000000001',
                title: 'Circuit',
                loopCount: 4,
                parentGroupId: null,
              },
            ],
          },
        },
      },
    ]);
  });
});
