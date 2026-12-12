import { describe, expect, it } from 'vitest';

import { applyStepStatuses, pasteStepDrafts } from '../../src/task-editor/step-draft.helpers';

describe('step statuses in the task editor', () => {
  it('pastes a copied done step as a new Ready step', () => {
    const steps = [
      {
        key: 'floor',
        title: 'Floor',
        estimateSeconds: 900,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: null,
      },
    ];
    const copied = [
      {
        key: 'dishes',
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        status: 'done' as const,
        groupKey: null,
      },
    ];

    const pasted = pasteStepDrafts(steps, {
      afterKey: 'floor',
      copiedSteps: copied,
      toKey: index => `pasted-${index}`,
    });

    expect(pasted).toEqual([
      {
        key: 'floor',
        title: 'Floor',
        estimateSeconds: 900,
        loopCount: 1,
        status: 'ready',
        groupKey: null,
      },
      {
        key: 'pasted-0',
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        status: 'ready',
        groupKey: null,
      },
    ]);
  });

  it('takes the status of each saved step after a step is marked done', () => {
    const drafts = [
      {
        key: 'stamps',
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Buy 10 stamps',
        estimateSeconds: 1200,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: null,
      },
      {
        key: 'new-1',
        title: 'Post the letter',
        estimateSeconds: 300,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: null,
      },
    ];
    const savedSteps = [
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Buy stamps',
        estimateSeconds: 1200,
        loopCount: 1,
        status: 'done' as const,
        timeSpentSeconds: 2100,
        groupId: null,
      },
    ];

    expect(applyStepStatuses(drafts, savedSteps)).toEqual([
      {
        key: 'stamps',
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Buy 10 stamps',
        estimateSeconds: 1200,
        loopCount: 1,
        status: 'done',
        groupKey: null,
      },
      {
        key: 'new-1',
        title: 'Post the letter',
        estimateSeconds: 300,
        loopCount: 1,
        status: 'ready',
        groupKey: null,
      },
    ]);
  });
});
