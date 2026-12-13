import { randomUUID } from 'node:crypto';

import type { DayAndTimeHistory } from '@run-my-day/core/day-and-time';
import {
  completeAllSteps,
  type CreateTaskRequest,
  type CreateTaskResult,
  keepStepProgress,
  markStepDone,
  type MarkStepDoneRequest,
  applyStepProgress,
  restartRecurringTask,
  skipRecurringOccurrence,
  type RestoreProgressRequest,
  type Step,
  type Task,
  type TaskIdRequest,
  toStatusAfterSteps,
  type UpdateTaskRequest,
} from '@run-my-day/core/task';
import type {
  CompleteTaskResult,
  DeleteTaskResult,
  LoadTaskResult,
  MarkStepDoneResult,
  RestoreProgressResult,
  SaveTaskResult,
  SkipOccurrenceResult,
  TaskEditorApiInterface,
} from '@run-my-day/core/task-editor';
import type { TaskApiInterface } from '@run-my-day/core/task-screen';

const notFound = { type: 'rejected', rejection: 'notFound' } as const;

const history: DayAndTimeHistory = [
  {
    effectiveFrom: '2026-01-01T00:00:00.000Z',
    dayStartsAt: '04:00',
    timeZoneMode: 'fixed',
    timeZone: 'America/New_York',
    firstDayOfWeek: 'monday',
  },
];

export class TaskApiFake implements TaskApiInterface, TaskEditorApiInterface {
  readonly listSignals: AbortSignal[] = [];
  readonly createSignals: AbortSignal[] = [];
  readonly loadSignals: AbortSignal[] = [];
  readonly savedRequests: UpdateTaskRequest[] = [];
  readonly stepDoneRequests: MarkStepDoneRequest[] = [];
  readonly completedTasks: TaskIdRequest[] = [];
  readonly skippedTasks: TaskIdRequest[] = [];
  readonly deletedTasks: TaskIdRequest[] = [];
  private readonly savedTasks: Task[];
  private readonly now: string;

  constructor(tasks: readonly Task[] = [], now = '2026-12-18T06:00:00.000Z') {
    this.savedTasks = tasks.map(task => ({ ...task }));
    this.now = now;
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
    const step = { id: randomUUID(), title, estimateSeconds: 300 };
    const steps = [{ ...step, status: 'ready' as const, timeSpentSeconds: null }];
    const task = {
      id: randomUUID(),
      title,
      status: 'ready' as const,
      createdAt,
      steps,
      due: null,
      repeat: null,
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

    const steps = keepStepProgress(task.steps, request.steps);
    task.title = request.title;
    task.due = request.due;
    task.repeat = request.repeat;
    task.steps = steps.map(({ id, ...step }) => ({ id: id ?? randomUUID(), ...step }));
    task.status = toStatusAfterSteps(task.steps, request.status ?? task.status);
    Object.assign(task, restartRecurringTask(task, { history, now: this.now }));
    const editEventId = request.editEventId ?? randomUUID();
    return { type: 'saved', savedTask: { task: { ...task }, editEventId } };
  }

  async markStepDone(request: MarkStepDoneRequest): Promise<MarkStepDoneResult> {
    this.stepDoneRequests.push(request);
    const task = this.changeProgress(request.id, steps =>
      markStepDone(steps, request.stepId, request.timeSpentSeconds)
    );
    return task === null ? notFound : { type: 'markedDone', task };
  }

  async completeTask(request: TaskIdRequest): Promise<CompleteTaskResult> {
    this.completedTasks.push(request);
    const task = this.changeProgress(request.id, completeAllSteps);
    return task === null ? notFound : { type: 'completed', task };
  }

  async skipOccurrence(request: TaskIdRequest): Promise<SkipOccurrenceResult> {
    this.skippedTasks.push(request);
    const task = this.savedTasks.find(savedTask => savedTask.id === request.id);
    if (task === undefined) {
      return notFound;
    }

    const skipped = skipRecurringOccurrence(task, { history, now: this.now });
    if (skipped.type === 'ended') {
      return { type: 'rejected', rejection: 'noLaterOccurrence' };
    }

    Object.assign(task, skipped.task);
    return { type: 'skipped', task: { ...task } };
  }

  async restoreProgress(request: RestoreProgressRequest): Promise<RestoreProgressResult> {
    const task = this.savedTasks.find(savedTask => savedTask.id === request.id);
    if (task === undefined) {
      return notFound;
    }

    task.steps = applyStepProgress(task.steps, request.steps);
    task.status = request.status;
    task.due = request.due;
    task.repeat = request.repeat;
    return { type: 'restored', task: { ...task } };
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

  private changeProgress(id: string, change: (steps: Step[]) => Step[]): Task | null {
    const task = this.savedTasks.find(savedTask => savedTask.id === id);
    if (task === undefined) {
      return null;
    }

    this.saveProgress(task, change(task.steps));
    return { ...task };
  }

  private saveProgress(task: Task, steps: Step[]): void {
    task.steps = steps;
    task.status = toStatusAfterSteps(steps, task.status);
    Object.assign(task, restartRecurringTask(task, { history, now: this.now }));
  }
}
