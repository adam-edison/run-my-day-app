import { describe, expect, it } from 'vitest';

import { deleteStepDraft } from '../../src/task-editor/step-draft.helpers';
import { dropStepDraft } from '../../src/task-editor/step-move.helpers';

describe('step order in the task editor', () => {
  it('drops Floor at the top of Clean kitchen', () => {
    const steps = [
      {
        key: 'dishes',
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: null,
      },
      {
        key: 'counters',
        title: 'Counters',
        estimateSeconds: 300,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: null,
      },
      {
        key: 'floor',
        title: 'Floor',
        estimateSeconds: 600,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: null,
      },
    ];

    const moved = dropStepDraft({ steps, groups: [] }, 'floor', 0);

    expect(moved.map(step => step.title)).toEqual(['Floor', 'Dishes', 'Counters']);
  });

  it('keeps the order when the last step is dropped past the end of the list', () => {
    const steps = [
      {
        key: 'dishes',
        title: 'Dishes',
        estimateSeconds: 600,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: null,
      },
      {
        key: 'floor',
        title: 'Floor',
        estimateSeconds: 600,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: null,
      },
    ];

    const moved = dropStepDraft({ steps, groups: [] }, 'floor', 2);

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
        groupKey: null,
      },
      {
        key: 'counters',
        title: 'Counters',
        estimateSeconds: 300,
        loopCount: 1,
        status: 'ready' as const,
        groupKey: null,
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
          groupKey: null,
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
        groupKey: null,
      },
    ];

    expect(deleteStepDraft(steps, 'dishes')).toEqual({ type: 'refused' });
  });
});
