import { randomUUID } from 'node:crypto';

import type { Task } from '@run-my-day/core/task';

import type { NewTask, TaskRepositoryInterface } from '../../../src/task/task.domain';

export class TaskRepositoryFake implements TaskRepositoryInterface {
  private readonly tasks: Task[] = [];

  async createTask({ title }: NewTask): Promise<Task> {
    const task = { id: randomUUID(), title, createdAt: new Date().toISOString() };
    this.tasks.push(task);
    return task;
  }

  async findTasks(): Promise<Task[]> {
    return this.tasks;
  }
}
