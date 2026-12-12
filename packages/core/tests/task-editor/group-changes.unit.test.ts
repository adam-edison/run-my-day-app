import { describe, expect, it } from 'vitest';

import { hasTaskChanges } from '../../src/task-editor/task-changes.helpers';

describe('unsaved task changes', () => {
  it('finds none for a saved group and finds a changed group loop count', () => {
    const stepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const groupId = '1a2b3c4d-0000-4000-8000-000000000001';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none' as const,
      title: 'Workout',
      status: 'ready' as const,
      steps: [
        {
          id: stepId,
          title: 'Squats',
          estimateSeconds: 60,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
          groupId,
        },
      ],
      groups: [{ id: groupId, title: 'Circuit', loopCount: 3, parentGroupId: null }],
    };
    const steps = [
      {
        key: stepId,
        id: stepId,
        title: 'Squats',
        estimateSeconds: 60,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: groupId,
      },
    ];
    const draft = { title: 'Workout', status: 'ready' as const, priority: 'none' as const, steps };
    const savedGroups = [
      { key: groupId, id: groupId, title: 'Circuit', loopCount: 3, parentKey: null },
    ];
    const loopedGroups = [
      { key: groupId, id: groupId, title: 'Circuit', loopCount: 4, parentKey: null },
    ];

    expect(hasTaskChanges(task, { ...draft, groups: savedGroups })).toBe(false);
    expect(hasTaskChanges(task, { ...draft, groups: loopedGroups })).toBe(true);
  });
});
