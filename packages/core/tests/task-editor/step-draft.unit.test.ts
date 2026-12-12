import { describe, expect, it } from 'vitest';

import {
  addStepDraft,
  changeStepEstimateDraft,
  toSelectedStepDrafts,
  deleteStepDrafts,
  moveStepDraft,
  pasteStepDrafts,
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

  it('deletes Dishes and Floor from Clean kitchen', () => {
    const steps = [
      { key: 'dishes', title: 'Dishes', estimateSeconds: 600 },
      { key: 'counters', title: 'Counters', estimateSeconds: 300 },
      { key: 'floor', title: 'Floor', estimateSeconds: 900 },
    ];

    expect(deleteStepDrafts(steps, ['dishes', 'floor'])).toEqual({
      type: 'deleted',
      steps: [{ key: 'counters', title: 'Counters', estimateSeconds: 300 }],
    });
  });

  it("refuses to delete every one of a task's steps", () => {
    const steps = [
      { key: 'dishes', title: 'Dishes', estimateSeconds: 600 },
      { key: 'counters', title: 'Counters', estimateSeconds: 300 },
    ];

    expect(deleteStepDrafts(steps, ['dishes', 'counters'])).toEqual({ type: 'refused' });
  });

  it('lists the selected steps in list order, whatever order they were selected in', () => {
    const steps = [
      { key: 'dishes', title: 'Dishes', estimateSeconds: 600 },
      { key: 'counters', title: 'Counters', estimateSeconds: 300 },
      { key: 'floor', title: 'Floor', estimateSeconds: 600 },
    ];

    const copied = toSelectedStepDrafts(steps, ['floor', 'dishes']);

    expect(copied.map(step => step.title)).toEqual(['Dishes', 'Floor']);
  });

  it('pastes copied steps after the chosen step, in their copied order, as new steps', () => {
    const steps = [
      {
        key: 'dishes',
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Dishes',
        estimateSeconds: 600,
      },
      { key: 'counters', title: 'Counters', estimateSeconds: 300 },
      { key: 'floor', title: 'Floor', estimateSeconds: 900 },
    ];
    const copied = [
      {
        key: 'dishes',
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Dishes',
        estimateSeconds: 600,
      },
      { key: 'floor', title: 'Floor', estimateSeconds: 900 },
    ];

    const pasted = pasteStepDrafts(steps, {
      position: { type: 'after', key: 'counters' },
      copiedSteps: copied,
      toKey: index => `pasted-${index}`,
    });

    expect(pasted).toEqual([
      {
        key: 'dishes',
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Dishes',
        estimateSeconds: 600,
      },
      { key: 'counters', title: 'Counters', estimateSeconds: 300 },
      { key: 'pasted-0', title: 'Dishes', estimateSeconds: 600 },
      { key: 'pasted-1', title: 'Floor', estimateSeconds: 900 },
      { key: 'floor', title: 'Floor', estimateSeconds: 900 },
    ]);
  });

  it('pastes copied steps before the chosen step', () => {
    const steps = [
      { key: 'dishes', title: 'Dishes', estimateSeconds: 600 },
      { key: 'floor', title: 'Floor', estimateSeconds: 900 },
    ];
    const copied = [{ key: 'floor', title: 'Floor', estimateSeconds: 900 }];

    const pasted = pasteStepDrafts(steps, {
      position: { type: 'before', key: 'dishes' },
      copiedSteps: copied,
      toKey: index => `pasted-${index}`,
    });

    expect(pasted.map(step => step.title)).toEqual(['Floor', 'Dishes', 'Floor']);
  });

  it('pastes copied steps at the end of the list', () => {
    const steps = [
      { key: 'dishes', title: 'Dishes', estimateSeconds: 600 },
      { key: 'floor', title: 'Floor', estimateSeconds: 900 },
    ];
    const copied = [{ key: 'dishes', title: 'Dishes', estimateSeconds: 600 }];

    const pasted = pasteStepDrafts(steps, {
      position: { type: 'end' },
      copiedSteps: copied,
      toKey: index => `pasted-${index}`,
    });

    expect(pasted.map(step => step.title)).toEqual(['Dishes', 'Floor', 'Dishes']);
  });

  it('leaves the steps unchanged when the chosen step is no longer in the list', () => {
    const steps = [{ key: 'dishes', title: 'Dishes', estimateSeconds: 600 }];
    const copied = [{ key: 'floor', title: 'Floor', estimateSeconds: 900 }];

    const pasted = pasteStepDrafts(steps, {
      position: { type: 'after', key: 'counters' },
      copiedSteps: copied,
      toKey: index => `pasted-${index}`,
    });

    expect(pasted).toEqual([{ key: 'dishes', title: 'Dishes', estimateSeconds: 600 }]);
  });
});
