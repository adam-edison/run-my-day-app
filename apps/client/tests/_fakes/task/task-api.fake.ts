import { randomUUID } from 'node:crypto';

import {
  type CompleteTaskRequest,
  type Completion,
  type CreateTaskInput,
  type CreateTaskResult,
  isStepDone,
  markStepDone,
  moveToNextDate,
  type MarkStepDoneRequest,
  applyStepProgress,
  type RestoreProgressRequest,
  type InterruptStepRequest,
  type SetStepReadyRequest,
  type StepDoneResult,
  type Task,
  type TaskChangeRequest,
  type TaskIdRequest,
  toCompletedProgress,
  toCompletionUndo,
  toStatusAfterSteps,
  toStepInterrupted,
  toStepReady,
  toTaskProgress,
  type UndoCompletionRequest,
  type UpdateTaskRequest,
} from '@run-my-day/core/task';
import type {
  CompleteTaskResult,
  LoadTaskResult,
  MarkStepDoneResult,
  RestoreProgressResult,
  SaveTaskResult,
  InterruptStepResult,
  RunStepApiInterface,
  SetStepReadyResult,
  TaskEditorApiInterface,
} from '@run-my-day/core/task-editor';
import type { MoveToNextDateResult, TaskMenuApiInterface } from '@run-my-day/core/task-menu';
import { toNextDateRequest } from '@run-my-day/core/sync';
import type { TaskApiInterface } from '@run-my-day/core/task-screen';

import { toCreatedTask } from '../../_fixtures/task/created-task';
import { applySave } from './applied-save';
import { history, toSavedProgress } from './saved-progress';

const notFound = { type: 'rejected', rejection: 'notFound' } as const;

