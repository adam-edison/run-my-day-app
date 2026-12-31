import { describe, expect, it, vi } from 'vitest';
import { createActor } from 'xstate';

import { createRoutineCaptureMachine } from '../../src/routine-capture/routine-capture';
import { toRoutine } from '../_fixtures/routine-editor/ready-routine-editor';

describe('adding a routine from the add window', () => {
  it('trims the name, and gives it with what happens after the add', async () => {
    const routine = toRoutine('Morning routine', []);
    const createRoutine = vi.fn().mockResolvedValue({ type: 'created', routine });
    const finishCapture = vi.fn();
    const machine = createRoutineCaptureMachine(
      { createRoutine },
      { finishCapture, refreshRoutines: vi.fn() }
    );
    const actor = createActor(machine).start();

    actor.send({
      type: 'submitted',
      name: '  Morning routine ',
      operationId: 'first',
      afterAdd: 'open',
    });
    await vi.waitFor(() => expect(finishCapture).toHaveBeenCalledTimes(1));
    actor.send({
      type: 'submitted',
      name: 'Morning routine',
      operationId: 'second',
      afterAdd: 'stay',
    });
    await vi.waitFor(() => expect(finishCapture).toHaveBeenCalledTimes(2));

    expect(createRoutine.mock.calls.map(([request]) => request)).toEqual([
      { name: 'Morning routine', operationId: 'first' },
      { name: 'Morning routine', operationId: 'second' },
    ]);
    expect(finishCapture.mock.calls).toEqual([
      [{ id: routine.id, name: 'Morning routine', afterAdd: 'open' }],
      [{ id: routine.id, name: 'Morning routine', afterAdd: 'stay' }],
    ]);
  });

  it('sends the first operation ID again for the same unconfirmed name, and a new one for another name', async () => {
    const createRoutine = vi.fn().mockRejectedValue(new Error('Request failed'));
    const refreshRoutines = vi.fn();
    const finishCapture = vi.fn();
    const machine = createRoutineCaptureMachine(
      { createRoutine },
      { finishCapture, refreshRoutines }
    );
    const actor = createActor(machine).start();
    const submit = { type: 'submitted' as const, afterAdd: 'close' as const };

    actor.send({ ...submit, name: 'Morning routine', operationId: 'first' });
    await vi.waitFor(() => expect(refreshRoutines).toHaveBeenCalledTimes(1));
    actor.send({ ...submit, name: 'Morning routine', operationId: 'second' });
    await vi.waitFor(() => expect(refreshRoutines).toHaveBeenCalledTimes(2));
    actor.send({ ...submit, name: 'Evening routine', operationId: 'third' });
    await vi.waitFor(() => expect(refreshRoutines).toHaveBeenCalledTimes(3));

    expect(createRoutine.mock.calls.map(([request]) => request)).toEqual([
      { name: 'Morning routine', operationId: 'first' },
      { name: 'Morning routine', operationId: 'first' },
      { name: 'Evening routine', operationId: 'third' },
    ]);
    expect(actor.getSnapshot().context.isSaveUnconfirmed).toBe(true);
    expect(finishCapture).not.toHaveBeenCalled();
  });

  it('sends nothing for a name of only spaces, and shows "Enter a name." until the name changes', () => {
    const createRoutine = vi.fn();
    const machine = createRoutineCaptureMachine(
      { createRoutine },
      { finishCapture: vi.fn(), refreshRoutines: vi.fn() }
    );
    const actor = createActor(machine).start();

    actor.send({ type: 'submitted', name: '   ', operationId: 'first', afterAdd: 'close' });
    expect(actor.getSnapshot().context.nameError).toBe('Enter a name.');
    actor.send({ type: 'nameChanged' });

    expect(actor.getSnapshot().context.nameError).toBeNull();
    expect(createRoutine).not.toHaveBeenCalled();
  });
});
