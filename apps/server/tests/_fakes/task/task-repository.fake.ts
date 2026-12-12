import { randomUUID } from 'node:crypto';

import type {
  Step,
  StepRequest,
  Task,
  TaskIdRequest,
  UpdateTaskRequest,
} from '@run-my-day/core/task';

import type { NewTask, TaskRepositoryInterface } from '../../../src/task/task.domain';
import { TaskNotFoundError } from '../../../src/task/task.error';

export class TaskRepositoryFake implements TaskRepositoryInterface {
  private readonly tasksByUser = new Map<string, Task[]>();

  async createTask({ title, steps, userId }: NewTask): Promise<Task> {
    const createdAt = new Date().toISOString();
    const task = { id: randomUUID(), title, createdAt, steps: toSteps(steps), due: null };
    const tasks = this.tasksByUser.get(userId) ?? [];
    this.tasksByUser.set(userId, [...tasks, task]);
    return { ...task };
  }

  async findTasks(userId: string): Promise<Task[]> {
    return (this.tasksByUser.get(userId) ?? []).map(task => ({ ...task }));
  }

  async getTask({ id }: TaskIdRequest, userId: string): Promise<Task> {
    const task = this.requireTask(id, userId);
    return { ...task };
  }

  async updateTask({ id, title, steps, due }: UpdateTaskRequest, userId: string): Promise<Task> {
    const task = this.requireTask(id, userId);
    task.title = title;
    task.steps = toSteps(steps);
    task.due = due;
    return { ...task };
  }

  async deleteTask({ id }: TaskIdRequest, userId: string): Promise<void> {
    this.requireTask(id, userId);
    const tasks = this.tasksByUser.get(userId) ?? [];
    const remaining = tasks.filter(task => task.id !== id);
    this.tasksByUser.set(userId, remaining);
  }

  private requireTask(id: string, userId: string): Task {
    const task = this.tasksByUser.get(userId)?.find(task => task.id === id);
    if (task === undefined) {
      throw new TaskNotFoundError();
    }

    return task;
  }
}

function toSteps(steps: StepRequest[]): Step[] {
  return steps.map(({ id, ...step }) => ({ id: id ?? randomUUID(), ...step }));
}
