import { describe, expect, it } from 'vitest';

import {
  addStepDraft,
  changeStepEstimateDraft,
  deleteStepDraft,
  moveStepDraft,
  renameStepDraft,
  toStepDrafts,
} from '../../src/task-editor/step-draft.helpers';

describe('step drafts in the task editor', () => {
  it('keys each loaded step by its ID', () => {
    const id = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const steps = [{ id, title: 'Dishes', estimateSeconds: 600 }];

    expect(toStepDrafts(steps)).toEqual([{ key: id, id, title: 'Dishes', estimateSeconds: 600 }]);
  });

  it('adds a step titled with its number and a 5-minute estimate at the end', () => {
    const steps = [{ key: 'dishes', title: 'Dishes', estimateSeconds: 600 }];

    expect(addStepDraft(steps, 'new-1')).toEqual([
      { key: 'dishes', title: 'Dishes', estimateSeconds: 600 },
      { key: 'new-1', title: 'Step 2', estimateSeconds: 300 },
    ]);
  });

  it('renames only the chosen step', () => {
    const steps = [
      { key: 'dishes', title: 'Dishes', estimateSeconds: 600 },
      { key: 'floor', title: 'Floor', estimateSeconds: 600 },
    ];

    expect(renameStepDraft(steps, 'floor', 'Mop floor')).toEqual([
      { key: 'dishes', title: 'Dishes', estimateSeconds: 600 },
      { key: 'floor', title: 'Mop floor', estimateSeconds: 600 },
    ]);
  });

  it('changes only the estimate of the chosen step', () => {
    const steps = [
      { key: 'dishes', title: 'Dishes', estimateSeconds: 600 },
      { key: 'floor', title: 'Floor', estimateSeconds: 600 },
    ];

    expect(changeStepEstimateDraft(steps, 'floor', 90)).toEqual([
      { key: 'dishes', title: 'Dishes', estimateSeconds: 600 },
      { key: 'floor', title: 'Floor', estimateSeconds: 90 },
    ]);
  });

  it('joins pasted lines of a step title with spaces', () => {
    const steps = [{ key: 'counters', title: 'Counters', estimateSeconds: 300 }];

    expect(renameStepDraft(steps, 'counters', 'Step C\nStep D')).toEqual([
      { key: 'counters', title: 'Step C Step D', estimateSeconds: 300 },
    ]);
  });

  it('moves Floor to the top of Clean kitchen', () => {
    const steps = [
      { key: 'dishes', title: 'Dishes', estimateSeconds: 600 },
      { key: 'counters', title: 'Counters', estimateSeconds: 300 },
      { key: 'floor', title: 'Floor', estimateSeconds: 600 },
    ];

    const moved = moveStepDraft(steps, 'floor', 0);

    expect(moved.map(step => step.title)).toEqual(['Floor', 'Dishes', 'Counters']);
  });

  it('keeps the order when a step moves past the end of the list', () => {
    const steps = [
      { key: 'dishes', title: 'Dishes', estimateSeconds: 600 },
      { key: 'floor', title: 'Floor', estimateSeconds: 600 },
    ];

    const moved = moveStepDraft(steps, 'floor', 2);

    expect(moved.map(step => step.title)).toEqual(['Dishes', 'Floor']);
  });

  it('deletes Counters from Clean kitchen', () => {
    const steps = [
      { key: 'dishes', title: 'Dishes', estimateSeconds: 600 },
      { key: 'counters', title: 'Counters', estimateSeconds: 300 },
    ];

    expect(deleteStepDraft(steps, 'counters')).toEqual({
      type: 'deleted',
      steps: [{ key: 'dishes', title: 'Dishes', estimateSeconds: 600 }],
    });
  });

  it("refuses to delete a task's last step", () => {
    const steps = [{ key: 'dishes', title: 'Dishes', estimateSeconds: 600 }];

    expect(deleteStepDraft(steps, 'dishes')).toEqual({ type: 'refused' });
  });
});
