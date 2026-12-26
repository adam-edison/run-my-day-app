import { describe, expect, it, vi } from 'vitest';

import type { RoutineEditorApiInterface } from '../../src/routine-editor/routine-editor';
import { toRoutineEditorState } from '../../src/routine-editor/routine-editor';
import type { TaskEditorApiInterface } from '../../src/task-editor/task-editor-api.domain';
import type { TaskApiInterface } from '../../src/task-screen/task-screen.domain';
import {
  startReadyRoutineEditor,
  toEntryNames,
  toRoutine,
  toSavedTaskTitles,
  toTask,
} from '../_fixtures/routine-editor/ready-routine-editor';

describe('undo and redo of a new task added in the routine editor', () => {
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

    actor.send({
      type: 'newTaskRequested',
      title: 'Stretch',
      operationId: '6f9619ff-8b86-4011-b42d-00c04fc964ff',
    });
    await vi.waitFor(() => expect(saveRoutine).toHaveBeenCalledTimes(1));
    actor.send({ type: 'undoRequested' });
    await vi.waitFor(() => expect(saveRoutine).toHaveBeenCalledTimes(2));
    await vi.waitFor(() => expect(saveTask).toHaveBeenCalledTimes(1));
    const afterUndo = toRoutineEditorState(actor.getSnapshot());
    actor.send({ type: 'redoRequested' });
    await vi.waitFor(() => expect(saveTask).toHaveBeenCalledTimes(2));
    await vi.waitFor(() => expect(saveRoutine).toHaveBeenCalledTimes(3));

    const state = toRoutineEditorState(actor.getSnapshot());
    expect(saveTask.mock.calls.map(([request]) => [request.id, request.status])).toEqual([
      [stretch.id, 'archived'],
      [stretch.id, 'ready'],
    ]);
    expect(toSavedTaskTitles(saveRoutine, [shower, stretch], routine)).toEqual([
      ['Shower', 'Stretch'],
      ['Shower'],
      ['Shower', 'Stretch'],
    ]);
    expect(afterUndo.tasks.find(task => task.id === stretch.id)?.status).toBe('archived');
    expect(state.tasks.find(task => task.id === stretch.id)?.status).toBe('ready');
    expect(toEntryNames(state.entries)).toEqual(['Shower', 'Stretch']);
  });

  it('restores Stretch to Done with its progress when it was completed before its add was undone', async () => {
    const stretch = toTask('Stretch', 300);
    const routine = toRoutine('Morning routine', []);
    const createTask = vi
      .fn<TaskApiInterface['createTask']>()
      .mockResolvedValue({ type: 'created', task: stretch });
    const doneStretch = {
      ...stretch,
      status: 'done' as const,
      lastCompletedAt: '2026-12-16T15:10:00.000Z',
      completionCount: 0,
      steps: stretch.steps.map(step => ({
        ...step,
        status: 'done' as const,
        timeSpentSeconds: 280,
      })),
    };
    const saveTask = vi.fn<TaskEditorApiInterface['saveTask']>().mockResolvedValue({
      type: 'saved',
      savedTask: { task: { ...doneStretch, status: 'archived' }, editEventId: null },
    });
    const restoreProgress = vi
      .fn<TaskEditorApiInterface['restoreProgress']>()
      .mockResolvedValue({ type: 'restored', task: doneStretch });
    const { actor, taskApi } = await startReadyRoutineEditor({
      routine,
      createTask,
      saveTask,
      restoreProgress,
    });
    actor.send({
      type: 'newTaskRequested',
      title: 'Stretch',
      operationId: '6f9619ff-8b86-4011-b42d-00c04fc964ff',
    });
    await vi.waitFor(() =>
      expect(toRoutineEditorState(actor.getSnapshot()).entries).toHaveLength(1)
    );
    taskApi.listTasks.mockResolvedValue([doneStretch]);
    actor.send({ type: 'refreshed' });
    await vi.waitFor(() => expect(actor.getSnapshot().context.tasks[0]?.status).toBe('done'));

    actor.send({ type: 'undoRequested' });
    await vi.waitFor(() => expect(saveTask).toHaveBeenCalledOnce());
    await vi.waitFor(() => expect(toRoutineEditorState(actor.getSnapshot()).canRedo).toBe(true));
    actor.send({ type: 'redoRequested' });
    await vi.waitFor(() => expect(restoreProgress).toHaveBeenCalledOnce());

    expect(restoreProgress.mock.calls[0]![0]).toEqual({
      id: stretch.id,
      status: 'done',
      steps: [
        {
          id: stretch.steps[0]!.id,
          status: 'done',
          timeSpentSeconds: 280,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
      due: null,
      repeat: null,
      lastCompletedAt: '2026-12-16T15:10:00.000Z',
      completionCount: 0,
    });
    await vi.waitFor(() =>
      expect(toRoutineEditorState(actor.getSnapshot()).tasks[0]?.status).toBe('done')
    );
  });

  it('names Stretch when the server refuses its archive', async () => {
    const stretch = toTask('Stretch', 300);
    const routine = toRoutine('Morning routine', []);
    const createTask = vi
      .fn<TaskApiInterface['createTask']>()
      .mockResolvedValue({ type: 'created', task: stretch });
    const saveTask = vi
      .fn<TaskEditorApiInterface['saveTask']>()
      .mockResolvedValue({ type: 'rejected', rejection: 'taskLocked' });
    const { actor } = await startReadyRoutineEditor({ routine, createTask, saveTask });

    actor.send({
      type: 'newTaskRequested',
      title: 'Stretch',
      operationId: '6f9619ff-8b86-4011-b42d-00c04fc964ff',
    });
    await vi.waitFor(() =>
      expect(toRoutineEditorState(actor.getSnapshot()).entries).toHaveLength(1)
    );
    actor.send({ type: 'undoRequested' });

    await vi.waitFor(() =>
      expect(toRoutineEditorState(actor.getSnapshot()).createdTaskProblem).toEqual({
        type: 'refused',
        change: 'archive',
        title: 'Stretch',
      })
    );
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

    actor.send({
      type: 'newTaskRequested',
      title: 'Stretch',
      operationId: '6f9619ff-8b86-4011-b42d-00c04fc964ff',
    });
    await vi.waitFor(() =>
      expect(toRoutineEditorState(actor.getSnapshot()).entries).toHaveLength(1)
    );
    actor.send({ type: 'undoRequested' });
    await vi.waitFor(() =>
      expect(toRoutineEditorState(actor.getSnapshot()).createdTaskProblem).toEqual({
        type: 'unconfirmed',
        change: 'archive',
        title: 'Stretch',
      })
    );

    const state = toRoutineEditorState(actor.getSnapshot());
    actor.send({ type: 'nameChanged', name: 'Early routine' });

    expect(state.entries).toEqual([]);
    expect(state.canRedo).toBe(true);
    expect(toRoutineEditorState(actor.getSnapshot()).createdTaskProblem).toBeNull();
  });
});
