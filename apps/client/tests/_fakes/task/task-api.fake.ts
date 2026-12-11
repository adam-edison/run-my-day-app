import { randomUUID } from 'node:crypto';

import type { CreateTaskRequest, Task } from '@run-my-day/core/task';
import type { CreateTaskResult, TaskApiInterface } from '@run-my-day/core/task-screen';

export class TaskApiFake implements TaskApiInterface {
  readonly listSignals: AbortSignal[] = [];
  readonly createSignals: AbortSignal[] = [];
  private readonly savedTasks: Task[];

  constructor(tasks: readonly Task[] = []) {
    this.savedTasks = tasks.map(task => ({ ...task }));
  }

  get tasks(): Task[] {
    return this.savedTasks.map(task => ({ ...task }));
  }

  async listTasks(signal: AbortSignal): Promise<Task[]> {
    this.listSignals.push(signal);
    return this.tasks;
  }

  async createTask({ title }: CreateTaskRequest, signal: AbortSignal): Promise<CreateTaskResult> {
    this.createSignals.push(signal);
    const task = { id: randomUUID(), title, createdAt: new Date().toISOString() };
    this.savedTasks.push(task);
    return { type: 'created', task: { ...task } };
  }
}
