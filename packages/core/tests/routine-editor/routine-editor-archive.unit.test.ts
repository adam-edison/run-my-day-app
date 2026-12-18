import { describe, expect, it, vi } from 'vitest';

import {
  type RoutineEditorApiInterface,
  toRoutineEditorState,
} from '../../src/routine-editor/routine-editor';
import {
  startReadyRoutineEditor,
  toEntryNames,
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

  it('saves a name typed just before the archive, and then archives the routine', async () => {
    const routine = toRoutine('Evening routine', []);
    const { actor, routineApi } = await startReadyRoutineEditor({ routine });

    actor.send({ type: 'nameChanged', name: 'Evening wind down' });
    actor.send({ type: 'archiveRequested' });
    actor.send({ type: 'archiveConfirmed' });
    await vi.waitFor(() => expect(toRoutineEditorState(actor.getSnapshot()).isArchived).toBe(true));

    const save = vi.mocked(routineApi.saveRoutine).mock;
    const archive = vi.mocked(routineApi.archiveRoutine).mock;
    expect(save.calls.map(([request]) => request.name)).toEqual(['Evening wind down']);
    expect(save.invocationCallOrder[0]).toBeLessThan(archive.invocationCallOrder[0]!);
  });

  it('waits for a retried save to reach the server before it archives the routine', async () => {
    const routine = toRoutine('Evening routine', []);
    const saveRoutine = vi
      .fn<RoutineEditorApiInterface['saveRoutine']>()
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValue({ type: 'saved', routine: { ...routine, name: 'Evening wind down' } });
    const { actor, routineApi } = await startReadyRoutineEditor({ routine, saveRoutine });
    vi.useFakeTimers();

    actor.send({ type: 'nameChanged', name: 'Evening wind down' });
    actor.send({ type: 'archiveRequested' });
    actor.send({ type: 'archiveConfirmed' });
    await vi.advanceTimersByTimeAsync(0);
    const whileRetrying = vi.mocked(routineApi.archiveRoutine).mock.calls.length;
    await vi.advanceTimersByTimeAsync(1000);
    vi.useRealTimers();
    await vi.waitFor(() => expect(toRoutineEditorState(actor.getSnapshot()).isArchived).toBe(true));

    expect(whileRetrying).toBe(0);
    expect(saveRoutine).toHaveBeenCalledTimes(2);
    expect(saveRoutine.mock.invocationCallOrder[1]).toBeLessThan(
      vi.mocked(routineApi.archiveRoutine).mock.invocationCallOrder[0]!
    );
  });

  it('ignores every edit to an archived routine and saves nothing', async () => {
    const shower = toTask('Shower', 600);
    const vitamins = toTask('Vitamins', 60);
    const routine = { ...toRoutine('Morning routine', [shower]), isArchived: true };
    const { actor, routineApi, taskApi } = await startReadyRoutineEditor({
      routine,
      tasks: [shower, vitamins],
    });
    const [showerEntry] = actor.getSnapshot().context.draft.entries;

    actor.send({ type: 'nameChanged', name: 'Evening routine' });
    actor.send({ type: 'taskChosen', task: vitamins });
    actor.send({ type: 'entryMoved', key: showerEntry!.key, toIndex: 1 });
    actor.send({
      type: 'newTaskRequested',
      title: 'Floss',
      operationId: '6f9619ff-8b86-4011-b42d-00c04fc964ff',
    });
    actor.send({ type: 'selectStarted' });
    await new Promise(resolve => setTimeout(resolve, 50));

    const state = toRoutineEditorState(actor.getSnapshot());
    expect([state.name, state.entryMode, state.saveStatus]).toEqual([
      'Morning routine',
      'editing',
      'saved',
    ]);
    expect(toEntryNames(state.entries)).toEqual(['Shower']);
    expect(routineApi.saveRoutine).not.toHaveBeenCalled();
    expect(taskApi.createTask).not.toHaveBeenCalled();
  });
});
