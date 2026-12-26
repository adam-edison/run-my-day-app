import { afterEach, describe, expect, it, vi } from 'vitest';

import { toRoutineEditorState } from '../../src/routine-editor/routine-editor';
import type { TaskApiInterface } from '../../src/task-screen/task-screen.domain';
import {
  startReadyRoutineEditor,
  toEntryNames,
  toRoutine,
  toTask,
} from '../_fixtures/routine-editor/ready-routine-editor';

afterEach(() => {
  vi.useRealTimers();
});

describe('undo and redo in the routine editor', () => {
  it('undoes and redoes a removal of two entries, keeping their places and leaving them unselected', async () => {
    const makeBed = toTask('Make bed', 120);
    const shower = toTask('Shower', 600);
    const vitamins = toTask('Vitamins', 60);
    const routine = toRoutine('Morning routine', [makeBed, shower, vitamins]);
    const { actor } = await startReadyRoutineEditor({
      routine,
      tasks: [makeBed, shower, vitamins],
    });
    const [, showerEntry, vitaminsEntry] = toRoutineEditorState(actor.getSnapshot()).entries;

    actor.send({ type: 'selectStarted' });
    actor.send({ type: 'entryToggled', key: showerEntry!.key });
    actor.send({ type: 'entryToggled', key: vitaminsEntry!.key });
    actor.send({ type: 'selectedRemoved' });
    actor.send({ type: 'undoRequested' });
    const afterUndo = toRoutineEditorState(actor.getSnapshot());
    actor.send({ type: 'redoRequested' });

    const afterRedo = toRoutineEditorState(actor.getSnapshot());
    expect(toEntryNames(afterUndo.entries)).toEqual(['Make bed', 'Shower', 'Vitamins']);
    expect(afterUndo.selectedKeys).toEqual([]);
    expect(afterUndo.entryMode).toBe('selecting');
    expect([afterUndo.canUndo, afterUndo.canRedo]).toEqual([false, true]);
    expect(toEntryNames(afterRedo.entries)).toEqual(['Make bed']);
    expect([afterRedo.canUndo, afterRedo.canRedo]).toEqual([true, false]);
  });

  it('undoes a move and an add of an existing task in reverse order', async () => {
    const shower = toTask('Shower', 600);
    const vitamins = toTask('Vitamins', 60);
    const floss = toTask('Floss', 60);
    const routine = toRoutine('Morning routine', [shower, vitamins]);
    const { actor } = await startReadyRoutineEditor({
      routine,
      tasks: [shower, vitamins, floss],
    });
    const [, vitaminsEntry] = toRoutineEditorState(actor.getSnapshot()).entries;

    actor.send({ type: 'entryMoved', key: vitaminsEntry!.key, toIndex: 0 });
    actor.send({ type: 'taskChosen', task: floss });
    actor.send({ type: 'undoRequested' });
    const afterOneUndo = toEntryNames(toRoutineEditorState(actor.getSnapshot()).entries);
    actor.send({ type: 'undoRequested' });

    const state = toRoutineEditorState(actor.getSnapshot());
    expect(afterOneUndo).toEqual(['Vitamins', 'Shower']);
    expect(toEntryNames(state.entries)).toEqual(['Shower', 'Vitamins']);
    expect(state.canUndo).toBe(false);
  });

  it('reverses a typed run of the name with one undo', async () => {
    vi.useFakeTimers();
    const routine = toRoutine('Morning routine', []);
    const { actor } = await startReadyRoutineEditor({ routine });

    actor.send({ type: 'nameChanged', name: 'Morning routine o' });
    actor.send({ type: 'nameChanged', name: 'Morning routine on' });
    actor.send({ type: 'nameChanged', name: 'Morning routine on weekdays' });
    actor.send({ type: 'undoRequested' });

    const state = toRoutineEditorState(actor.getSnapshot());
    expect(state.name).toBe('Morning routine');
    expect([state.canUndo, state.canRedo]).toEqual([false, true]);
  });

  it('clears Redo when a new change follows an undo', async () => {
    const shower = toTask('Shower', 600);
    const routine = toRoutine('Morning routine', [shower]);
    const { actor } = await startReadyRoutineEditor({ routine, tasks: [shower] });

    actor.send({ type: 'nameChanged', name: 'Early routine' });
    actor.send({ type: 'undoRequested' });
    actor.send({ type: 'nameChanged', name: 'Weekday routine' });

    const state = toRoutineEditorState(actor.getSnapshot());
    expect(state.name).toBe('Weekday routine');
    expect([state.canUndo, state.canRedo]).toEqual([true, false]);
  });

  it('offers no undo when the editor opens or while a new task is being created', async () => {
    const shower = toTask('Shower', 600);
    const routine = toRoutine('Morning routine', [shower]);
    const createTask = vi
      .fn<TaskApiInterface['createTask']>()
      .mockReturnValue(new Promise(() => undefined));
    const { actor } = await startReadyRoutineEditor({ routine, tasks: [shower], createTask });
    const onOpen = toRoutineEditorState(actor.getSnapshot()).canUndo;

    actor.send({ type: 'nameChanged', name: 'Early routine' });
    actor.send({
      type: 'newTaskRequested',
      title: 'Stretch',
      operationId: '6f9619ff-8b86-4011-b42d-00c04fc964ff',
    });

    expect([onOpen, toRoutineEditorState(actor.getSnapshot()).canUndo]).toEqual([false, false]);
  });

  it('starts a new history when a kept draft comes back after signing in again', async () => {
    const shower = toTask('Shower', 600);
    const routine = toRoutine('Morning routine', [shower]);
    const { actor } = await startReadyRoutineEditor({ routine, tasks: [shower] });

    actor.send({ type: 'nameChanged', name: 'Early routine' });
    actor.send({
      type: 'draftRestored',
      saved: { name: 'Morning routine', entries: [] },
      draft: { name: 'Kept routine', entries: [] },
    });

    const state = toRoutineEditorState(actor.getSnapshot());
    expect(state.name).toBe('Kept routine');
    expect([state.canUndo, state.canRedo]).toEqual([false, false]);
  });
});
