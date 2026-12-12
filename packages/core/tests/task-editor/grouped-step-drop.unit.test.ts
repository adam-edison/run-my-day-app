import { describe, expect, it } from 'vitest';

import { dropStepDraft } from '../../src/task-editor/step-move.helpers';

describe('dragging steps in groups in the task editor', () => {
  it('drops Sprint right under the Warm-up title as the first step of Warm-up', () => {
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

    const dropped = dropStepDraft({ steps, groups }, 'sprint', 1);

    expect(dropped.map(step => [step.title, step.groupKey])).toEqual([
      ['Sprint', 'warm-up'],
      ['Lunges', 'warm-up'],
      ['Squats', 'warm-up'],
    ]);
  });

  it('drops Lunges under Sprint and takes it out of Warm-up', () => {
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

    const dropped = dropStepDraft({ steps, groups }, 'lunges', 3);

    expect(dropped.map(step => [step.title, step.groupKey])).toEqual([
      ['Squats', 'warm-up'],
      ['Sprint', null],
      ['Lunges', null],
    ]);
  });
});
