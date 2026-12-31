import { randomUUID } from 'node:crypto';

import type { Repeat, Step, StepUpdate, Task, TaskIdRequest } from '@run-my-day/core/task';

import type {
  NewTask,
  TaskCreation,
  TaskRepositoryInterface,
  TaskUpdate,
} from '../../../src/task/task.domain';
import { TaskNotFoundError } from '../../../src/task/task.error';

export class TaskRepositoryFake implements TaskRepositoryInterface {
  private readonly tasksByUser = new Map<string, Task[]>();
  private readonly taskIdsByOperation = new Map<string, string>();
  private readonly removedRepeatsByTask = new Map<string, Repeat | null>();

  async createTask({
    title,
    status,
    priority,
    categoryId,
    tagIds,
    groups,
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
    const task: Task = {
      id: operationId ?? randomUUID(),
      title,
      status,
      priority,
      categoryId,
      tagIds,
      notes: '',
      createdAt,
      groups,
      steps: toSteps(steps),
      due,
      repeat,
      lastCompletedAt: null,
      completionCount: 0,
      postponeCount: 0,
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

  async findRemovedRepeats({ id }: TaskIdRequest, userId: string): Promise<Repeat[]> {
    this.requireTask(id, userId);
    const removedRepeat = this.removedRepeatsByTask.get(id);
    return removedRepeat ? [removedRepeat] : [];
  }

  async updateTask(
    {
      id,
      title,
      status,
      priority,
      categoryId,
      tagIds,
      notes,
      announcesResuming,
      extraCompletions,
      groups,
      steps,
      due,
      repeat,
      removedRepeat,
      lastCompletedAt,
      completionCount,
      postponeCount,
      statusBeforeDone,
    }: TaskUpdate,
    userId: string
  ): Promise<Task> {
    const task = this.requireTask(id, userId);
    if (removedRepeat !== undefined) {
      this.removedRepeatsByTask.set(id, removedRepeat);
    }

    task.title = title;
    task.status = status;
    task.priority = priority;
    task.categoryId = categoryId === undefined ? task.categoryId : categoryId;
    task.tagIds = tagIds ?? task.tagIds;
    task.notes = notes;
    task.announcesResuming = announcesResuming ?? task.announcesResuming;
    task.extraCompletions = extraCompletions ?? task.extraCompletions;
    task.groups = groups;
    task.steps = toSteps(steps);
    task.due = due;
    task.repeat = repeat;
    task.lastCompletedAt = lastCompletedAt;
    task.completionCount = completionCount;
    task.postponeCount = postponeCount ?? task.postponeCount;
    task.statusBeforeDone = statusBeforeDone;
    return { ...task };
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
  return steps.map(({ id, groupId = null, ...step }) => ({
    id: id ?? randomUUID(),
    groupId,
    ...step,
  }));
}
