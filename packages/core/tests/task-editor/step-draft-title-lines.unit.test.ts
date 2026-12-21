import { describe, expect, it } from 'vitest';

import type { StepDraft } from '../../src/task-editor/step-draft.domain';
import { renameStepDraft } from '../../src/task-editor/step-draft.helpers';

describe('step titles pasted with several lines', () => {
  it('joins pasted lines of a step title with spaces', () => {
    const steps: StepDraft[] = [
      {
        key: 'counters',
        title: 'Counters',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready',
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ];

    expect(renameStepDraft(steps, 'counters', 'Step C\nStep D')).toEqual([
      {
        key: 'counters',
        title: 'Step C Step D',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready',
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ]);
  });
});
