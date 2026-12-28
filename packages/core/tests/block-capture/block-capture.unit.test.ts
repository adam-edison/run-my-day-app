import { describe, expect, it, vi } from 'vitest';
import { createActor } from 'xstate';

import { createBlockCaptureMachine } from '../../src/block-capture/block-capture';

describe('adding a block from the add window', () => {
  it('shows which block has the name, and clears that message when the name changes', async () => {
    const createBlock = vi
      .fn()
      .mockResolvedValue({ type: 'rejected', rejection: 'nameTaken', takenName: 'Morning' });
    const finishCapture = vi.fn();
    const machine = createBlockCaptureMachine(
      { createBlock },
      { finishCapture, refreshBlocks: vi.fn() }
    );
    const actor = createActor(machine).start();

    actor.send({
      type: 'submitted',
      name: 'morning',
      operationId: 'first',
      isEditorWanted: false,
    });
    await vi.waitFor(() =>
      expect(actor.getSnapshot().context.nameError).toBe('You already have a block named Morning.')
    );
    expect(finishCapture).not.toHaveBeenCalled();

    actor.send({ type: 'nameChanged' });
    expect(actor.getSnapshot().context.nameError).toBeNull();
  });
});
