import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { splitStepDraft } from '../../src/task-editor/task-editor';
import { toCleanKitchen } from '../_fixtures/task/task-completion';
import { startReadyEditor } from '../_fixtures/task-editor/ready-task-editor';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('undoing a split in the task editor machine', () => {
  it('brings the step back with one Undo, and splits it again with Redo', async () => {
    const dishesId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e01';
    const { actor } = await startReadyEditor({ task: toCleanKitchen() });
    const { draft } = actor.getSnapshot().context;
    const split = splitStepDraft(draft, {
      key: dishesId,
      parts: [
        { title: 'Dishes 1', estimateSeconds: 180 },
        { title: 'Dishes 2', estimateSeconds: 120 },
      ],
      toKey: () => '8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60',
    });

    actor.send({ type: 'stepsChanged', draft: split, timing: 'tapped' });
    await vi.advanceTimersByTimeAsync(0);
    actor.send({ type: 'undoRequested' });
    await vi.advanceTimersByTimeAsync(0);
    const undone = actor.getSnapshot().context.draft.steps;
    actor.send({ type: 'redoRequested' });
    await vi.advanceTimersByTimeAsync(0);
    const redone = actor.getSnapshot().context.draft.steps;

    expect(undone).toMatchObject([
      { key: dishesId, title: 'Dishes', estimateSeconds: 300 },
      { title: 'Floor', estimateSeconds: 300 },
    ]);
    expect(undone).toHaveLength(2);
    expect(redone).toMatchObject([
      { key: dishesId, title: 'Dishes 1', estimateSeconds: 180 },
      { title: 'Dishes 2', estimateSeconds: 120 },
      { title: 'Floor', estimateSeconds: 300 },
    ]);
  });
});
