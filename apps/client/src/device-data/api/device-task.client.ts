import {
  applyCompletionUndo,
  applyProgressRestore,
  applyStepDone,
  applyStepReady,
  applyTaskCompletion,
  applyTaskSave,
  type DeviceMoment,
  type DeviceTaskChange,
  type DeviceTaskSave,
  type OutboxChange,
  toCreateTaskRequest,
  toNewDeviceTask,
  withStepIds,
} from '@run-my-day/core/sync';
import { toRoutines } from '@run-my-day/core/routine';
import {
  type CompleteTaskRequest,
  type CreateTaskInput,
  type CreateTaskResult,
  createTaskRequestSchema,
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
  LoadTaskResult,
  MarkStepDoneResult,
  RestoreProgressResult,
  SaveTaskResult,
  SetStepReadyResult,
  TaskEditorApiInterface,
} from '@run-my-day/core/task-editor';
import type { TaskApiInterface } from '@run-my-day/core/task-screen';

import type { ClockClientInterface } from '../../clock/clock.domain';
import type { IdClientInterface } from '../../id/id.domain';
import type {
  DeviceClientInput,
  DeviceLoaderInterface,
  DeviceStoreInterface,
  TaskValuesMoment,
} from '../device-data.domain';
import { toCurrentDeviceTask } from '../device-store-rows.helpers';

export class DeviceTaskClient implements TaskApiInterface, TaskEditorApiInterface {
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
    const moment = this.readTaskMoment(store);
    return store.readTasks().map(task => toCurrentDeviceTask(task, moment));
  }

  async createTask(input: CreateTaskInput): Promise<CreateTaskResult> {
    const parsed = createTaskRequestSchema.safeParse(input);

    if (!parsed.success) {
      return { type: 'rejected', rejection: 'invalidTitle' };
    }

    const { store } = await this.deviceLoader.whenOpen();
    const createId = () => this.ids.createId();
    const request = toCreateTaskRequest(parsed.data, createId);
    const task = toNewDeviceTask({ request, createdAt: this.clock.now().toISOString() });
    const entry = { id: request.operationId, change: { type: 'createTask' as const, request } };
    store.saveTask(task, { entry, itemId: task.id });
    this.deviceLoader.queueChange();
    return { type: 'created', task };
  }

  async getTask({ id }: TaskIdRequest, signal: AbortSignal): Promise<LoadTaskResult> {
    const { store } = await this.deviceLoader.whenLoaded(signal);
    const task = store.readTask(id);
    if (task === null) return { type: 'rejected', rejection: 'notFound' };
    const taskMoment = this.readTaskMoment(store);
    const current = toCurrentDeviceTask(task, taskMoment);
    return { type: 'loaded', task: current };
  }

  async saveTask(request: UpdateTaskRequest, signal: AbortSignal): Promise<SaveTaskResult> {
    const withIds = withStepIds(request, () => this.ids.createId());
    const change = { type: 'updateTask' as const, request: withIds };
    const result = await this.changeTask(change, signal, (before, moment) =>
      applyTaskSave(before, withIds, moment)
    );
    const editEventId = request.editEventId;
    return result.type === 'changed'
      ? { type: 'saved', savedTask: { task: result.task, editEventId } }
      : result;
  }

  async markStepDone(
    request: MarkStepDoneRequest,
    signal: AbortSignal
  ): Promise<MarkStepDoneResult> {
    const change = { type: 'markStepDone' as const, request };
    const result = await this.changeTask(change, signal, (before, moment) =>
      applyStepDone(before, request, moment)
    );
    return result.type === 'changed' ? { type: 'markedDone', task: result.task } : result;
  }

  async setStepReady(
    request: SetStepReadyRequest,
    signal: AbortSignal
  ): Promise<SetStepReadyResult> {
    const change = { type: 'setStepReady' as const, request };
    const result = await this.changeTask(change, signal, (before, moment) =>
      applyStepReady(before, request, moment)
    );
    return result.type === 'changed' ? { type: 'setReady', task: result.task } : result;
  }

  async completeTask(
    request: CompleteTaskRequest,
    signal: AbortSignal
  ): Promise<CompleteTaskResult> {
    const change = { type: 'completeTask' as const, request };
    const result = await this.changeTask(change, signal, (before, moment) =>
      applyTaskCompletion(before, request, moment)
    );
    return result.type === 'changed' ? { type: 'completed', task: result.task } : result;
  }

  async restoreProgress(
    request: RestoreProgressRequest,
    signal: AbortSignal
  ): Promise<RestoreProgressResult> {
    const change = { type: 'restoreProgress' as const, request };
    const result = await this.changeTask(change, signal, before =>
      applyProgressRestore(before, request)
    );
    return result.type === 'changed' ? { type: 'restored', task: result.task } : result;
  }

  async undoCompletion(
    { id, completionId, completion }: CompletionUndoInput,
    signal: AbortSignal
  ): Promise<RestoreProgressResult> {
    const change = { type: 'undoCompletion' as const, request: { id, completionId } };
    const result = await this.changeTask(change, signal, before =>
      applyCompletionUndo(before, completion)
    );
    return result.type === 'changed' ? { type: 'restored', task: result.task } : result;
  }

  private async changeTask<Result extends DeviceTaskSave>(
    change: Extract<OutboxChange, { request: TaskChangeRequest }>,
    signal: AbortSignal,
    apply: (before: Task, moment: DeviceMoment) => Result
  ): Promise<Result | DeviceTaskChange> {
    const { store } = await this.deviceLoader.whenLoaded(signal);
    const request: TaskChangeRequest = change.request;
    const before = store.readTask(request.id);

    if (before === null) {
      return { type: 'rejected', rejection: 'notFound' };
    }

    const moment = this.readMoment(store);
    const current = toCurrentDeviceTask(before, { versions: moment.history, now: moment.now });
    const result = apply(current, moment);

    if (result.type === 'changed') {
      const entry = { id: request.changeId ?? this.ids.createId(), change };
      store.saveTask(result.task, { entry, itemId: before.id });
      this.deviceLoader.queueChange();
    }

    return result;
  }

  private readMoment(store: DeviceStoreInterface): DeviceMoment {
    const saved = store.readSavedEntries();
    const routines = toRoutines(saved);
    const { versions, now } = this.readTaskMoment(store);
    return { history: versions, now, routines };
  }

  private readTaskMoment(store: DeviceStoreInterface): Pick<TaskValuesMoment, 'versions' | 'now'> {
    return { versions: store.readHistory(), now: this.clock.now().toISOString() };
  }
}
