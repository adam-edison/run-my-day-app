import {
  applyCompletionUndo,
  applyNextDate,
  applyProgressRestore,
  applyStepDone,
  applyStepInterruption,
  applyStepReady,
  applyTaskCompletion,
  applyTaskSave,
  type DeviceTaskChange,
  type DeviceTaskSave,
  toCreateTaskRequest,
  toNewDeviceTask,
  toNextDateRequest,
  withExtraMark,
  withSaveMarks,
  withStepIds,
} from '@run-my-day/core/sync';
import {
  type CompleteTaskRequest,
  type CreateTaskInput,
  type CreateTaskResult,
  createTaskRequestSchema,
  type InterruptStepRequest,
  type MarkStepDoneRequest,
  type RestoreProgressRequest,
  type SetStepReadyRequest,
  type Task,
  type TaskChangeRequest,
  type TaskIdRequest,
  type UpdateTaskRequest,
} from '@run-my-day/core/task';
import type {
  CompleteTaskResult,
  CompletionUndoInput,
  InterruptStepResult,
  LoadTaskResult,
  MarkStepDoneResult,
  RestoreProgressResult,
  RunStepApiInterface,
  SaveTaskResult,
  SetStepReadyResult,
  TaskEditorApiInterface,
} from '@run-my-day/core/task-editor';
import type { MoveToNextDateResult, TaskMenuApiInterface } from '@run-my-day/core/task-menu';
import type { TaskApiInterface } from '@run-my-day/core/task-screen';

import type { ClockClientInterface } from '../../clock/clock.domain';
import type { IdClientInterface } from '../../id/id.domain';
import type {
  ApplyTaskChange,
  DeviceClientInput,
  DeviceLoaderInterface,
  TimedTaskChange,
} from '../device-data.domain';
import { readProgressMoment, readTaskMoment, withRoutines } from '../device-moment.helpers';
import { toCurrentDeviceTask } from '../device-store-rows.helpers';

