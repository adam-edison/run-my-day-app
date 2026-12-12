import { randomUUID } from 'node:crypto';

import {
  type CreateTaskRequest,
  markStepDone,
  type MarkStepDoneRequest,
  type Task,
  type TaskIdRequest,
  toStatusAfterSteps,
  toStepsUpdate,
  type UpdateTaskRequest,
} from '@run-my-day/core/task';
import type {
  DeleteTaskResult,
  LoadTaskResult,
  MarkStepDoneResult,
  SaveTaskResult,
  TaskEditorApiInterface,
} from '@run-my-day/core/task-editor';
import type { CreateTaskResult, TaskApiInterface } from '@run-my-day/core/task-screen';

export class TaskApiFake implements TaskApiInterface, TaskEditorApiInterface {
  readonly listSignals: AbortSignal[] = [];
  readonly createSignals: AbortSignal[] = [];
  readonly loadSignals: AbortSignal[] = [];
  readonly savedRequests: UpdateTaskRequest[] = [];
  readonly stepDoneRequests: MarkStepDoneRequest[] = [];
  readonly deletedTasks: TaskIdRequest[] = [];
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
    const createdAt = new Date().toISOString();
    const steps = [
      {
        id: randomUUID(),
        title,
        estimateSeconds: 300,
        loopCount: 1,
        status: 'ready' as const,
        timeSpentSeconds: null,
        groupId: null,
      },
    ];
    const task = {
      id: randomUUID(),
      title,
      status: 'ready' as const,
      priority: 'none' as const,
      createdAt,
      steps,
      groups: [],
    };
    this.savedTasks.push(task);
    return { type: 'created', task: { ...task } };
  }

  async getTask({ id }: TaskIdRequest, signal: AbortSignal): Promise<LoadTaskResult> {
    this.loadSignals.push(signal);
    const task = this.tasks.find(task => task.id === id);
    return task === undefined
      ? { type: 'rejected', rejection: 'notFound' }
      : { type: 'loaded', task };
  }

  async saveTask(request: UpdateTaskRequest): Promise<SaveTaskResult> {
    this.savedRequests.push(request);
    const task = this.savedTasks.find(task => task.id === request.id);
    if (task === undefined) {
      return { type: 'rejected', rejection: 'notFound' };
    }

    task.title = request.title;
    task.status = request.status ?? task.status;
    task.priority = request.priority ?? task.priority;
    const update = toStepsUpdate(task, request, randomUUID);
    if (update.type === 'refused') {
      return { type: 'rejected', rejection: 'invalidTitle' };
    }

    task.steps = update.steps.map(({ id, ...step }) => ({ id: id ?? randomUUID(), ...step }));
    task.groups = update.groups;
    return { type: 'saved' };
  }

  async markStepDone(request: MarkStepDoneRequest): Promise<MarkStepDoneResult> {
    this.stepDoneRequests.push(request);
    const task = this.savedTasks.find(savedTask => savedTask.id === request.id);
    if (task === undefined) {
      return { type: 'rejected', rejection: 'notFound' };
    }

    task.steps = markStepDone(task.steps, request.stepId, request.timeSpentSeconds);
    task.status = toStatusAfterSteps(task.steps, task.status);
    return { type: 'markedDone', task: { ...task } };
  }

  async deleteTask(request: TaskIdRequest): Promise<DeleteTaskResult> {
    this.deletedTasks.push(request);
    const index = this.savedTasks.findIndex(task => task.id === request.id);
    if (index === -1) {
      return { type: 'rejected', rejection: 'notFound' };
    }

    this.savedTasks.splice(index, 1);
    return { type: 'deleted' };
  }
}
