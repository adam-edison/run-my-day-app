import { randomUUID } from 'node:crypto';

import type {
  CreateTaskRequest,
  CreateTaskResult,
  Task,
  TaskIdRequest,
  UpdateTaskRequest,
} from '@run-my-day/core/task';
import type {
  DeleteTaskResult,
  LoadTaskResult,
  SaveTaskResult,
  TaskEditorApiInterface,
} from '@run-my-day/core/task-editor';
import type { TaskApiInterface } from '@run-my-day/core/task-screen';

export class TaskApiFake implements TaskApiInterface, TaskEditorApiInterface {
  readonly listSignals: AbortSignal[] = [];
  readonly createSignals: AbortSignal[] = [];
  readonly loadSignals: AbortSignal[] = [];
  readonly savedRequests: UpdateTaskRequest[] = [];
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
    const steps = [{ id: randomUUID(), title, estimateSeconds: 300 }];
    const task = { id: randomUUID(), title, createdAt, steps, due: null };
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
    task.due = request.due;
    task.steps = request.steps.map(({ id, ...step }) => ({ id: id ?? randomUUID(), ...step }));
    const editEventId = request.editEventId ?? randomUUID();
    return { type: 'saved', savedTask: { task: { ...task }, editEventId } };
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