export class TaskApiFake
  implements TaskApiInterface, TaskEditorApiInterface, RunStepApiInterface, TaskMenuApiInterface
{
  readonly listSignals: AbortSignal[] = [];
  readonly createSignals: AbortSignal[] = [];
  readonly loadSignals: AbortSignal[] = [];
  readonly savedRequests: UpdateTaskRequest[] = [];
  readonly stepDoneRequests: MarkStepDoneRequest[] = [];
  readonly stepReadyRequests: SetStepReadyRequest[] = [];
  readonly completedTasks: CompleteTaskRequest[] = [];
  protected readonly savedTasks: Task[];
  private readonly taskIdsByOperation = new Map<string, string>();
  private readonly completions = new Map<string, Completion>();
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

  async createTask(input: CreateTaskInput, signal: AbortSignal): Promise<CreateTaskResult> {
    const { operationId } = input;
    this.createSignals.push(signal);
    const firstTaskId = this.taskIdsByOperation.get(operationId ?? '');
    const firstTask = this.savedTasks.find(task => task.id === firstTaskId);

    if (firstTask !== undefined) {
      return { type: 'created', task: { ...firstTask } };
    }

    const task = toCreatedTask(input);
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

    const before = toTaskProgress(task);
    if (applySave(task, request, { history, now: this.now }) === 'endCountBelowCompletions') {
      return { type: 'rejected', rejection: 'endCountBelowCompletions' };
    }

    this.completions.set(request.changeId ?? randomUUID(), { before, after: toTaskProgress(task) });
    const editEventId = request.editEventId ?? randomUUID();
    return { type: 'saved', savedTask: { task: { ...task }, editEventId } };
  }

  async markStepDone(request: MarkStepDoneRequest): Promise<MarkStepDoneResult> {
    this.stepDoneRequests.push(request);
    const saved = this.savedTasks.find(savedTask => savedTask.id === request.id);
    if (saved !== undefined && isStepDone(saved.steps, request.stepId)) {
      return { type: 'rejected', rejection: 'alreadyDone' };
    }

    const task = this.changeProgress(request, before => {
      const steps = markStepDone(before.steps, before.groups, request);
      return { steps, status: toStatusAfterSteps(steps, before.status) };
    });
    return task === null ? notFound : { type: 'markedDone', task };
  }

  async setStepReady(request: SetStepReadyRequest): Promise<SetStepReadyResult> {
    this.stepReadyRequests.push(request);
    const result = this.changeStep(request, before => toStepReady(before, request));
    return result.type === 'rejected' ? result : { type: 'setReady', task: result.task };
  }

  async interruptStep(request: InterruptStepRequest): Promise<InterruptStepResult> {
    const result = this.changeStep(request, before => toStepInterrupted(before, request));
    return result.type === 'rejected' ? result : { type: 'interrupted', task: result.task };
  }

  async completeTask(request: CompleteTaskRequest): Promise<CompleteTaskResult> {
    this.completedTasks.push(request);
    const task = this.changeProgress(request, before => toCompletedProgress(before, request));
    return task === null ? notFound : { type: 'completed', task };
  }

  async moveToNextDate({ id, changeId }: TaskChangeRequest): Promise<MoveToNextDateResult> {
    const task = this.savedTasks.find(savedTask => savedTask.id === id);
    if (task === undefined) {
      return notFound;
    }

    const next = toNextDateRequest(task, { history, now: this.now });
    if (next.type === 'none') {
      return { type: 'rejected', rejection: 'repeatDoesNotFit' };
    }

    const result = moveToNextDate(task, next.request);
    if (result.type === 'refused') {
      return { type: 'rejected', rejection: result.refusal };
    }

    const completion = { before: toTaskProgress(task), after: toTaskProgress(result.task) };
    this.completions.set(changeId ?? randomUUID(), completion);
    Object.assign(task, result.task);
    return { type: 'moved', task: { ...task } };
  }

  async restoreProgress(request: RestoreProgressRequest): Promise<RestoreProgressResult> {
    const task = this.savedTasks.find(savedTask => savedTask.id === request.id);
    if (task === undefined) {
      return notFound;
    }

    const { status, due, repeat, lastCompletedAt, statusBeforeDone } = request;
    const steps = applyStepProgress(task.steps, request.steps);
    Object.assign(task, { status, due, repeat, lastCompletedAt, statusBeforeDone, steps });
    return { type: 'restored', task: { ...task } };
  }

  async undoCompletion(request: UndoCompletionRequest): Promise<RestoreProgressResult> {
    const { id, completionId } = request;
    const task = this.savedTasks.find(savedTask => savedTask.id === id);
    const completion = this.completions.get(completionId);
    if (task === undefined || completion === undefined) {
      return { type: 'rejected', rejection: 'undoOutdated' };
    }

    const result = toCompletionUndo(task, completion);
    if (result.type === 'refused') {
      return { type: 'rejected', rejection: result.refusal };
    }

    Object.assign(task, result.task);
    return { type: 'restored', task: { ...task } };
  }

  private changeStep(request: TaskChangeRequest, apply: (before: Task) => StepDoneResult) {
    const saved = this.savedTasks.find(savedTask => savedTask.id === request.id);
    const result = saved === undefined ? null : apply(saved);

    if (result?.type === 'refused') {
      return { type: 'rejected' as const, rejection: result.refusal };
    }

    const task = this.changeProgress(request, before =>
      result?.type === 'progress' ? result : before
    );
    return task === null ? notFound : { type: 'changed' as const, task };
  }

  private changeProgress(
    { id, changeId = randomUUID() }: TaskChangeRequest,
    change: (before: Task) => Pick<Task, 'steps' | 'status'>
  ): Task | null {
    const task = this.savedTasks.find(savedTask => savedTask.id === id);
    if (task === undefined) {
      return null;
    }

    const before = toTaskProgress(task);
    const progress = change(task);
    Object.assign(task, toSavedProgress(task, progress, this.now));
    this.completions.set(changeId, { before, after: toTaskProgress(task) });
    return { ...task };
  }
}
