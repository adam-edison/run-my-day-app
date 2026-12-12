import { describe, expect, it } from 'vitest';

import { nudgeStepDraft } from '../../src/task-editor/step-move.helpers';

describe('moving steps up and down in groups in the task editor', () => {
  it('moves Sprint up into the bottom of Warm-up, then up past Squats inside it', () => {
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

    const joined = nudgeStepDraft({ steps, groups }, 'sprint', 'up');
    const moved = nudgeStepDraft({ steps: joined, groups }, 'sprint', 'up');

    expect(joined.map(step => [step.title, step.groupKey])).toEqual([
      ['Lunges', 'warm-up'],
      ['Squats', 'warm-up'],
      ['Sprint', 'warm-up'],
    ]);
    expect(moved.map(step => [step.title, step.groupKey])).toEqual([
      ['Lunges', 'warm-up'],
      ['Sprint', 'warm-up'],
      ['Squats', 'warm-up'],
    ]);
  });

  it('moves Lunges up out of the top of Warm-up and keeps its place in the list', () => {
    const steps = [
      {
        key: 'jog',
        title: 'Jog',
        estimateSeconds: 300,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: null,
      },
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
    ];
    const groups = [{ key: 'warm-up', title: 'Warm-up', loopCount: 1, parentKey: null }];

    const moved = nudgeStepDraft({ steps, groups }, 'lunges', 'up');

    expect(moved.map(step => [step.title, step.groupKey])).toEqual([
      ['Jog', null],
      ['Lunges', null],
      ['Squats', 'warm-up'],
    ]);
  });

  it('moves Work down out of Round into Set, one group level per press', () => {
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

    const moved = nudgeStepDraft({ steps, groups }, 'work', 'down');

    expect(moved.map(step => [step.title, step.groupKey])).toEqual([
      ['Work', 'set'],
      ['Set break', 'set'],
    ]);
  });
});
