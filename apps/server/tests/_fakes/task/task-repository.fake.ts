import { randomUUID } from 'node:crypto';

import type { Step, StepUpdate, Task, TaskIdRequest } from '@run-my-day/core/task';

import type {
  NewTask,
  TaskCreation,
  TaskRepositoryInterface,
  TaskReviewRepositoryInterface,
  TaskReviewUpdate,
  TaskUpdate,
} from '../../../src/task/task.domain';
import { TaskNotFoundError } from '../../../src/task/task.error';

export class TaskRepositoryFake implements TaskRepositoryInterface, TaskReviewRepositoryInterface {
  private readonly tasksByUser = new Map<string, Task[]>();
  private readonly taskIdsByOperation = new Map<string, string>();

  async createTask({
    title,
    status,
    priority,
    steps,
    due,
    repeat,
    userId,
    operationId,
  }: NewTask): Promise<TaskCreation> {
    const operationKey = `${userId} ${operationId}`;
    const firstTaskId = this.taskIdsByOperation.get(operationKey);
    const firstTask = this.tasksByUser.get(userId)?.find(task => task.id === firstTaskId);

    if (operationId !== undefined && firstTask !== undefined) {
      return { task: { ...firstTask }, isNew: false };
    }

    const createdAt = new Date().toISOString();
    const task = {
      id: randomUUID(),
      title,
      status,
      priority,
      notes: '',
      createdAt,
      steps: toSteps(steps),
      due,
      repeat,
      lastCompletedAt: null,
    };
    const tasks = this.tasksByUser.get(userId) ?? [];
    this.tasksByUser.set(userId, [...tasks, task]);

    if (operationId !== undefined) {
      this.taskIdsByOperation.set(operationKey, task.id);
    }

    return { task: { ...task }, isNew: true };
  }

  async findTasks(userId: string): Promise<Task[]> {
    return (this.tasksByUser.get(userId) ?? []).map(task => ({ ...task }));
  }

  async findTasksByIds(ids: string[], userId: string): Promise<Task[]> {
    const tasks = await this.findTasks(userId);
    return tasks.filter(task => ids.includes(task.id));
  }

  async getTask({ id }: TaskIdRequest, userId: string): Promise<Task> {
    const task = this.requireTask(id, userId);
    return { ...task };
  }

  async lockTask(request: TaskIdRequest, userId: string): Promise<Task> {
    return this.getTask(request, userId);
  }

  async updateTask(
    { id, title, status, priority, notes, steps, due, repeat, lastCompletedAt }: TaskUpdate,
    userId: string
  ): Promise<Task> {
    const task = this.requireTask(id, userId);
    task.title = title;
    task.status = status;
    task.priority = priority;
    task.notes = notes;
    task.steps = toSteps(steps);
    task.due = due;
    task.repeat = repeat;
    task.lastCompletedAt = lastCompletedAt;
    if (status !== 'inbox') {
      delete task.snoozedUntil;
    }
    if (status !== 'canceled') {
      delete task.duplicateOf;
    }
    return { ...task };
  }

  async saveReview(
    { id, status, snoozedUntil, duplicateOfTaskId }: TaskReviewUpdate,
    userId: string
  ): Promise<void> {
    const task = this.requireTask(id, userId);
    const duplicateOf =
      duplicateOfTaskId === null ? null : this.requireTask(duplicateOfTaskId, userId);
    task.status = status;
    delete task.snoozedUntil;
    delete task.duplicateOf;
    if (snoozedUntil !== null) {
      task.snoozedUntil = snoozedUntil;
    }
    if (duplicateOf !== null) {
      task.duplicateOf = { id: duplicateOf.id, title: duplicateOf.title };
    }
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

function toSteps(steps: StepUpdate[]): Step[] {
  return steps.map(({ id, ...step }) => ({ id: id ?? randomUUID(), ...step }));
}
