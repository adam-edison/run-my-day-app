import { describe, expect, it, vi } from 'vitest';

import { toRoutineEditorState } from '../../src/routine-editor/routine-editor';
import type { TaskApiInterface } from '../../src/task-screen/task-screen.domain';
import {
  startReadyRoutineEditor,
  toEntryNames,
  toRoutine,
  toTask,
} from '../_fixtures/routine-editor/ready-routine-editor';

describe('routine editor task add after a lost response', () => {
  it('keeps the entries unchanged when the server cannot be reached to create a task', async () => {
    const routine = toRoutine('Morning routine', []);
    const createTask = vi
      .fn<TaskApiInterface['createTask']>()
      .mockRejectedValue(new Error('offline'));
    const { actor, routineApi } = await startReadyRoutineEditor({ routine, createTask });

    actor.send({
      type: 'newTaskRequested',
      title: 'Pack gym bag',
      operationId: '6f9619ff-8b86-4011-b42d-00c04fc964ff',
    });

    await vi.waitFor(() =>
      expect(toRoutineEditorState(actor.getSnapshot()).taskAddProblem).toEqual({
        type: 'unconfirmed',
      })
    );
    expect(actor.getSnapshot().context.draft.entries).toEqual([]);
    expect(routineApi.saveRoutine).not.toHaveBeenCalled();
  });

  it('sends the first operation ID again when the same title is added after an unconfirmed add', async () => {
    const routine = toRoutine('Morning routine', []);
    const packBag = toTask('Pack gym bag', 300);
    const createTask = vi
      .fn<TaskApiInterface['createTask']>()
      .mockRejectedValueOnce(new Error('Request failed'))
      .mockResolvedValue({ type: 'created', task: packBag });
    const { actor, routineApi } = await startReadyRoutineEditor({ routine, createTask });

    actor.send({
      type: 'newTaskRequested',
      title: 'Pack gym bag',
      operationId: '6f9619ff-8b86-4011-b42d-00c04fc964ff',
    });
    await vi.waitFor(() =>
      expect(toRoutineEditorState(actor.getSnapshot()).taskAddProblem).toEqual({
        type: 'unconfirmed',
      })
    );
    actor.send({
      type: 'newTaskRequested',
      title: 'Pack gym bag',
      operationId: '0b3c8f4e-2f5a-4d1e-9c7b-6a8d2e1f3c4b',
    });

    await vi.waitFor(() => expect(routineApi.saveRoutine).toHaveBeenCalledOnce());
    expect(createTask.mock.calls.map(([request]) => request)).toMatchObject([
      { title: 'Pack gym bag', operationId: '6f9619ff-8b86-4011-b42d-00c04fc964ff' },
      { title: 'Pack gym bag', operationId: '6f9619ff-8b86-4011-b42d-00c04fc964ff' },
    ]);
    expect(toEntryNames(actor.getSnapshot().context.draft.entries)).toEqual(['Pack gym bag']);
  });

  it('sends a new operation ID for the same title after the retry of an unconfirmed add was confirmed', async () => {
    const routine = toRoutine('Morning routine', []);
    const packBag = toTask('Pack gym bag', 300);
    const secondPackBag = toTask('Pack gym bag', 300);
    const createTask = vi
      .fn<TaskApiInterface['createTask']>()
      .mockRejectedValueOnce(new Error('Request failed'))
      .mockResolvedValueOnce({ type: 'created', task: packBag })
      .mockResolvedValue({ type: 'created', task: secondPackBag });
    const { actor, routineApi } = await startReadyRoutineEditor({ routine, createTask });

    actor.send({
      type: 'newTaskRequested',
      title: 'Pack gym bag',
      operationId: '6f9619ff-8b86-4011-b42d-00c04fc964ff',
    });
    await vi.waitFor(() =>
      expect(toRoutineEditorState(actor.getSnapshot()).taskAddProblem).toEqual({
        type: 'unconfirmed',
      })
    );
    actor.send({
      type: 'newTaskRequested',
      title: 'Pack gym bag',
      operationId: '0b3c8f4e-2f5a-4d1e-9c7b-6a8d2e1f3c4b',
    });
    await vi.waitFor(() => expect(routineApi.saveRoutine).toHaveBeenCalledOnce());
    actor.send({
      type: 'newTaskRequested',
      title: 'Pack gym bag',
      operationId: '9d2e7a1c-5b3f-4e8a-a6c4-1f0b7d3e2c5a',
    });

    await vi.waitFor(() => expect(routineApi.saveRoutine).toHaveBeenCalledTimes(2));
    expect(createTask.mock.calls[2]?.[0]).toMatchObject({
      title: 'Pack gym bag',
      operationId: '9d2e7a1c-5b3f-4e8a-a6c4-1f0b7d3e2c5a',
    });
  });

  it('sends a new operation ID when the title changes after an unconfirmed add', async () => {
    const routine = toRoutine('Morning routine', []);
    const callBankToday = toTask('Call the bank today', 300);
    const createTask = vi
      .fn<TaskApiInterface['createTask']>()
      .mockRejectedValueOnce(new Error('Request failed'))
      .mockResolvedValue({ type: 'created', task: callBankToday });
    const { actor, routineApi } = await startReadyRoutineEditor({ routine, createTask });

    actor.send({
      type: 'newTaskRequested',
      title: 'Call the bank',
      operationId: '6f9619ff-8b86-4011-b42d-00c04fc964ff',
    });
    await vi.waitFor(() =>
      expect(toRoutineEditorState(actor.getSnapshot()).taskAddProblem).toEqual({
        type: 'unconfirmed',
      })
    );
    actor.send({
      type: 'newTaskRequested',
      title: 'Call the bank today',
      operationId: '0b3c8f4e-2f5a-4d1e-9c7b-6a8d2e1f3c4b',
    });

    await vi.waitFor(() => expect(routineApi.saveRoutine).toHaveBeenCalledOnce());
    expect(createTask.mock.calls.map(([request]) => request)).toMatchObject([
      { title: 'Call the bank', operationId: '6f9619ff-8b86-4011-b42d-00c04fc964ff' },
      { title: 'Call the bank today', operationId: '0b3c8f4e-2f5a-4d1e-9c7b-6a8d2e1f3c4b' },
    ]);
  });

  it('sends a new operation ID for the unconfirmed title after that task is chosen from the suggestions', async () => {
    const routine = toRoutine('Morning routine', []);
    const packBag = toTask('Pack gym bag', 300);
    const secondPackBag = toTask('Pack gym bag', 300);
    const createTask = vi
      .fn<TaskApiInterface['createTask']>()
      .mockRejectedValueOnce(new Error('Request failed'))
      .mockResolvedValue({ type: 'created', task: secondPackBag });
    const { actor, routineApi } = await startReadyRoutineEditor({ routine, createTask });

    actor.send({
      type: 'newTaskRequested',
      title: 'Pack gym bag',
      operationId: '6f9619ff-8b86-4011-b42d-00c04fc964ff',
    });
    await vi.waitFor(() =>
      expect(toRoutineEditorState(actor.getSnapshot()).taskAddProblem).toEqual({
        type: 'unconfirmed',
      })
    );
    actor.send({ type: 'taskChosen', task: packBag });
    actor.send({
      type: 'newTaskRequested',
      title: 'Pack gym bag',
      operationId: '0b3c8f4e-2f5a-4d1e-9c7b-6a8d2e1f3c4b',
    });

    await vi.waitFor(() => expect(routineApi.saveRoutine).toHaveBeenCalledTimes(2));
    expect(createTask.mock.calls[1]?.[0]).toMatchObject({
      title: 'Pack gym bag',
      operationId: '0b3c8f4e-2f5a-4d1e-9c7b-6a8d2e1f3c4b',
    });
  });

  it('lists the created task once when a refresh listed it before the retry', async () => {
    const routine = toRoutine('Morning routine', []);
    const packBag = toTask('Pack gym bag', 300);
    const createTask = vi
      .fn<TaskApiInterface['createTask']>()
      .mockRejectedValueOnce(new Error('Request failed'))
      .mockResolvedValue({ type: 'created', task: packBag });
    const { actor, routineApi, taskApi } = await startReadyRoutineEditor({ routine, createTask });

    actor.send({
      type: 'newTaskRequested',
      title: 'Pack gym bag',
      operationId: '6f9619ff-8b86-4011-b42d-00c04fc964ff',
    });
    await vi.waitFor(() =>
      expect(toRoutineEditorState(actor.getSnapshot()).taskAddProblem).toEqual({
        type: 'unconfirmed',
      })
    );
    taskApi.listTasks.mockResolvedValue([packBag]);
    actor.send({ type: 'refreshed' });
    await vi.waitFor(() => expect(actor.getSnapshot().context.tasks).toHaveLength(1));
    actor.send({
      type: 'newTaskRequested',
      title: 'Pack gym bag',
      operationId: '0b3c8f4e-2f5a-4d1e-9c7b-6a8d2e1f3c4b',
    });

    await vi.waitFor(() => expect(routineApi.saveRoutine).toHaveBeenCalledOnce());
    const state = toRoutineEditorState(actor.getSnapshot());
    expect(state.tasks.map(task => task.id)).toEqual([packBag.id]);
    expect(toEntryNames(state.entries)).toEqual(['Pack gym bag']);
  });
});
