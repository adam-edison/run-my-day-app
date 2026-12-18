import { randomUUID } from 'node:crypto';

import type { DayAndTimeHistory } from '@run-my-day/core/day-and-time';
import {
  completeAllSteps,
  type CreateTaskInput,
  type CreateTaskResult,
  isStepDone,
  keepStepSettings,
  keepStepProgress,
  markStepDone,
  type MarkStepDoneRequest,
  applyStepProgress,
  restartRecurringTask,
  type RestoreProgressRequest,
  type Step,
  type Task,
  type TaskIdRequest,
  toLastCompletedAt,
  toStatusAfterSteps,
  type UpdateTaskRequest,
} from '@run-my-day/core/task';
import type {
  CompleteTaskResult,
  LoadTaskResult,
  MarkStepDoneResult,
  RestoreProgressResult,
  SaveTaskResult,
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
  private readonly savedTasks: Task[];
  private readonly taskIdsByOperation = new Map<string, string>();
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

  async createTask(
    {
      title,
      status = 'ready',
      priority = 'none',
      due = null,
      repeat = null,
      operationId,
    }: CreateTaskInput,
    signal: AbortSignal
  ): Promise<CreateTaskResult> {
    this.createSignals.push(signal);
    const firstTaskId = this.taskIdsByOperation.get(operationId ?? '');
    const firstTask = this.savedTasks.find(task => task.id === firstTaskId);

    if (firstTask !== undefined) {
      return { type: 'created', task: { ...firstTask } };
    }

    const createdAt = new Date().toISOString();
    const step = {
      id: randomUUID(),
      title,
      estimateSeconds: 300,
      loopCount: 1,
      waitForDone: false,
    };
    const steps = [{ ...step, status: 'ready' as const, timeSpentSeconds: null }];
    const task = {
      id: randomUUID(),
      title,
      status,
      priority,
      notes: '',
      createdAt,
      steps,
      due,
      repeat,
      lastCompletedAt: null,
    };
    this.savedTasks.push(task);

    if (operationId !== undefined) {
      this.taskIdsByOperation.set(operationId, task.id);
    }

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

    const requestedStatus = request.status ?? task.status;
    const stepEdits = keepStepSettings(task.steps, request.steps);
    const steps = keepStepProgress(task, stepEdits, requestedStatus);
    task.title = request.title;
    task.priority = request.priority ?? task.priority;
    task.notes = request.notes ?? task.notes;
    task.due = request.due;
    task.steps = steps.map(({ id, ...step }) => ({ id: id ?? randomUUID(), ...step }));
    const savedStatus = toStatusAfterSteps(task.steps, requestedStatus);
    task.lastCompletedAt = toLastCompletedAt(task, savedStatus, this.now);
    task.status = savedStatus;
    task.repeat = request.due === null ? null : request.repeat;
    Object.assign(task, restartRecurringTask(task, { history, now: this.now }));
    const editEventId = request.editEventId ?? randomUUID();
    return { type: 'saved', savedTask: { task: { ...task }, editEventId } };
  }

  async markStepDone(request: MarkStepDoneRequest): Promise<MarkStepDoneResult> {
    this.stepDoneRequests.push(request);
    const saved = this.savedTasks.find(savedTask => savedTask.id === request.id);
    if (saved !== undefined && isStepDone(saved.steps, request.stepId)) {
      return { type: 'rejected', rejection: 'alreadyDone' };
    }

    const task = this.changeProgress(request.id, steps =>
      markStepDone(steps, request.stepId, request.timeSpentSeconds)
    );
    return task === null ? notFound : { type: 'markedDone', task };
  }

  async interruptStep(request: MarkStepDoneRequest) {
    const saved = this.savedTasks.find(savedTask => savedTask.id === request.id);
    if (saved === undefined) {
      return notFound;
    }
    if (isStepDone(saved.steps, request.stepId)) {
      return { type: 'rejected' as const, rejection: 'alreadyDone' as const };
    }
    saved.steps = saved.steps.map(step => {
      if (step.id !== request.stepId) {
        return step;
      }
      const elapsed = (step.timeSpentSeconds ?? 0) + Math.max(0, request.timeSpentSeconds ?? 0);
      return { ...step, status: 'interrupted' as const, timeSpentSeconds: elapsed };
    });
    return { type: 'interrupted' as const, task: { ...saved } };
  }

  async completeTask(request: TaskIdRequest): Promise<CompleteTaskResult> {
    this.completedTasks.push(request);
    const task = this.changeProgress(request.id, completeAllSteps);
    return task === null ? notFound : { type: 'completed', task };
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
    task.lastCompletedAt = request.lastCompletedAt;
    return { type: 'restored', task: { ...task } };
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
    const savedStatus = toStatusAfterSteps(steps, task.status);
    task.lastCompletedAt = toLastCompletedAt(task, savedStatus, this.now);
    task.status = savedStatus;
    Object.assign(task, restartRecurringTask(task, { history, now: this.now }));
  }
}
