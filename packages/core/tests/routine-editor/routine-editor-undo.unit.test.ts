import { afterEach, describe, expect, it, vi } from 'vitest';

import type { RoutineEditorApiInterface } from '../../src/routine-editor/routine-editor';
import { toRoutineEditorState } from '../../src/routine-editor/routine-editor';
import type { TaskEditorApiInterface } from '../../src/task-editor/task-editor.domain';
import type { TaskApiInterface } from '../../src/task-screen/task-screen.domain';
import {
  startReadyRoutineEditor,
  toEntryNames,
  toRoutine,
  toSavedTaskTitles,
  toTask,
} from '../_fixtures/routine-editor/ready-routine-editor';

afterEach(() => {
  vi.useRealTimers();
});

describe('undo and redo in the routine editor', () => {
  it('archives Stretch on undo of its add and restores it to Ready on redo, saving the routine each time', async () => {
    const shower = toTask('Shower', 600);
    const stretch = toTask('Stretch', 300);
    const routine = toRoutine('Morning routine', [shower]);
    const createTask = vi
      .fn<TaskApiInterface['createTask']>()
      .mockResolvedValue({ type: 'created', task: stretch });
    const saveTask = vi.fn<TaskEditorApiInterface['saveTask']>().mockImplementation(request =>
      Promise.resolve({
        type: 'saved',
        savedTask: { task: { ...stretch, status: request.status ?? 'ready' }, editEventId: null },
      })
    );
    const saveRoutine = vi
      .fn<RoutineEditorApiInterface['saveRoutine']>()
      .mockResolvedValue({ type: 'saved', routine });
    const { actor } = await startReadyRoutineEditor({
      routine,
      tasks: [shower],
      createTask,
      saveTask,
      saveRoutine,
    });

    actor.send({ type: 'newTaskRequested', title: 'Stretch' });
    await vi.waitFor(() => expect(saveRoutine).toHaveBeenCalledTimes(1));
    actor.send({ type: 'undoRequested' });
    await vi.waitFor(() => expect(saveRoutine).toHaveBeenCalledTimes(2));
    await vi.waitFor(() => expect(saveTask).toHaveBeenCalledTimes(1));
    const afterUndo = toRoutineEditorState(actor.getSnapshot());
    actor.send({ type: 'redoRequested' });
    await vi.waitFor(() => expect(saveTask).toHaveBeenCalledTimes(2));
    await vi.waitFor(() => expect(saveRoutine).toHaveBeenCalledTimes(3));

    const state = toRoutineEditorState(actor.getSnapshot());
    expect(saveTask.mock.calls.map(([request]) => [request.title, request.status])).toEqual([
      ['Stretch', 'archived'],
      ['Stretch', 'ready'],
    ]);
    expect(toSavedTaskTitles(saveRoutine, [shower, stretch])).toEqual([
      ['Shower', 'Stretch'],
      ['Shower'],
      ['Shower', 'Stretch'],
    ]);
    expect(afterUndo.tasks.find(task => task.id === stretch.id)?.status).toBe('archived');
    expect(state.tasks.find(task => task.id === stretch.id)?.status).toBe('ready');
    expect(toEntryNames(state.entries)).toEqual(['Shower', 'Stretch']);
  });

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

  it('offers no undo when the editor opens, while a new task is being created, or after a kept draft comes back', async () => {
    const shower = toTask('Shower', 600);
    const routine = toRoutine('Morning routine', [shower]);
    const createTask = vi
      .fn<TaskApiInterface['createTask']>()
      .mockReturnValue(new Promise(() => undefined));
    const { actor } = await startReadyRoutineEditor({ routine, tasks: [shower], createTask });
    const onOpen = toRoutineEditorState(actor.getSnapshot()).canUndo;

    actor.send({ type: 'nameChanged', name: 'Early routine' });
    actor.send({ type: 'newTaskRequested', title: 'Stretch' });
    const whileCreating = toRoutineEditorState(actor.getSnapshot()).canUndo;
    const draft = { name: 'Kept routine', entries: [] };
    actor.send({ type: 'draftRestored', draft });

    const afterRestore = toRoutineEditorState(actor.getSnapshot());
    expect([onOpen, whileCreating]).toEqual([false, false]);
    expect(afterRestore.name).toBe('Kept routine');
    expect(actor.getSnapshot().context.undoEntries).toEqual([]);
  });

  it('reports an archive the server did not confirm, keeps the entry out, and clears the report on the next edit', async () => {
    const stretch = toTask('Stretch', 300);
    const routine = toRoutine('Morning routine', []);
    const createTask = vi
      .fn<TaskApiInterface['createTask']>()
      .mockResolvedValue({ type: 'created', task: stretch });
    const saveTask = vi
      .fn<TaskEditorApiInterface['saveTask']>()
      .mockRejectedValue(new Error('offline'));
    const { actor } = await startReadyRoutineEditor({ routine, createTask, saveTask });

    actor.send({ type: 'newTaskRequested', title: 'Stretch' });
    await vi.waitFor(() =>
      expect(toRoutineEditorState(actor.getSnapshot()).entries).toHaveLength(1)
    );
    actor.send({ type: 'undoRequested' });
    await vi.waitFor(() =>
      expect(toRoutineEditorState(actor.getSnapshot()).createdTaskProblem).toBe('archive')
    );

    const state = toRoutineEditorState(actor.getSnapshot());
    actor.send({ type: 'nameChanged', name: 'Early routine' });

    expect(state.entries).toEqual([]);
    expect(state.canRedo).toBe(true);
    expect(toRoutineEditorState(actor.getSnapshot()).createdTaskProblem).toBeNull();
  });
});
