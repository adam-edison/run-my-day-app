import {
  type CreateTaskViewRequest,
  createTaskViewRequestSchema,
  type DeleteTaskViewRequest,
  type ManualOrderRequest,
  type RenameTaskViewRequest,
  renameTaskViewRequestSchema,
  type TaskView,
  toOrderWithJoinedTasks,
  type UpdateTaskViewRequest,
} from '@run-my-day/core/task-view';
import type { OutboxChange } from '@run-my-day/core/sync';
import type { TaskViewApiInterface, TaskViewSaveResult } from '@run-my-day/core/task-view-picker';

import type { DeviceClientInput } from '../device-data.domain';

export class DeviceTaskViewClient implements TaskViewApiInterface {
  private readonly device: DeviceClientInput;

  constructor(device: DeviceClientInput) {
    this.device = device;
  }

  async listTaskViews(signal: AbortSignal): Promise<TaskView[]> {
    const { store } = await this.device.deviceLoader.whenLoaded(signal);

    if (!store.hasLoadedTaskViews()) {
      throw new Error('This device has no copy of the task views yet');
    }

    return store.readTaskViews();
  }

  async listRoutineTaskIds(signal: AbortSignal): Promise<string[]> {
    const { store } = await this.device.deviceLoader.whenLoaded(signal);
    const { routinesById } = store.readSavedEntries();
    const entries = [...routinesById.values()].flatMap(routine => routine.entries);
    return entries.flatMap(entry => ('taskId' in entry ? [entry.taskId] : []));
  }

  async createTaskView(input: CreateTaskViewRequest): Promise<TaskView> {
    const { store } = await this.device.deviceLoader.whenOpen();
    const id = input.operationId ?? this.device.ids.createId();
    const request = createTaskViewRequestSchema.parse({ ...input, operationId: id });
    const { operationId: _operationId, ...fields } = request;
    const view = { ...fields, id, createdAt: this.device.clock.now().toISOString() };
    const entry = { id, change: { type: 'createTaskView' as const, request } };
    store.saveTaskView(view, { entry, itemId: id });
    this.device.deviceLoader.queueChange();
    return view;
  }

  updateTaskView(request: UpdateTaskViewRequest, signal: AbortSignal): Promise<TaskViewSaveResult> {
    const { filter, sorts } = request;
    const change = { type: 'updateTaskView' as const, request };
    return this.changeTaskView(change, view => ({ ...view, filter, sorts }), signal);
  }

  renameTaskView(input: RenameTaskViewRequest, signal: AbortSignal): Promise<TaskViewSaveResult> {
    const request = renameTaskViewRequestSchema.parse(input);
    const change = { type: 'renameTaskView' as const, request };
    return this.changeTaskView(change, view => ({ ...view, name: request.name }), signal);
  }

  saveManualOrder(request: ManualOrderRequest, signal: AbortSignal): Promise<TaskViewSaveResult> {
    const { taskIds: manualOrder } = request;
    const change = { type: 'saveManualOrder' as const, request };
    return this.changeTaskView(change, view => ({ ...view, manualOrder }), signal);
  }

  addToManualOrder(request: ManualOrderRequest, signal: AbortSignal): Promise<TaskViewSaveResult> {
    const change = { type: 'addToManualOrder' as const, request };
    const { taskIds } = request;
    return this.changeTaskView(change, view => withJoinedTasks(view, taskIds), signal);
  }

  async deleteTaskView(request: DeleteTaskViewRequest, signal: AbortSignal): Promise<void> {
    const { store } = await this.device.deviceLoader.whenLoaded(signal);
    const change = { type: 'deleteTaskView' as const, request };
    const entry = { id: this.device.ids.createId(), change };
    store.deleteTaskView({ entry, itemId: request.id });
    this.device.deviceLoader.queueChange();
  }

  private async changeTaskView(
    change: Extract<OutboxChange, { request: { id: string } }>,
    toChangedView: (view: TaskView) => TaskView,
    signal: AbortSignal
  ): Promise<TaskViewSaveResult> {
    const { store } = await this.device.deviceLoader.whenLoaded(signal);
    const { id } = change.request;
    const before = store.readTaskViews().find(view => view.id === id);

    if (before === undefined) {
      return { type: 'missing' };
    }

    const view = toChangedView(before);
    const entry = { id: this.device.ids.createId(), change };
    store.saveTaskView(view, { entry, itemId: id });
    this.device.deviceLoader.queueChange();
    return { type: 'saved', view };
  }
}

function withJoinedTasks(view: TaskView, taskIds: string[]): TaskView {
  const manualOrder = toOrderWithJoinedTasks(view.manualOrder, taskIds);
  return { ...view, manualOrder };
}
