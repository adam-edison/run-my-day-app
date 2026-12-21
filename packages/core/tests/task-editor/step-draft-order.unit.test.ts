import { moveKeyedDraft } from '../../src/editor/keyed-draft.helpers';
import { describe, expect, it } from 'vitest';

import type { StepDraft } from '../../src/task-editor/step-draft.domain';
import { deleteSelectedDrafts } from '../../src/task-editor/step-group-draft.helpers';
import { toTaskDraft } from '../_fixtures/task-editor/task-draft';

describe('moving, deleting, and selecting step drafts in the task editor', () => {
  it('moves Floor to the top of Clean kitchen', () => {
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

    const moved = moveKeyedDraft(steps, 'floor', 0);

    expect(moved.map(step => step.title)).toEqual(['Floor', 'Dishes', 'Counters']);
  });

  it('keeps the order when a step moves past the end of the list', () => {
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

    const moved = moveKeyedDraft(steps, 'floor', 2);

    expect(moved.map(step => step.title)).toEqual(['Dishes', 'Floor']);
  });

  it('deletes Dishes and Floor from Clean kitchen', () => {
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

    expect(deleteSelectedDrafts(toTaskDraft(steps), ['dishes', 'floor']).steps).toEqual([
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
    ]);
  });

  it("refuses to delete every one of a task's steps", () => {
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
    ];

    const draft = toTaskDraft(steps);

    expect(deleteSelectedDrafts(draft, ['dishes', 'counters'])).toBe(draft);
  });
});
