import { describe, expect, it } from 'vitest';

import type { Step } from '../../src/task/task.domain';
import type { StepDraft } from '../../src/task-editor/step-draft.domain';
import {
  changeStepEstimateDraft,
  renameStepDraft,
  toStepDrafts,
} from '../../src/task-editor/step-draft.helpers';
import { addStepItem } from '../../src/task-editor/step-group-draft.helpers';
import { toTaskDraft } from '../_fixtures/task-editor/task-draft';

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
        finishedRounds: 0,
        finishedLoops: 0,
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
        timeSpentSeconds: 540,
        finishedRounds: 0,
        finishedLoops: 0,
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
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ];

    expect(
      addStepItem(
        toTaskDraft(steps),
        { type: 'step', key: 'new-1', title: 'Step 2', estimateSeconds: 300, loopCount: 1 },
        null
      ).steps
    ).toEqual([
      {
        key: 'dishes',
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready',
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
      {
        key: 'new-1',
        title: 'Step 2',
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
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
      {
        key: 'floor',
        title: 'Floor',
        estimateSeconds: 600,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready',
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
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
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
      {
        key: 'floor',
        title: 'Mop floor',
        estimateSeconds: 600,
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
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
      {
        key: 'floor',
        title: 'Floor',
        estimateSeconds: 600,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready',
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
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
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
      {
        key: 'floor',
        title: 'Floor',
        estimateSeconds: 90,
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
