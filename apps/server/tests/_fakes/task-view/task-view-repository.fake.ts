import { randomUUID } from 'node:crypto';

import {
  emptyTaskViewFilter,
  type RenameTaskViewRequest,
  type TaskView,
  type TaskViewIdRequest,
  type UpdateTaskViewRequest,
} from '@run-my-day/core/task-view';

import type {
  NewTaskView,
  TaskViewRepositoryInterface,
} from '../../../src/task-view/task-view.domain';
import { TaskViewNotFoundError } from '../../../src/task-view/task-view.error';

export class TaskViewRepositoryFake implements TaskViewRepositoryInterface {
  private readonly taskViewsByUser = new Map<string, TaskView[]>();

  async createTaskView({ name, userId }: NewTaskView): Promise<TaskView> {
    const createdAt = new Date().toISOString();
    const taskView = { id: randomUUID(), createdAt, name, filter: emptyTaskViewFilter, sorts: [] };
    const taskViews = this.taskViewsByUser.get(userId) ?? [];
    this.taskViewsByUser.set(userId, [...taskViews, taskView]);
    return structuredClone(taskView);
  }

  async findTaskViews(userId: string): Promise<TaskView[]> {
    const taskViews = this.taskViewsByUser.get(userId) ?? [];
    return structuredClone(taskViews);
  }

  async getTaskView({ id }: TaskViewIdRequest, userId: string): Promise<TaskView> {
    const taskView = this.requireTaskView(id, userId);
    return structuredClone(taskView);
  }

  async updateTaskView(
    { id, filter, sorts }: UpdateTaskViewRequest,
    userId: string
  ): Promise<TaskView> {
    const taskView = this.requireTaskView(id, userId);
    Object.assign(taskView, { filter, sorts });
    return structuredClone(taskView);
  }

  async renameTaskView({ id, name }: RenameTaskViewRequest, userId: string): Promise<TaskView> {
    const taskView = this.requireTaskView(id, userId);
    Object.assign(taskView, { name });
    return structuredClone(taskView);
  }

  async deleteTaskView({ id }: TaskViewIdRequest, userId: string): Promise<void> {
    this.requireTaskView(id, userId);
    const taskViews = this.taskViewsByUser.get(userId) ?? [];
    this.taskViewsByUser.set(
      userId,
      taskViews.filter(saved => saved.id !== id)
    );
  }

  private requireTaskView(id: string, userId: string): TaskView {
    const taskViews = this.taskViewsByUser.get(userId) ?? [];
    const taskView = taskViews.find(saved => saved.id === id);

    if (taskView === undefined) {
      throw new TaskViewNotFoundError();
    }

    return taskView;
  }
}