export class DeviceTaskClient
  implements TaskApiInterface, TaskEditorApiInterface, RunStepApiInterface, TaskMenuApiInterface
{
  private readonly deviceLoader: DeviceLoaderInterface;
  private readonly ids: IdClientInterface;
  private readonly clock: ClockClientInterface;

  constructor({ deviceLoader, ids, clock }: DeviceClientInput) {
    this.deviceLoader = deviceLoader;
    this.ids = ids;
    this.clock = clock;
  }

  async listTasks(signal: AbortSignal): Promise<Task[]> {
    const { store } = await this.deviceLoader.whenLoaded(signal);
    const moment = readTaskMoment(store, this.clock);
    return store.readTasks().map(task => toCurrentDeviceTask(task, moment));
  }

  async createTask(input: CreateTaskInput): Promise<CreateTaskResult> {
    const parsed = createTaskRequestSchema.safeParse(input);

    if (!parsed.success) {
      return { type: 'rejected', rejection: 'invalidTitle' };
    }

    const { store } = await this.deviceLoader.whenOpen();
    const request = toCreateTaskRequest(parsed.data, () => this.ids.createId());
    const task = toNewDeviceTask({ request, createdAt: this.clock.now().toISOString() });
    const entry = { id: request.operationId, change: { type: 'createTask' as const, request } };
    store.saveTask(task, { entry, itemId: task.id });
    this.deviceLoader.queueChange();
    return { type: 'created', task };
  }

  async getTask({ id }: TaskIdRequest, signal: AbortSignal): Promise<LoadTaskResult> {
    await this.deviceLoader.whenSaved();
    const { store } = await this.deviceLoader.whenLoaded(signal);
    const task = store.readTask(id);
    if (task === null) return { type: 'rejected', rejection: 'notFound' };
    const moment = readTaskMoment(store, this.clock);
    return { type: 'loaded', task: toCurrentDeviceTask(task, moment) };
  }

  async saveTask(request: UpdateTaskRequest, signal: AbortSignal): Promise<SaveTaskResult> {
    const withIds = withStepIds(request, () => this.ids.createId());
    const result = await this.changeTask(request, signal, (before, progressMoment, store) => {
      const moment = withRoutines(progressMoment, store);
      const marked = withSaveMarks(before, withIds, moment);
      const change = { type: 'updateTask' as const, request: marked };
      return { change, result: applyTaskSave(before, marked, moment) };
    });
    return result.type === 'changed'
      ? { type: 'saved', savedTask: { task: result.task, editEventId: request.editEventId } }
      : result;
  }

  async markStepDone(
    request: MarkStepDoneRequest,
    signal: AbortSignal
  ): Promise<MarkStepDoneResult> {
    const result = await this.changeTask(request, signal, (before, moment) => ({
      change: { type: 'markStepDone', request: withExtraMark(before, request, moment) },
      result: applyStepDone(before, request, moment),
    }));
    return result.type === 'changed' ? { type: 'markedDone', task: result.task } : result;
  }

  async setStepReady(
    request: SetStepReadyRequest,
    signal: AbortSignal
  ): Promise<SetStepReadyResult> {
    const result = await this.changeTask(request, signal, (before, moment) => ({
      change: { type: 'setStepReady', request },
      result: applyStepReady(before, request, moment),
    }));
    return result.type === 'changed' ? { type: 'setReady', task: result.task } : result;
  }

  async interruptStep(
    request: InterruptStepRequest,
    signal: AbortSignal
  ): Promise<InterruptStepResult> {
    const result = await this.changeTask(request, signal, (before, moment) => ({
      change: { type: 'interruptStep', request },
      result: applyStepInterruption(before, request, moment),
    }));
    return result.type === 'changed' ? { type: 'interrupted', task: result.task } : result;
  }

  async completeTask(
    request: CompleteTaskRequest,
    signal: AbortSignal
  ): Promise<CompleteTaskResult> {
    const result = await this.changeTask(request, signal, (before, moment) => ({
      change: { type: 'completeTask', request: withExtraMark(before, request, moment) },
      result: applyTaskCompletion(before, request, moment),
    }));
    return result.type === 'changed' ? { type: 'completed', task: result.task } : result;
  }

  async moveToNextDate(
    request: TaskChangeRequest,
    signal: AbortSignal
  ): Promise<MoveToNextDateResult> {
    const result = await this.changeTask<DeviceTaskChange>(request, signal, (before, moment) => {
      const nextDate = toNextDateRequest(before, moment);

      if (nextDate.type === 'none') {
        return { change: null, result: { type: 'rejected', rejection: 'repeatDoesNotFit' } };
      }

      const change = { type: 'moveToNextDate' as const, request: nextDate.request };
      return { change, result: applyNextDate(before, nextDate.request) };
    });
    return result.type === 'changed' ? { type: 'moved', task: result.task } : result;
  }

  async restoreProgress(
    request: RestoreProgressRequest,
    signal: AbortSignal
  ): Promise<RestoreProgressResult> {
    const result = await this.changeTask(request, signal, before => ({
      change: { type: 'restoreProgress', request },
      result: applyProgressRestore(before, request),
    }));
    return result.type === 'changed' ? { type: 'restored', task: result.task } : result;
  }

  async undoCompletion(
    { id, completionId, completion }: CompletionUndoInput,
    signal: AbortSignal
  ): Promise<RestoreProgressResult> {
    const result = await this.changeTask({ id }, signal, before => ({
      change: { type: 'undoCompletion', request: { id, completionId } },
      result: applyCompletionUndo(before, completion),
    }));
    return result.type === 'changed' ? { type: 'restored', task: result.task } : result;
  }

  private async changeTask<Result extends DeviceTaskSave>(
    { id, changeId, doneAt }: TimedTaskChange,
    signal: AbortSignal,
    apply: ApplyTaskChange<Result>
  ): Promise<Result | DeviceTaskChange> {
    await this.deviceLoader.whenPainted();
    const { store } = await this.deviceLoader.whenLoaded(signal);
    const before = store.readTask(id);
    if (before === null) return { type: 'rejected', rejection: 'notFound' };

    const moment = readProgressMoment(store, this.clock, doneAt);
    const current = toCurrentDeviceTask(before, { versions: moment.history, now: moment.now });
    const { change, result } = apply(current, moment, store);

    if (change !== null && result.type === 'changed') {
      const entry = { id: changeId ?? this.ids.createId(), change };
      store.saveTask(result.task, { entry, itemId: before.id });
      await this.deviceLoader.whenPainted();
      this.deviceLoader.queueChange(before.id);
    }

    return result;
  }
}
