import { describe, expect, it } from 'vitest';

import type { StepDraft } from '../../src/task-editor/step-draft.domain';
import { pasteStepDrafts } from '../../src/task-editor/step-draft.helpers';

describe('pasting step drafts in the task editor', () => {
  it('pastes copied steps after the chosen step, in their copied order, as new steps', () => {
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
        key: 'counters',
        title: 'Counters',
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
        status: 'done',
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
      {
        key: 'counters',
        title: 'Counters',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready',
      },
      {
        key: 'pasted-0',
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready',
      },
      {
        key: 'pasted-1',
        title: 'Floor',
        estimateSeconds: 900,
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
    ]);
  });

  it('pastes copied steps before the chosen step', () => {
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
      position: { type: 'before', key: 'dishes' },
      copiedSteps: copied,
      toKey: index => `pasted-${index}`,
    });

    expect(pasted.map(step => step.title)).toEqual(['Floor', 'Dishes', 'Floor']);
  });
});
