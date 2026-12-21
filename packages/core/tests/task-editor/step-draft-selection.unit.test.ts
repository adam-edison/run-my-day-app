import { describe, expect, it } from 'vitest';

import type { StepDraft } from '../../src/task-editor/step-draft.domain';
import { toItemSteps } from '../../src/task-editor/step-items.helpers';
import { toCopiedItems } from '../../src/task-editor/step-paste.helpers';
import { toTaskDraft } from '../_fixtures/task-editor/task-draft';

describe('selected step drafts in the task editor', () => {
  it('lists the selected steps in list order, whatever order they were selected in', () => {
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

    const copied = toCopiedItems(toTaskDraft(steps), ['floor', 'dishes']).flatMap(toItemSteps);

    expect(copied.map(step => step.title)).toEqual(['Dishes', 'Floor']);
  });
});
