import { describe, expect, it } from 'vitest';

import { taskChangesSchema } from '../../src/task/task.domain';
import { toStepsUpdate } from '../../src/task/task-progress.helpers';

describe('step groups in a save request', () => {
  it('accepts the Tabata task with Round nested in Set', () => {
    const changes = {
      title: 'Tabata',
      steps: [
        { title: 'Work', estimateSeconds: 20, groupKey: 'round' },
        { title: 'Rest', estimateSeconds: 10, groupKey: 'round' },
        { title: 'Set break', estimateSeconds: 60, groupKey: 'set' },
      ],
      groups: [
        { key: 'set', title: 'Set', loopCount: 3, parentKey: null },
        { key: 'round', title: 'Round', loopCount: 8, parentKey: 'set' },
      ],
    };

    expect(taskChangesSchema.safeParse(changes).success).toBe(true);
  });

  it('refuses a group whose steps are not next to each other', () => {
    const changes = {
      title: 'Workout',
      steps: [
        { title: 'Squats', estimateSeconds: 60, groupKey: 'circuit' },
        { title: 'Water', estimateSeconds: 30 },
        { title: 'Lunges', estimateSeconds: 60, groupKey: 'circuit' },
      ],
      groups: [{ key: 'circuit', title: 'Circuit', loopCount: 3, parentKey: null }],
    };

    const result = taskChangesSchema.safeParse(changes);

    expect(result.error?.issues.map(issue => issue.message)).toEqual([
      "Keep each group's steps next to each other.",
    ]);
  });

  it('refuses a group with no steps', () => {
    const changes = {
      title: 'Workout',
      steps: [{ title: 'Squats', estimateSeconds: 60 }],
      groups: [{ key: 'circuit', title: 'Circuit', loopCount: 3, parentKey: null }],
    };

    const result = taskChangesSchema.safeParse(changes);

    expect(result.error?.issues.map(issue => issue.message)).toEqual([
      'Put at least one step in each group.',
    ]);
  });

  it('refuses a step in a group that the request does not send', () => {
    const changes = {
      title: 'Workout',
      steps: [{ title: 'Squats', estimateSeconds: 60, groupKey: 'circuit' }],
    };

    const result = taskChangesSchema.safeParse(changes);

    expect(result.error?.issues.map(issue => issue.message)).toEqual([
      'Send each group that a step or a group names.',
    ]);
  });

  it('refuses a group that contains itself', () => {
    const changes = {
      title: 'Workout',
      steps: [{ title: 'Squats', estimateSeconds: 60, groupKey: 'circuit' }],
      groups: [
        { key: 'circuit', title: 'Circuit', loopCount: 3, parentKey: 'round' },
        { key: 'round', title: 'Round', loopCount: 2, parentKey: 'circuit' },
      ],
    };

    const result = taskChangesSchema.safeParse(changes);

    expect(result.error?.issues.map(issue => issue.message)).toEqual([
      'A group cannot contain itself.',
    ]);
  });

  it('refuses a request with no groups whose step order splits a saved group', () => {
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
          title: 'Lunges',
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
    const changes = {
      steps: [
        { id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', title: 'Squats', estimateSeconds: 60 },
        { title: 'Water', estimateSeconds: 30 },
        { id: '0b9e8d7c-6a5b-4c3d-9e2f-1a0b9c8d7e6f', title: 'Lunges', estimateSeconds: 60 },
      ],
    };

    expect(toStepsUpdate(before, changes, () => 'unused')).toEqual({
      type: 'refused',
      issue: 'splitGroup',
    });
  });
});
