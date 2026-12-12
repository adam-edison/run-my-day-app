import { describe, expect, it, vi } from 'vitest';

import { startReadyEditor } from '../_fixtures/task-editor/ready-task-editor';

describe('step modes in the task editor machine', () => {
  it('accepts step edits only while editing, not while selecting or dragging', async () => {
    const actor = await startReadyEditor();

    expect(actor.getSnapshot().can({ type: 'stepsChanged' })).toBe(true);

    actor.send({ type: 'selectStarted' });

    expect(actor.getSnapshot().can({ type: 'stepsChanged' })).toBe(false);

    actor.send({ type: 'selectEnded' });
    actor.send({ type: 'dragStarted' });

    expect(actor.getSnapshot().can({ type: 'stepsChanged' })).toBe(false);
    expect(actor.getSnapshot().can({ type: 'selectStarted' })).toBe(false);

    actor.send({ type: 'dragEnded' });

    expect(actor.getSnapshot().matches({ ready: 'editing' })).toBe(true);
  });

  it('keeps the selection after copying and hands the copied steps to the copy effect', async () => {
    const copySteps = vi.fn();
    const actor = await startReadyEditor(copySteps);
    const copied = [{ key: 'counters', title: 'Counters', estimateSeconds: 300 }];

    actor.send({ type: 'selectStarted' });
    actor.send({ type: 'stepToggled', key: 'counters' });
    actor.send({ type: 'copied', steps: copied });

    expect(copySteps).toHaveBeenCalledExactlyOnceWith(copied);
    expect(actor.getSnapshot().context.selectedKeys).toEqual(['counters']);
  });

  it('selects every step, then none, and clears the selection when selecting ends', async () => {
    const actor = await startReadyEditor();

    actor.send({ type: 'selectStarted' });
    actor.send({ type: 'allSelected', keys: ['dishes', 'counters'] });

    expect(actor.getSnapshot().context.selectedKeys).toEqual(['dishes', 'counters']);

    actor.send({ type: 'noneSelected' });

    expect(actor.getSnapshot().context.selectedKeys).toEqual([]);

    actor.send({ type: 'stepToggled', key: 'dishes' });
    actor.send({ type: 'selectEnded' });

    expect(actor.getSnapshot().context.selectedKeys).toEqual([]);
  });

  it('asks before deleting selected steps, then returns to selecting with nothing selected', async () => {
    const actor = await startReadyEditor();

    actor.send({ type: 'selectStarted' });

    expect(actor.getSnapshot().can({ type: 'stepsDeleteRequested' })).toBe(false);

    actor.send({ type: 'stepToggled', key: 'dishes' });
    actor.send({ type: 'stepsDeleteRequested' });

    expect(actor.getSnapshot().matches({ ready: 'confirmingStepDelete' })).toBe(true);
    expect(actor.getSnapshot().can({ type: 'stepToggled', key: 'counters' })).toBe(false);

    actor.send({ type: 'stepsDeleted' });

    expect(actor.getSnapshot().matches({ ready: 'selecting' })).toBe(true);
    expect(actor.getSnapshot().context.selectedKeys).toEqual([]);
  });

  it('keeps the selection and shows the last-step message when deleting every step is refused', async () => {
    const actor = await startReadyEditor();

    actor.send({ type: 'selectStarted' });
    actor.send({ type: 'allSelected', keys: ['dishes', 'counters'] });
    actor.send({ type: 'stepsDeleteRequested' });
    actor.send({ type: 'stepDeleteRefused' });

    expect(actor.getSnapshot().matches({ ready: 'selecting' })).toBe(true);
    expect(actor.getSnapshot().context).toMatchObject({
      selectedKeys: ['dishes', 'counters'],
      stepsError: 'A task needs at least one step.',
    });
  });
});
