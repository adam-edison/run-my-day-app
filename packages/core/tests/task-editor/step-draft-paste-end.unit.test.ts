import { describe, expect, it } from 'vitest';

import type { StepDraft } from '../../src/task-editor/step-draft.domain';
import { pasteItems } from '../../src/task-editor/step-paste.helpers';
import { toKeyMaker, toPlainItems, toTaskDraft } from '../_fixtures/task-editor/task-draft';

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
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
      {
        key: 'floor',
        title: 'Floor',
        estimateSeconds: 900,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready',
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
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
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ];

    const pasted = pasteItems(toTaskDraft(steps), {
      position: { type: 'end' },
      copiedItems: toPlainItems(copied),
      toKey: toKeyMaker('pasted'),
    }).steps;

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
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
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
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ];

    const pasted = pasteItems(toTaskDraft(steps), {
      position: { type: 'after', key: 'counters' },
      copiedItems: toPlainItems(copied),
      toKey: toKeyMaker('pasted'),
    }).steps;

    expect(pasted).toEqual([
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
    ]);
  });
});
