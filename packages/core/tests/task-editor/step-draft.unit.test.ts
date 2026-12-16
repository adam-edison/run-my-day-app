import { moveKeyedDraft } from '../../src/editor/keyed-draft.helpers';
import { describe, expect, it } from 'vitest';

import {
  addStepDraft,
  changeStepEstimateDraft,
  toSelectedStepDrafts,
  deleteStepDrafts,
  pasteStepDrafts,
  renameStepDraft,
  toStepDrafts,
} from '../../src/task-editor/step-draft.helpers';

describe('step drafts in the task editor', () => {
  it('keys each loaded step by its ID', () => {
    const id = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const steps = [
      { id, title: 'Dishes', estimateSeconds: 600, status: 'done' as const, timeSpentSeconds: 540 },
    ];

    expect(toStepDrafts(steps)).toEqual([
      { key: id, title: 'Dishes', estimateSeconds: 600, status: 'done' },
    ]);
  });

  it('adds a step titled with its number and a 5-minute estimate at the end', () => {
    const steps = [
      { key: 'dishes', title: 'Dishes', estimateSeconds: 600, status: 'ready' as const },
    ];

    expect(addStepDraft(steps, 'new-1')).toEqual([
      { key: 'dishes', title: 'Dishes', estimateSeconds: 600, status: 'ready' as const },
      { key: 'new-1', title: 'Step 2', estimateSeconds: 300, status: 'ready' as const },
    ]);
  });

  it('renames only the chosen step', () => {
    const steps = [
      { key: 'dishes', title: 'Dishes', estimateSeconds: 600, status: 'ready' as const },
      { key: 'floor', title: 'Floor', estimateSeconds: 600, status: 'ready' as const },
    ];

    expect(renameStepDraft(steps, 'floor', 'Mop floor')).toEqual([
      { key: 'dishes', title: 'Dishes', estimateSeconds: 600, status: 'ready' as const },
      { key: 'floor', title: 'Mop floor', estimateSeconds: 600, status: 'ready' as const },
    ]);
  });

  it('changes only the estimate of the chosen step', () => {
    const steps = [
      { key: 'dishes', title: 'Dishes', estimateSeconds: 600, status: 'ready' as const },
      { key: 'floor', title: 'Floor', estimateSeconds: 600, status: 'ready' as const },
    ];

    expect(changeStepEstimateDraft(steps, 'floor', 90)).toEqual([
      { key: 'dishes', title: 'Dishes', estimateSeconds: 600, status: 'ready' as const },
      { key: 'floor', title: 'Floor', estimateSeconds: 90, status: 'ready' as const },
    ]);
  });

  it('joins pasted lines of a step title with spaces', () => {
    const steps = [
      { key: 'counters', title: 'Counters', estimateSeconds: 300, status: 'ready' as const },
    ];

    expect(renameStepDraft(steps, 'counters', 'Step C\nStep D')).toEqual([
      { key: 'counters', title: 'Step C Step D', estimateSeconds: 300, status: 'ready' as const },
    ]);
  });

  it('moves Floor to the top of Clean kitchen', () => {
    const steps = [
      { key: 'dishes', title: 'Dishes', estimateSeconds: 600, status: 'ready' as const },
      { key: 'counters', title: 'Counters', estimateSeconds: 300, status: 'ready' as const },
      { key: 'floor', title: 'Floor', estimateSeconds: 600, status: 'ready' as const },
    ];

    const moved = moveKeyedDraft(steps, 'floor', 0);

    expect(moved.map(step => step.title)).toEqual(['Floor', 'Dishes', 'Counters']);
  });

  it('keeps the order when a step moves past the end of the list', () => {
    const steps = [
      { key: 'dishes', title: 'Dishes', estimateSeconds: 600, status: 'ready' as const },
      { key: 'floor', title: 'Floor', estimateSeconds: 600, status: 'ready' as const },
    ];

    const moved = moveKeyedDraft(steps, 'floor', 2);

    expect(moved.map(step => step.title)).toEqual(['Dishes', 'Floor']);
  });

  it('deletes Dishes and Floor from Clean kitchen', () => {
    const steps = [
      { key: 'dishes', title: 'Dishes', estimateSeconds: 600, status: 'ready' as const },
      { key: 'counters', title: 'Counters', estimateSeconds: 300, status: 'ready' as const },
      { key: 'floor', title: 'Floor', estimateSeconds: 900, status: 'ready' as const },
    ];

    expect(deleteStepDrafts(steps, ['dishes', 'floor'])).toEqual({
      type: 'deleted',
      steps: [
        { key: 'counters', title: 'Counters', estimateSeconds: 300, status: 'ready' as const },
      ],
    });
  });

  it("refuses to delete every one of a task's steps", () => {
    const steps = [
      { key: 'dishes', title: 'Dishes', estimateSeconds: 600, status: 'ready' as const },
      { key: 'counters', title: 'Counters', estimateSeconds: 300, status: 'ready' as const },
    ];

    expect(deleteStepDrafts(steps, ['dishes', 'counters'])).toEqual({ type: 'refused' });
  });

  it('lists the selected steps in list order, whatever order they were selected in', () => {
    const steps = [
      { key: 'dishes', title: 'Dishes', estimateSeconds: 600, status: 'ready' as const },
      { key: 'counters', title: 'Counters', estimateSeconds: 300, status: 'ready' as const },
      { key: 'floor', title: 'Floor', estimateSeconds: 600, status: 'ready' as const },
    ];

    const copied = toSelectedStepDrafts(steps, ['floor', 'dishes']);

    expect(copied.map(step => step.title)).toEqual(['Dishes', 'Floor']);
  });

  it('pastes copied steps after the chosen step, in their copied order, as new steps', () => {
    const steps = [
      { key: 'dishes', title: 'Dishes', estimateSeconds: 600, status: 'ready' as const },
      { key: 'counters', title: 'Counters', estimateSeconds: 300, status: 'ready' as const },
      { key: 'floor', title: 'Floor', estimateSeconds: 900, status: 'ready' as const },
    ];
    const copied = [
      { key: 'dishes', title: 'Dishes', estimateSeconds: 600, status: 'done' as const },
      { key: 'floor', title: 'Floor', estimateSeconds: 900, status: 'ready' as const },
    ];

    const pasted = pasteStepDrafts(steps, {
      position: { type: 'after', key: 'counters' },
      copiedSteps: copied,
      toKey: index => `pasted-${index}`,
    });

    expect(pasted).toEqual([
      { key: 'dishes', title: 'Dishes', estimateSeconds: 600, status: 'ready' },
      { key: 'counters', title: 'Counters', estimateSeconds: 300, status: 'ready' },
      { key: 'pasted-0', title: 'Dishes', estimateSeconds: 600, status: 'ready' },
      { key: 'pasted-1', title: 'Floor', estimateSeconds: 900, status: 'ready' },
      { key: 'floor', title: 'Floor', estimateSeconds: 900, status: 'ready' },
    ]);
  });

  it('pastes copied steps before the chosen step', () => {
    const steps = [
      { key: 'dishes', title: 'Dishes', estimateSeconds: 600, status: 'ready' as const },
      { key: 'floor', title: 'Floor', estimateSeconds: 900, status: 'ready' as const },
    ];
    const copied = [
      { key: 'floor', title: 'Floor', estimateSeconds: 900, status: 'ready' as const },
    ];

    const pasted = pasteStepDrafts(steps, {
      position: { type: 'before', key: 'dishes' },
      copiedSteps: copied,
      toKey: index => `pasted-${index}`,
    });

    expect(pasted.map(step => step.title)).toEqual(['Floor', 'Dishes', 'Floor']);
  });

  it('pastes copied steps at the end of the list', () => {
    const steps = [
      { key: 'dishes', title: 'Dishes', estimateSeconds: 600, status: 'ready' as const },
      { key: 'floor', title: 'Floor', estimateSeconds: 900, status: 'ready' as const },
    ];
    const copied = [
      { key: 'dishes', title: 'Dishes', estimateSeconds: 600, status: 'ready' as const },
    ];

    const pasted = pasteStepDrafts(steps, {
      position: { type: 'end' },
      copiedSteps: copied,
      toKey: index => `pasted-${index}`,
    });

    expect(pasted.map(step => step.title)).toEqual(['Dishes', 'Floor', 'Dishes']);
  });

  it('leaves the steps unchanged when the chosen step is no longer in the list', () => {
    const steps = [
      { key: 'dishes', title: 'Dishes', estimateSeconds: 600, status: 'ready' as const },
    ];
    const copied = [
      { key: 'floor', title: 'Floor', estimateSeconds: 900, status: 'ready' as const },
    ];

    const pasted = pasteStepDrafts(steps, {
      position: { type: 'after', key: 'counters' },
      copiedSteps: copied,
      toKey: index => `pasted-${index}`,
    });

    expect(pasted).toEqual([
      { key: 'dishes', title: 'Dishes', estimateSeconds: 600, status: 'ready' as const },
    ]);
  });
});
