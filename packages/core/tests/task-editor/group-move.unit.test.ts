import { describe, expect, it } from 'vitest';

import { nudgeGroupDraft } from '../../src/task-editor/step-move.helpers';

describe('moving groups up and down in the task editor', () => {
  it('moves Warm-up down past Sprint and keeps its steps together', () => {
    const steps = [
      {
        key: 'lunges',
        title: 'Lunges',
        estimateSeconds: 60,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: 'warm-up',
      },
      {
        key: 'squats',
        title: 'Squats',
        estimateSeconds: 60,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: 'warm-up',
      },
      {
        key: 'sprint',
        title: 'Sprint',
        estimateSeconds: 120,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: null,
      },
    ];
    const groups = [{ key: 'warm-up', title: 'Warm-up', loopCount: 1, parentKey: null }];

    const moved = nudgeGroupDraft({ steps, groups }, 'warm-up', 'down');

    expect(moved.steps.map(step => [step.title, step.groupKey])).toEqual([
      ['Sprint', null],
      ['Lunges', 'warm-up'],
      ['Squats', 'warm-up'],
    ]);
  });

  it('moves Round up past Warm-up, a sibling group, inside Set', () => {
    const steps = [
      {
        key: 'jog',
        title: 'Jog',
        estimateSeconds: 60,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: 'warm-up',
      },
      {
        key: 'work',
        title: 'Work',
        estimateSeconds: 20,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: 'round',
      },
    ];
    const groups = [
      { key: 'set', title: 'Set', loopCount: 3, parentKey: null },
      { key: 'warm-up', title: 'Warm-up', loopCount: 1, parentKey: 'set' },
      { key: 'round', title: 'Round', loopCount: 8, parentKey: 'set' },
    ];

    const moved = nudgeGroupDraft({ steps, groups }, 'round', 'up');

    expect(moved.steps.map(step => step.title)).toEqual(['Work', 'Jog']);
  });

  it('moves Round up out of the top of Set', () => {
    const steps = [
      {
        key: 'work',
        title: 'Work',
        estimateSeconds: 20,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: 'round',
      },
      {
        key: 'break',
        title: 'Set break',
        estimateSeconds: 60,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: 'set',
      },
    ];
    const groups = [
      { key: 'set', title: 'Set', loopCount: 3, parentKey: null },
      { key: 'round', title: 'Round', loopCount: 8, parentKey: 'set' },
    ];

    const moved = nudgeGroupDraft({ steps, groups }, 'round', 'up');

    expect(moved.groups).toEqual([
      { key: 'set', title: 'Set', loopCount: 3, parentKey: null },
      { key: 'round', title: 'Round', loopCount: 8, parentKey: null },
    ]);
    expect(moved.steps.map(step => step.title)).toEqual(['Work', 'Set break']);
  });
});
