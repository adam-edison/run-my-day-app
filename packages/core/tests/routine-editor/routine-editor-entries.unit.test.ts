import { describe, expect, it, vi } from 'vitest';

import { toRoutineEditorState } from '../../src/routine-editor/routine-editor';
import type { RoutineEditorApiInterface } from '../../src/routine-editor/routine-editor';
import type { TaskApiInterface } from '../../src/task-screen/task-screen.domain';
import type { CreateTaskResult } from '../../src/task/task-create.domain';
import {
  startReadyRoutineEditor,
  toEntryNames,
  toRoutine,
  toSavedTaskTitles,
  toTask,
} from '../_fixtures/routine-editor/ready-routine-editor';

describe('routine editor entries', () => {
  it('shows the latest task details after a refresh, keeping the order and saving nothing', async () => {
    const shower = toTask('Shower', 600);
    const vitamins = toTask('Vitamins', 60);
    const routine = toRoutine('Morning routine', [shower, vitamins]);
    const { actor, routineApi, taskApi } = await startReadyRoutineEditor({
      routine,
      tasks: [shower, vitamins],
    });
    const renamed = { ...vitamins, title: 'Take vitamins' };
    taskApi.listTasks.mockResolvedValue([shower, renamed]);

    actor.send({ type: 'refreshed' });

    await vi.waitFor(() =>
      expect(actor.getSnapshot().context.tasks.map(task => task.title)).toEqual([
        'Shower',
        'Take vitamins',
      ])
    );
    const state = toRoutineEditorState(actor.getSnapshot());
    expect(toEntryNames(state.entries)).toEqual(['Shower', 'Take vitamins']);
    expect(state.saveStatus).toBe('saved');
    expect(routineApi.saveRoutine).not.toHaveBeenCalled();
  });

  it('drops the entry of a deleted task after a refresh, keeping the rest in order and saving nothing', async () => {
    const shower = toTask('Shower', 600);
    const vitamins = toTask('Vitamins', 60);
    const stretch = toTask('Stretch', 300);
    const routine = toRoutine('Morning routine', [shower, vitamins, stretch]);
    const { actor, routineApi, taskApi } = await startReadyRoutineEditor({
      routine,
      tasks: [shower, vitamins, stretch],
    });
    taskApi.listTasks.mockResolvedValue([shower, stretch]);

    actor.send({ type: 'refreshed' });

    await vi.waitFor(() => expect(actor.getSnapshot().context.tasks).toHaveLength(2));
    const state = toRoutineEditorState(actor.getSnapshot());
    expect(toEntryNames(state.entries)).toEqual(['Shower', 'Stretch']);
    expect(state.saveStatus).toBe('saved');
    expect(routineApi.saveRoutine).not.toHaveBeenCalled();
  });

  it('drops a task deleted elsewhere and saves again when a save is refused for a missing task', async () => {
    const shower = toTask('Shower', 600);
    const vitamins = toTask('Vitamins', 60);
    const routine = toRoutine('Morning routine', [shower, vitamins]);
    const saveRoutine = vi
      .fn<RoutineEditorApiInterface['saveRoutine']>()
      .mockResolvedValueOnce({ type: 'rejected', rejection: 'entryMissing' })
      .mockResolvedValue({ type: 'saved', routine });
    const { actor, taskApi } = await startReadyRoutineEditor({
      routine,
      tasks: [shower, vitamins],
      saveRoutine,
    });
    taskApi.listTasks.mockResolvedValue([shower]);
    const [showerEntry] = actor.getSnapshot().context.draft.entries;

    actor.send({ type: 'entryMoved', key: showerEntry!.key, toIndex: 1 });

    await vi.waitFor(() => expect(saveRoutine).toHaveBeenCalledTimes(2));
    await vi.waitFor(() =>
      expect(toRoutineEditorState(actor.getSnapshot()).saveStatus).toBe('saved')
    );
    const titles = toSavedTaskTitles(saveRoutine, [shower, vitamins]);
    const state = toRoutineEditorState(actor.getSnapshot());
    expect(titles).toEqual([['Vitamins', 'Shower'], ['Shower']]);
    expect(toEntryNames(state.entries)).toEqual(['Shower']);
    expect(state.rejection).toBeNull();
  });

  it('saves the entries in their new order right after a move', async () => {
    const shower = toTask('Shower', 600);
    const vitamins = toTask('Vitamins', 60);
    const routine = toRoutine('Morning routine', [shower, vitamins]);
    const { actor, routineApi } = await startReadyRoutineEditor({ routine });
    const [showerEntry] = actor.getSnapshot().context.draft.entries;

    actor.send({ type: 'entryMoved', key: showerEntry!.key, toIndex: 1 });

    await vi.waitFor(() => expect(routineApi.saveRoutine).toHaveBeenCalledOnce());
    const titles = toSavedTaskTitles(routineApi.saveRoutine, [shower, vitamins]);
    expect(titles).toEqual([['Vitamins', 'Shower']]);
  });

  it('adds a chosen existing task as the last entry and clears the task field', async () => {
    const shower = toTask('Shower', 600);
    const vitamins = toTask('Vitamins', 60);
    const routine = toRoutine('Morning routine', [shower]);
    const { actor, routineApi, effects } = await startReadyRoutineEditor({
      routine,
      tasks: [shower, vitamins],
    });

    actor.send({ type: 'taskChosen', task: vitamins });

    await vi.waitFor(() => expect(routineApi.saveRoutine).toHaveBeenCalledOnce());
    const titles = toSavedTaskTitles(routineApi.saveRoutine, [shower, vitamins]);
    expect([titles, effects.clearTaskTitle.mock.calls.length]).toEqual([
      [['Shower', 'Vitamins']],
      1,
    ]);
  });

  it('creates a new task from the typed title and adds it as an entry', async () => {
    const routine = toRoutine('Morning routine', []);
    const packBag = toTask('Pack gym bag', 300);
    const createTask = vi
      .fn<TaskApiInterface['createTask']>()
      .mockResolvedValue({ type: 'created', task: packBag });
    const { actor, routineApi } = await startReadyRoutineEditor({ routine, createTask });

    actor.send({ type: 'newTaskRequested', title: 'Pack gym bag' });

    await vi.waitFor(() => expect(routineApi.saveRoutine).toHaveBeenCalledOnce());
    const state = toRoutineEditorState(actor.getSnapshot());
    expect(createTask.mock.calls[0]?.[0]).toEqual({
      title: 'Pack gym bag',
      due: { date: '2026-12-16', time: null },
      repeat: {
        type: 'dueDates',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'never' },
      },
    });
    expect(state.tasks.map(task => task.title)).toEqual(['Pack gym bag']);
    expect(toSavedTaskTitles(routineApi.saveRoutine, [packBag])).toEqual([['Pack gym bag']]);
  });

  it('refuses a blank new task title without creating a task', async () => {
    const routine = toRoutine('Morning routine', []);
    const createTask = vi.fn<TaskApiInterface['createTask']>();
    const { actor } = await startReadyRoutineEditor({ routine, createTask });

    actor.send({ type: 'newTaskRequested', title: '   ' });

    const state = toRoutineEditorState(actor.getSnapshot());
    expect(state.taskTitleError).toBe('Enter a title.');
    expect(createTask).not.toHaveBeenCalled();
  });

  it('keeps the entries unchanged when the server cannot be reached to create a task', async () => {
    const routine = toRoutine('Morning routine', []);
    const createTask = vi
      .fn<TaskApiInterface['createTask']>()
      .mockRejectedValue(new Error('offline'));
    const { actor, routineApi } = await startReadyRoutineEditor({ routine, createTask });

    actor.send({ type: 'newTaskRequested', title: 'Pack gym bag' });

    await vi.waitFor(() =>
      expect(toRoutineEditorState(actor.getSnapshot()).taskAddProblem).toEqual({
        type: 'unconfirmed',
      })
    );
    expect(actor.getSnapshot().context.draft.entries).toEqual([]);
    expect(routineApi.saveRoutine).not.toHaveBeenCalled();
  });

  it('removes the selected entries and saves the rest', async () => {
    const shower = toTask('Shower', 600);
    const packBag = toTask('Pack gym bag', 300);
    const vitamins = toTask('Vitamins', 60);
    const routine = toRoutine('Morning routine', [shower, packBag, vitamins]);
    const { actor, routineApi } = await startReadyRoutineEditor({ routine });
    const [, packBagEntry] = actor.getSnapshot().context.draft.entries;

    actor.send({ type: 'selectStarted' });
    actor.send({ type: 'entryToggled', key: packBagEntry!.key });
    actor.send({ type: 'selectedRemoved' });

    await vi.waitFor(() => expect(routineApi.saveRoutine).toHaveBeenCalledOnce());
    const titles = toSavedTaskTitles(routineApi.saveRoutine, [shower, packBag, vitamins]);
    expect(titles).toEqual([['Shower', 'Vitamins']]);
    expect(toRoutineEditorState(actor.getSnapshot()).selectedKeys).toEqual([]);
  });

  it('selects every entry with select all', async () => {
    const routine = toRoutine('Morning routine', [toTask('Shower', 600), toTask('Vitamins', 60)]);
    const { actor } = await startReadyRoutineEditor({ routine });

    actor.send({ type: 'selectStarted' });
    actor.send({ type: 'allSelected' });

    const { draft, selectedKeys } = actor.getSnapshot().context;
    expect(selectedKeys).toEqual(draft.entries.map(entry => entry.key));
    expect(selectedKeys).toHaveLength(2);
  });

  it('clears the task field error when the title changes', async () => {
    const routine = toRoutine('Morning routine', []);
    const { actor } = await startReadyRoutineEditor({ routine });

    actor.send({ type: 'newTaskRequested', title: '' });
    actor.send({ type: 'taskTitleChanged' });

    expect(toRoutineEditorState(actor.getSnapshot()).taskTitleError).toBeNull();
  });

  it('waits for a new task to be created before leaving, and keeps it in the routine', async () => {
    const routine = toRoutine('Morning routine', []);
    const packBag = toTask('Pack gym bag', 300);
    const finishers: ((result: CreateTaskResult) => void)[] = [];
    const creating = new Promise<CreateTaskResult>(resolve => {
      finishers.push(resolve);
    });
    const createTask = vi.fn<TaskApiInterface['createTask']>().mockReturnValue(creating);
    const { actor, routineApi } = await startReadyRoutineEditor({ routine, createTask });

    actor.send({ type: 'newTaskRequested', title: 'Pack gym bag' });
    actor.send({ type: 'leaveRequested' });
    const stateWhileCreating = toRoutineEditorState(actor.getSnapshot());
    finishers[0]?.({ type: 'created', task: packBag });

    await vi.waitFor(() => expect(toRoutineEditorState(actor.getSnapshot()).phase).toBe('done'));
    expect([stateWhileCreating.phase, stateWhileCreating.isLeaveBlocked]).toEqual(['ready', true]);
    expect(toSavedTaskTitles(routineApi.saveRoutine, [packBag])).toEqual([['Pack gym bag']]);
  });
});
