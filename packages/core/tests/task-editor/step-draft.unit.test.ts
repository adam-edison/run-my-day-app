import { describe, expect, it } from 'vitest';

import type { Step } from '../../src/task/task.domain';
import type { StepDraft } from '../../src/task-editor/step-draft.domain';
import {
  addStepDraft,
  changeStepEstimateDraft,
  renameStepDraft,
  toStepDrafts,
} from '../../src/task-editor/step-draft.helpers';

describe('step drafts in the task editor', () => {
  it('keys each loaded step by its ID', () => {
    const id = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const steps: Step[] = [
      {
        id,
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'done',
        timeSpentSeconds: 540,
      },
    ];

    expect(toStepDrafts(steps)).toEqual([
      {
        key: id,
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'done',
      },
    ]);
  });

  it('adds a step titled with its number and a 5-minute estimate at the end', () => {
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

    expect(addStepDraft(steps, 'new-1')).toEqual([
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
        key: 'new-1',
        title: 'Step 2',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready',
      },
    ]);
  });

  it('renames only the chosen step', () => {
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
        estimateSeconds: 600,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready',
      },
    ];

    expect(renameStepDraft(steps, 'floor', 'Mop floor')).toEqual([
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
        title: 'Mop floor',
        estimateSeconds: 600,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready',
      },
    ]);
  });

  it('changes only the estimate of the chosen step', () => {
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
        estimateSeconds: 600,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready',
      },
    ];

    expect(changeStepEstimateDraft(steps, 'floor', 90)).toEqual([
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
        estimateSeconds: 90,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready',
      },
    ]);
  });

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
      },
    ]);
  });
});
