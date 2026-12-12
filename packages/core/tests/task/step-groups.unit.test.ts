import { describe, expect, it } from 'vitest';

import { toStepRunOrder } from '../../src/task/grouping.helpers';
import {
  toTaskEstimateSeconds,
  toTaskEstimateText,
  toTaskTree,
} from '../../src/task/task-estimate.helpers';

describe('step groups', () => {
  it('estimates the Tabata task as ((20 s + 10 s) x 8 + 60 s) x 3 = 15 min', () => {
    const groups = [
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
    ];
    const steps = [
      {
        title: 'Work',
        estimateSeconds: 20,
        loopCount: 1,
        groupId: '1a2b3c4d-0000-4000-8000-000000000002',
      },
      {
        title: 'Rest',
        estimateSeconds: 10,
        loopCount: 1,
        groupId: '1a2b3c4d-0000-4000-8000-000000000002',
      },
      {
        title: 'Set break',
        estimateSeconds: 60,
        loopCount: 1,
        groupId: '1a2b3c4d-0000-4000-8000-000000000001',
      },
    ];

    expect(toTaskEstimateSeconds({ steps, groups })).toBe(900);
    expect(toTaskEstimateText({ steps, groups })).toBe('15 min');
  });

  it('runs the Tabata task as 8 x (Work, Rest), Set break, three times', () => {
    const groups = [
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
    ];
    const steps = [
      {
        title: 'Work',
        estimateSeconds: 20,
        loopCount: 1,
        groupId: '1a2b3c4d-0000-4000-8000-000000000002',
      },
      {
        title: 'Rest',
        estimateSeconds: 10,
        loopCount: 1,
        groupId: '1a2b3c4d-0000-4000-8000-000000000002',
      },
      {
        title: 'Set break',
        estimateSeconds: 60,
        loopCount: 1,
        groupId: '1a2b3c4d-0000-4000-8000-000000000001',
      },
    ];
    const oneSet = [...Array.from({ length: 8 }, () => ['Work', 'Rest']).flat(), 'Set break'];

    const runOrder = toStepRunOrder(toTaskTree({ steps, groups }));

    expect(runOrder.map(step => step.title)).toEqual([...oneSet, ...oneSet, ...oneSet]);
  });

  it('runs a looped step inside a looped group with its own loops in each group loop', () => {
    const groups = [
      {
        id: '1a2b3c4d-0000-4000-8000-000000000001',
        title: 'Circuit',
        loopCount: 2,
        parentGroupId: null,
      },
    ];
    const steps = [
      {
        title: '10 push-ups',
        estimateSeconds: 120,
        loopCount: 2,
        groupId: '1a2b3c4d-0000-4000-8000-000000000001',
      },
      {
        title: '20 squats',
        estimateSeconds: 60,
        loopCount: 1,
        groupId: '1a2b3c4d-0000-4000-8000-000000000001',
      },
      { title: 'Stretch', estimateSeconds: 300, loopCount: 1, groupId: null },
    ];

    const runOrder = toStepRunOrder(toTaskTree({ steps, groups }));

    expect(runOrder.map(step => step.title)).toEqual([
      '10 push-ups',
      '10 push-ups',
      '20 squats',
      '10 push-ups',
      '10 push-ups',
      '20 squats',
      'Stretch',
    ]);
    expect(toTaskEstimateText({ steps, groups })).toBe('15 min');
  });

  it('shows a group with its items in order and a step after the group at the top level', () => {
    const groups = [
      {
        id: '1a2b3c4d-0000-4000-8000-000000000001',
        title: 'Warm-up',
        loopCount: 1,
        parentGroupId: null,
      },
    ];
    const steps = [
      { title: 'Jog', estimateSeconds: 300, loopCount: 1, groupId: null },
      {
        title: 'Lunges',
        estimateSeconds: 60,
        loopCount: 1,
        groupId: '1a2b3c4d-0000-4000-8000-000000000001',
      },
      {
        title: 'Squats',
        estimateSeconds: 60,
        loopCount: 1,
        groupId: '1a2b3c4d-0000-4000-8000-000000000001',
      },
      { title: 'Sprint', estimateSeconds: 120, loopCount: 1, groupId: null },
    ];

    const tree = toTaskTree({ steps, groups });

    expect(
      tree.map(item =>
        item.type === 'step'
          ? item.step.title
          : { group: item.group.title, items: item.items.map(child => child.type) }
      )
    ).toEqual(['Jog', { group: 'Warm-up', items: ['step', 'step'] }, 'Sprint']);
  });
});
