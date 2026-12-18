import { describe, expect, it } from 'vitest';

import type { StepDraft } from '../../src/task-editor/step-draft.domain';
import { insertStepDraft } from '../../src/task-editor/step-draft.helpers';

describe('inserting a step draft', () => {
  it('inserts a step titled with its new position between two steps', () => {
    const steps: StepDraft[] = [
      {
        key: 'dishes',
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'done',
      },
      {
        key: 'floor',
        title: 'Floor',
        estimateSeconds: 900,
        loopCount: 2,
        waitForDone: true,
        groupId: null,
        status: 'ready',
      },
    ];

    expect(insertStepDraft(steps, 'new-1', 1)).toEqual([
      {
        key: 'dishes',
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'done',
      },
      {
        key: 'new-1',
        title: 'Step 2',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready',
      },
      {
        key: 'floor',
        title: 'Floor',
        estimateSeconds: 900,
        loopCount: 2,
        waitForDone: true,
        groupId: null,
        status: 'ready',
      },
    ]);
  });

  it('inserts a step titled Step 1 before the first step', () => {
    const steps: StepDraft[] = [
      {
        key: 'dishes',
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready',
      },
    ];

    expect(insertStepDraft(steps, 'new-1', 0)).toEqual([
      {
        key: 'new-1',
        title: 'Step 1',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready',
      },
      {
        key: 'dishes',
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready',
      },
    ]);
  });
});
