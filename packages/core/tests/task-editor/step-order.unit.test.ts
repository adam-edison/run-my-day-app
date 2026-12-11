import { describe, expect, it } from 'vitest';

import { deleteStepDraft, moveStepDraft } from '../../src/task-editor/step-draft.helpers';

describe('step order in the task editor', () => {
  it('moves Floor to the top of Clean kitchen', () => {
    const steps = [
      {
        key: 'dishes',
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        status: 'ready' as const,
      },
      {
        key: 'counters',
        title: 'Counters',
        estimateSeconds: 300,
        loopCount: 1,
        status: 'ready' as const,
      },
      {
        key: 'floor',
        title: 'Floor',
        estimateSeconds: 600,
        loopCount: 1,
        status: 'ready' as const,
      },
    ];

    const moved = moveStepDraft(steps, 'floor', 0);

    expect(moved.map(step => step.title)).toEqual(['Floor', 'Dishes', 'Counters']);
  });

  it('keeps the order when a step moves past the end of the list', () => {
    const steps = [
      {
        key: 'dishes',
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        status: 'ready' as const,
      },
      {
        key: 'floor',
        title: 'Floor',
        estimateSeconds: 600,
        loopCount: 1,
        status: 'ready' as const,
      },
    ];

    const moved = moveStepDraft(steps, 'floor', 2);

    expect(moved.map(step => step.title)).toEqual(['Dishes', 'Floor']);
  });

  it('deletes Counters from Clean kitchen', () => {
    const steps = [
      {
        key: 'dishes',
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        status: 'ready' as const,
      },
      {
        key: 'counters',
        title: 'Counters',
        estimateSeconds: 300,
        loopCount: 1,
        status: 'ready' as const,
      },
    ];

    expect(deleteStepDraft(steps, 'counters')).toEqual({
      type: 'deleted',
      steps: [
        {
          key: 'dishes',
          title: 'Dishes',
          estimateSeconds: 600,
          loopCount: 1,
          status: 'ready' as const,
        },
      ],
    });
  });

  it("refuses to delete a task's last step", () => {
    const steps = [
      {
        key: 'dishes',
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        status: 'ready' as const,
      },
    ];

    expect(deleteStepDraft(steps, 'dishes')).toEqual({ type: 'refused' });
  });
});
