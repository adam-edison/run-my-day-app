import { describe, expect, it } from 'vitest';

import {
  changeStepLoopCountDraft,
  pasteStepDrafts,
} from '../../src/task-editor/step-draft.helpers';
import { hasTaskChanges } from '../../src/task-editor/task-changes.helpers';

describe('step loop counts in the task editor', () => {
  it('finds a changed step loop count as an unsaved change', () => {
    const id = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none' as const,
      title: 'Workout',
      status: 'ready' as const,
      steps: [
        {
          id,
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
    const steps = [
      {
        key: id,
        id,
        title: '10 push-ups',
        estimateSeconds: 120,
        loopCount: 3,
        status: 'ready' as const,
        groupKey: null,
      },
    ];

    expect(
      hasTaskChanges(task, {
        title: 'Workout',
        status: 'ready',
        priority: 'none',
        steps,
        groups: [],
      })
    ).toBe(true);
  });

  it('changes only the loop count of the chosen step', () => {
    const steps = [
      {
        key: 'warm-up',
        title: 'Warm up',
        estimateSeconds: 300,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: null,
      },
      {
        key: 'push-ups',
        title: '10 push-ups',
        estimateSeconds: 120,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: null,
      },
    ];

    expect(changeStepLoopCountDraft(steps, 'push-ups', 3)).toEqual([
      {
        key: 'warm-up',
        title: 'Warm up',
        estimateSeconds: 300,
        loopCount: 1,
        status: 'ready',
        groupKey: null,
      },
      {
        key: 'push-ups',
        title: '10 push-ups',
        estimateSeconds: 120,
        loopCount: 3,
        status: 'ready',
        groupKey: null,
      },
    ]);
  });

  it('pastes a copied step with its loop count', () => {
    const steps = [
      {
        key: 'warm-up',
        title: 'Warm up',
        estimateSeconds: 300,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: null,
      },
    ];
    const copied = [
      {
        key: 'push-ups',
        title: '10 push-ups',
        estimateSeconds: 120,
        loopCount: 3,
        status: 'ready' as const,
        groupKey: null,
      },
    ];

    const pasted = pasteStepDrafts(steps, {
      afterKey: 'warm-up',
      copiedSteps: copied,
      toKey: index => `pasted-${index}`,
    });

    expect(pasted).toEqual([
      {
        key: 'warm-up',
        title: 'Warm up',
        estimateSeconds: 300,
        loopCount: 1,
        status: 'ready',
        groupKey: null,
      },
      {
        key: 'pasted-0',
        title: '10 push-ups',
        estimateSeconds: 120,
        loopCount: 3,
        status: 'ready',
        groupKey: null,
      },
    ]);
  });
});
