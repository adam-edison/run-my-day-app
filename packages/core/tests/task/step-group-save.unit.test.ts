import { describe, expect, it } from 'vitest';

import { toStepsUpdate } from '../../src/task/task-progress.helpers';

describe('step groups on save', () => {
  it('gives a new group a new ID, keeps the ID of a saved group, and puts each step in its group', () => {
    const before = {
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Work',
          estimateSeconds: 20,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
          groupId: '1a2b3c4d-0000-4000-8000-000000000002',
        },
      ],
      groups: [
        {
          id: '1a2b3c4d-0000-4000-8000-000000000002',
          title: 'Round',
          loopCount: 8,
          parentGroupId: null,
        },
      ],
    };
    const changes = {
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Work',
          estimateSeconds: 20,
          groupKey: '1a2b3c4d-0000-4000-8000-000000000002',
        },
        { title: 'Set break', estimateSeconds: 60, groupKey: 'new-group-1' },
      ],
      groups: [
        {
          id: '1a2b3c4d-0000-4000-8000-000000000002',
          key: '1a2b3c4d-0000-4000-8000-000000000002',
          title: 'Round',
          loopCount: 8,
          parentKey: 'new-group-1',
        },
        { key: 'new-group-1', title: 'Set', loopCount: 3, parentKey: null },
      ],
    };

    const update = toStepsUpdate(before, changes, () => '1a2b3c4d-0000-4000-8000-000000000001');

    expect(update).toEqual({
      type: 'resolved',
      groups: [
        {
          id: '1a2b3c4d-0000-4000-8000-000000000001',
          title: 'Set',
          loopCount: 3,
          parentGroupId: null,
        },
        {
          id: '1a2b3c4d-0000-4000-8000-000000000002',
          title: 'Round',
          loopCount: 8,
          parentGroupId: '1a2b3c4d-0000-4000-8000-000000000001',
        },
      ],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Work',
          estimateSeconds: 20,
          loopCount: 1,
          status: 'ready',
          timeSpentSeconds: null,
          groupId: '1a2b3c4d-0000-4000-8000-000000000002',
        },
        {
          title: 'Set break',
          estimateSeconds: 60,
          loopCount: 1,
          status: 'ready',
          timeSpentSeconds: null,
          groupId: '1a2b3c4d-0000-4000-8000-000000000001',
        },
      ],
    });
  });

  it('keeps the saved groups when a request has none and drops a group left with no steps', () => {
    const before = {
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
        {
          id: '0b9e8d7c-6a5b-4c3d-9e2f-1a0b9c8d7e6f',
          title: 'Stretch',
          estimateSeconds: 300,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
          groupId: '1a2b3c4d-0000-4000-8000-000000000002',
        },
      ],
      groups: [
        {
          id: '1a2b3c4d-0000-4000-8000-000000000001',
          title: 'Circuit',
          loopCount: 3,
          parentGroupId: null,
        },
        {
          id: '1a2b3c4d-0000-4000-8000-000000000002',
          title: 'Cool-down',
          loopCount: 1,
          parentGroupId: null,
        },
      ],
    };
    const changes = {
      steps: [
        { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Deep squats', estimateSeconds: 60 },
      ],
    };

    const update = toStepsUpdate(before, changes, () => 'unused');

    expect(update).toEqual({
      type: 'resolved',
      groups: [
        {
          id: '1a2b3c4d-0000-4000-8000-000000000001',
          title: 'Circuit',
          loopCount: 3,
          parentGroupId: null,
        },
      ],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Deep squats',
          estimateSeconds: 60,
          loopCount: 1,
          status: 'ready',
          timeSpentSeconds: null,
          groupId: '1a2b3c4d-0000-4000-8000-000000000001',
        },
      ],
    });
  });
});
