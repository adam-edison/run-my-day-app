import {
  type CreateTaskViewRequest,
  type DeleteTaskViewRequest,
  type ManualOrderRequest,
  type RenameTaskViewRequest,
  type TaskView,
  toOrderWithJoinedTasks,
  type UpdateTaskViewRequest,
} from '@run-my-day/core/task-view';

import type {
  TaskViewServerInterface,
  TaskViewServerResult,
} from '../../../src/task-view/task-view.domain';

export class TaskViewServerFake implements TaskViewServerInterface {
  private views: TaskView[];

  constructor(taskViews: readonly TaskView[]) {
    this.views = structuredClone([...taskViews]);
  }

  get taskViews(): TaskView[] {
    return structuredClone(this.views);
  }

  async listTaskViews(): Promise<TaskView[]> {
    return this.taskViews;
  }

  async createTaskView(request: CreateTaskViewRequest): Promise<TaskViewServerResult> {
    const { operationId = '', name, filter, sorts, manualOrder, limit } = request;
    const createdAt = '2026-12-18T06:00:00.000Z';
    this.views.push({ id: operationId, createdAt, name, filter, sorts, manualOrder, limit });
    return { type: 'saved' };
  }

  async updateTaskView(request: UpdateTaskViewRequest): Promise<TaskViewServerResult> {
    const { id, filter, sorts, limit = null } = request;
    return this.changeTaskView(id, () => ({ filter, sorts, limit }));
  }

  async renameTaskView({ id, name }: RenameTaskViewRequest): Promise<TaskViewServerResult> {
    return this.changeTaskView(id, () => ({ name }));
  }

  async deleteTaskView({ id }: DeleteTaskViewRequest): Promise<TaskViewServerResult> {
    this.views = this.views.filter(view => view.id !== id);
    return { type: 'saved' };
  }

  async saveManualOrder({ id, taskIds }: ManualOrderRequest): Promise<TaskViewServerResult> {
    return this.changeTaskView(id, () => ({ manualOrder: taskIds }));
  }

  async addToManualOrder({ id, taskIds }: ManualOrderRequest): Promise<TaskViewServerResult> {
    return this.changeTaskView(id, view => ({
      manualOrder: toOrderWithJoinedTasks(view.manualOrder, taskIds),
    }));
  }

  private changeTaskView(
    id: string,
    toChange: (view: TaskView) => Partial<TaskView>
  ): TaskViewServerResult {
    const stored = this.views.find(view => view.id === id);

    if (stored === undefined) {
      return { type: 'rejected', rejection: 'notFound' };
    }

    Object.assign(stored, toChange(stored));
    return { type: 'saved' };
  }
}
