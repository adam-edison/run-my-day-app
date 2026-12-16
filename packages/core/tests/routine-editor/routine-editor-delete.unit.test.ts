import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  type RoutineEditorApiInterface,
  toRoutineEditorState,
} from '../../src/routine-editor/routine-editor';
import {
  startReadyRoutineEditor,
  toRoutine,
  toTask,
} from '../_fixtures/routine-editor/ready-routine-editor';

afterEach(() => {
  vi.useRealTimers();
});

describe('deleting in the routine editor machine', () => {
  it('asks to confirm before it deletes the routine', async () => {
    const routine = toRoutine('Cleaning routine', [toTask('Wipe counter', 300)]);
    const { actor, routineApi } = await startReadyRoutineEditor({ routine });

    actor.send({ type: 'deleteRequested' });

    expect(toRoutineEditorState(actor.getSnapshot()).phase).toBe('confirmingDelete');
    expect(routineApi.deleteRoutine).not.toHaveBeenCalled();
  });

  it('keeps the routine when the delete is canceled', async () => {
    const routine = toRoutine('Cleaning routine', []);
    const { actor, routineApi } = await startReadyRoutineEditor({ routine });

    actor.send({ type: 'deleteRequested' });
    actor.send({ type: 'deleteCanceled' });

    expect(toRoutineEditorState(actor.getSnapshot()).phase).toBe('ready');
    expect(routineApi.deleteRoutine).not.toHaveBeenCalled();
  });

  it('deletes the routine and ends once the delete is confirmed', async () => {
    const routine = toRoutine('Cleaning routine', []);
    const { actor, routineApi } = await startReadyRoutineEditor({ routine });

    actor.send({ type: 'deleteRequested' });
    actor.send({ type: 'deleteConfirmed' });

    await vi.waitFor(() => expect(actor.getSnapshot().status).toBe('done'));
    expect(vi.mocked(routineApi.deleteRoutine).mock.calls.map(([request]) => request)).toEqual([
      { id: routine.id },
    ]);
  });

  it('stops saving a typed name once a delete is confirmed', async () => {
    const routine = toRoutine('Cleaning routine', []);
    const { actor, routineApi } = await startReadyRoutineEditor({ routine });
    vi.useFakeTimers();

    actor.send({ type: 'nameChanged', name: 'Kitchen cleaning' });
    actor.send({ type: 'deleteRequested' });
    actor.send({ type: 'deleteConfirmed' });
    await vi.advanceTimersByTimeAsync(2000);

    expect(routineApi.saveRoutine).not.toHaveBeenCalled();
    expect(routineApi.deleteRoutine).toHaveBeenCalledOnce();
    expect(actor.getSnapshot().status).toBe('done');
  });

  it('shows the refusal and stays open when the routine was already deleted elsewhere', async () => {
    const routine = toRoutine('Cleaning routine', []);
    const deleteRoutine = vi
      .fn<RoutineEditorApiInterface['deleteRoutine']>()
      .mockResolvedValue({ type: 'rejected', rejection: 'notFound' });
    const { actor } = await startReadyRoutineEditor({ routine, deleteRoutine });

    actor.send({ type: 'deleteRequested' });
    actor.send({ type: 'deleteConfirmed' });

    await vi.waitFor(() => expect(toRoutineEditorState(actor.getSnapshot()).phase).toBe('ready'));
    const state = toRoutineEditorState(actor.getSnapshot());
    expect([state.saveStatus, state.rejection, state.isDeleteUnconfirmed]).toEqual([
      'saved',
      'notFound',
      false,
    ]);
  });

  it('marks the delete unconfirmed when the server cannot be reached', async () => {
    const routine = toRoutine('Cleaning routine', []);
    const deleteRoutine = vi
      .fn<RoutineEditorApiInterface['deleteRoutine']>()
      .mockRejectedValue(new TypeError('Failed to fetch'));
    const { actor } = await startReadyRoutineEditor({ routine, deleteRoutine });

    actor.send({ type: 'deleteRequested' });
    actor.send({ type: 'deleteConfirmed' });

    await vi.waitFor(() => expect(toRoutineEditorState(actor.getSnapshot()).phase).toBe('ready'));
    const state = toRoutineEditorState(actor.getSnapshot());
    expect([state.saveStatus, state.rejection, state.isDeleteUnconfirmed]).toEqual([
      'saved',
      null,
      true,
    ]);
  });

  it('clears the unconfirmed delete message after the next edit', async () => {
    const routine = toRoutine('Cleaning routine', []);
    const deleteRoutine = vi
      .fn<RoutineEditorApiInterface['deleteRoutine']>()
      .mockRejectedValue(new TypeError('Failed to fetch'));
    const { actor } = await startReadyRoutineEditor({ routine, deleteRoutine });
    actor.send({ type: 'deleteRequested' });
    actor.send({ type: 'deleteConfirmed' });
    await vi.waitFor(() =>
      expect(toRoutineEditorState(actor.getSnapshot()).isDeleteUnconfirmed).toBe(true)
    );

    actor.send({ type: 'nameChanged', name: 'Kitchen cleaning' });

    expect(toRoutineEditorState(actor.getSnapshot()).isDeleteUnconfirmed).toBe(false);
  });
});
