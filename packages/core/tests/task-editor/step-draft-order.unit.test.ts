import { moveKeyedDraft } from '../../src/editor/keyed-draft.helpers';
import { describe, expect, it } from 'vitest';

import type { StepDraft } from '../../src/task-editor/step-draft.domain';
import { deleteStepDrafts, toSelectedStepDrafts } from '../../src/task-editor/step-draft.helpers';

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
        estimateSeconds: 600,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready',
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

    expect(deleteStepDrafts(steps, ['dishes', 'floor'])).toEqual({
      type: 'deleted',
      steps: [
        {
          key: 'counters',
          title: 'Counters',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'ready',
        },
      ],
    });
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
    ];

    expect(deleteStepDrafts(steps, ['dishes', 'counters'])).toEqual({ type: 'refused' });
  });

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
        estimateSeconds: 600,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready',
      },
    ];

    const copied = toSelectedStepDrafts(steps, ['floor', 'dishes']);

    expect(copied.map(step => step.title)).toEqual(['Dishes', 'Floor']);
  });
});
