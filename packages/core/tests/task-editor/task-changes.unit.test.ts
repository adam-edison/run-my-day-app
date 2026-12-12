import { describe, expect, it } from 'vitest';

import { hasTaskChanges } from '../../src/task-editor/task-changes.helpers';

describe('unsaved task changes', () => {
  it('finds none when the title and steps match the saved task', () => {
    const id = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none' as const,
      title: 'Clean kitchen',
      status: 'ready' as const,
      steps: [
        {
          id,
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
    const steps = [
      {
        key: id,
        id,
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: null,
      },
    ];

    expect(
      hasTaskChanges(task, {
        title: 'Clean kitchen',
        status: 'ready',
        priority: 'none',
        steps,
        groups: [],
      })
    ).toBe(false);
  });

  it('finds a changed step estimate', () => {
    const id = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none' as const,
      title: 'Clean kitchen',
      status: 'ready' as const,
      steps: [
        {
          id,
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
    const steps = [
      {
        key: id,
        id,
        title: 'Dishes',
        estimateSeconds: 300,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: null,
      },
    ];

    expect(
      hasTaskChanges(task, {
        title: 'Clean kitchen',
        status: 'ready',
        priority: 'none',
        steps,
        groups: [],
      })
    ).toBe(true);
  });

  it('finds a changed title', () => {
    const id = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none' as const,
      title: 'Clean kitchen',
      status: 'ready' as const,
      steps: [
        {
          id,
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
    const steps = [
      {
        key: id,
        id,
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: null,
      },
    ];

    expect(
      hasTaskChanges(task, {
        title: 'Clean the kitchen',
        status: 'ready',
        priority: 'none',
        steps,
        groups: [],
      })
    ).toBe(true);
  });
});
