import { describe, expect, it, vi } from 'vitest';

import {
  type RoutineEditorApiInterface,
  toRoutineEditorState,
} from '../../src/routine-editor/routine-editor';
import {
  startReadyRoutineEditor,
  toRoutine,
  toTask,
} from '../_fixtures/routine-editor/ready-routine-editor';

describe('archiving and restoring in the routine editor machine', () => {
  it('asks to confirm before it archives the routine', async () => {
    const routine = toRoutine('Cleaning routine', [toTask('Wipe counter', 300)]);
    const { actor, routineApi } = await startReadyRoutineEditor({ routine });

    actor.send({ type: 'archiveRequested' });

    expect(toRoutineEditorState(actor.getSnapshot()).phase).toBe('confirmingArchive');
    expect(routineApi.archiveRoutine).not.toHaveBeenCalled();
  });

  it('keeps the routine as it is when the archive is canceled', async () => {
    const routine = toRoutine('Cleaning routine', []);
    const { actor, routineApi } = await startReadyRoutineEditor({ routine });

    actor.send({ type: 'archiveRequested' });
    actor.send({ type: 'archiveCanceled' });

    const state = toRoutineEditorState(actor.getSnapshot());
    expect([state.phase, state.isArchived]).toEqual(['ready', false]);
    expect(routineApi.archiveRoutine).not.toHaveBeenCalled();
  });

  it('archives the routine, stays open, and restores it again', async () => {
    const routine = toRoutine('Cleaning routine', []);
    const { actor, routineApi } = await startReadyRoutineEditor({ routine });

    actor.send({ type: 'archiveRequested' });
    actor.send({ type: 'archiveConfirmed' });
    await vi.waitFor(() => expect(toRoutineEditorState(actor.getSnapshot()).isArchived).toBe(true));
    const archived = toRoutineEditorState(actor.getSnapshot());
    actor.send({ type: 'restoreRequested' });
    await vi.waitFor(() =>
      expect(toRoutineEditorState(actor.getSnapshot()).isArchived).toBe(false)
    );

    expect([archived.phase, actor.getSnapshot().status]).toEqual(['ready', 'active']);
    expect(vi.mocked(routineApi.archiveRoutine).mock.calls.map(([request]) => request)).toEqual([
      { id: routine.id },
    ]);
    expect(vi.mocked(routineApi.restoreRoutine).mock.calls.map(([request]) => request)).toEqual([
      { id: routine.id },
    ]);
  });

  it('shows the refusal and stays open when the routine is not found', async () => {
    const routine = toRoutine('Cleaning routine', []);
    const archiveRoutine = vi
      .fn<RoutineEditorApiInterface['archiveRoutine']>()
      .mockResolvedValue({ type: 'rejected', rejection: 'notFound' });
    const { actor } = await startReadyRoutineEditor({ routine, archiveRoutine });

    actor.send({ type: 'archiveRequested' });
    actor.send({ type: 'archiveConfirmed' });

    await vi.waitFor(() =>
      expect(toRoutineEditorState(actor.getSnapshot()).rejection).toBe('notFound')
    );
    const state = toRoutineEditorState(actor.getSnapshot());
    expect([state.phase, state.isArchived, state.unconfirmedChange]).toEqual([
      'ready',
      false,
      null,
    ]);
  });

  it('marks the archive unconfirmed when the server cannot be reached, and clears it after the next edit', async () => {
    const routine = toRoutine('Cleaning routine', []);
    const archiveRoutine = vi
      .fn<RoutineEditorApiInterface['archiveRoutine']>()
      .mockRejectedValue(new TypeError('Failed to fetch'));
    const { actor } = await startReadyRoutineEditor({ routine, archiveRoutine });

    actor.send({ type: 'archiveRequested' });
    actor.send({ type: 'archiveConfirmed' });
    await vi.waitFor(() =>
      expect(toRoutineEditorState(actor.getSnapshot()).unconfirmedChange).toBe('archive')
    );
    const unconfirmed = toRoutineEditorState(actor.getSnapshot());
    actor.send({ type: 'nameChanged', name: 'Kitchen cleaning' });

    expect([unconfirmed.phase, unconfirmed.isArchived]).toEqual(['ready', false]);
    expect(toRoutineEditorState(actor.getSnapshot()).unconfirmedChange).toBeNull();
  });

  it('marks the restore unconfirmed when the server cannot be reached', async () => {
    const routine = { ...toRoutine('Cleaning routine', []), isArchived: true };
    const restoreRoutine = vi
      .fn<RoutineEditorApiInterface['restoreRoutine']>()
      .mockRejectedValue(new TypeError('Failed to fetch'));
    const { actor } = await startReadyRoutineEditor({ routine, restoreRoutine });

    actor.send({ type: 'restoreRequested' });

    await vi.waitFor(() =>
      expect(toRoutineEditorState(actor.getSnapshot()).unconfirmedChange).toBe('restore')
    );
    expect(toRoutineEditorState(actor.getSnapshot()).isArchived).toBe(true);
  });
});
