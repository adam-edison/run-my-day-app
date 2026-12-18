import { describe, expect, it } from 'vitest';

import type { StepDraft } from '../../src/task-editor/step-draft.domain';
import { pasteStepDrafts } from '../../src/task-editor/step-draft.helpers';

describe('pasting step drafts at the end of the task editor list', () => {
  it('pastes copied steps at the end of the list', () => {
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
      {
        key: 'floor',
        title: 'Floor',
        estimateSeconds: 900,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready',
      },
    ];
    const copied: StepDraft[] = [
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

    const pasted = pasteStepDrafts(steps, {
      position: { type: 'end' },
      copiedSteps: copied,
      toKey: index => `pasted-${index}`,
    });

    expect(pasted.map(step => step.title)).toEqual(['Dishes', 'Floor', 'Dishes']);
  });

  it('leaves the steps unchanged when the chosen step is no longer in the list', () => {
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
    const copied: StepDraft[] = [
      {
        key: 'floor',
        title: 'Floor',
        estimateSeconds: 900,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready',
      },
    ];

    const pasted = pasteStepDrafts(steps, {
      position: { type: 'after', key: 'counters' },
      copiedSteps: copied,
      toKey: index => `pasted-${index}`,
    });

    expect(pasted).toEqual([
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
