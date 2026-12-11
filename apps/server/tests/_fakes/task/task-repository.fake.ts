import { randomUUID } from 'node:crypto';

import type { Task } from '@run-my-day/core/task';

import type { NewTask, TaskRepositoryInterface } from '../../../src/task/task.domain';

export class TaskRepositoryFake implements TaskRepositoryInterface {
  private readonly tasksByUser = new Map<string, Task[]>();

  async createTask({ title, userId }: NewTask): Promise<Task> {
    const task = { id: randomUUID(), title, createdAt: new Date().toISOString() };
    const tasks = this.tasksByUser.get(userId) ?? [];
    this.tasksByUser.set(userId, [...tasks, task]);
    return { ...task };
  }

  async findTasks(userId: string): Promise<Task[]> {
    return (this.tasksByUser.get(userId) ?? []).map(task => ({ ...task }));
  }
}
