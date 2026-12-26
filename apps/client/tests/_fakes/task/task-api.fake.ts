import { randomUUID } from 'node:crypto';

import {
  type CompleteTaskRequest,
  type Completion,
  type CreateTaskInput,
  type CreateTaskResult,
  isEndCountBelowCompletions,
  isStepDone,
  keepStepSettings,
  keepStepProgress,
  markStepDone,
  type MarkStepDoneRequest,
  applyStepProgress,
  restartRecurringTask,
  type RestoreProgressRequest,
  type SetStepReadyRequest,
  type Task,
  type TaskChangeRequest,
  type TaskIdRequest,
  toCompletedProgress,
  toCompletionRecord,
  toCompletionUndo,
  toPlacedGroups,
  toStatusAfterSteps,
  toStepReady,
  toTaskProgress,
  toWholeTaskRequest,
  type UpdateTaskRequest,
} from '@run-my-day/core/task';
import type {
  CompleteTaskResult,
  CompletionUndoInput,
  LoadTaskResult,
  MarkStepDoneResult,
  RestoreProgressResult,
  SaveTaskResult,
  SetStepReadyResult,
  TaskEditorApiInterface,
} from '@run-my-day/core/task-editor';
import type { TaskApiInterface } from '@run-my-day/core/task-screen';

import { toCreatedTask } from '../../_fixtures/task/created-task';
import { history, toSavedProgress } from './saved-progress';
import { toSavedRepeat } from './saved-repeat';

const notFound = { type: 'rejected', rejection: 'notFound' } as const;

export class TaskApiFake implements TaskApiInterface, TaskEditorApiInterface {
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

    const save = toWholeTaskRequest(task, request);
    const repeat = toSavedRepeat(task, save);
    if (isEndCountBelowCompletions(repeat)) {
      return { type: 'rejected', rejection: 'endCountBelowCompletions' };
    }

    const requestedStatus = request.status ?? task.status;
    const stepEdits = keepStepSettings(task.steps, save.steps);
    const steps = keepStepProgress(task, stepEdits, requestedStatus);
    task.title = save.title;
    task.priority = save.priority ?? task.priority;
    task.notes = save.notes ?? task.notes;
    task.due = save.due;
    task.groups = toPlacedGroups(save.groups, save.steps);
    task.steps = steps.map(({ id, groupId = null, ...step }) => ({
      id: id ?? randomUUID(),
      groupId,
      ...step,
    }));
    const savedStatus = toStatusAfterSteps(task.steps, requestedStatus);
    Object.assign(task, toCompletionRecord(task, savedStatus, this.now));
    task.status = savedStatus;
    task.repeat = repeat;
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

    const task = this.changeProgress(request, before => {
      const steps = markStepDone(before.steps, before.groups, request);
      return { steps, status: toStatusAfterSteps(steps, before.status) };
    });
    return task === null ? notFound : { type: 'markedDone', task };
  }

  async setStepReady(request: SetStepReadyRequest): Promise<SetStepReadyResult> {
    this.stepReadyRequests.push(request);
    const saved = this.savedTasks.find(savedTask => savedTask.id === request.id);
    const result = saved === undefined ? null : toStepReady(saved, request);

    if (result?.type === 'refused') {
      return { type: 'rejected', rejection: result.refusal };
    }

    const task = this.changeProgress(request, before =>
      result?.type === 'progress' ? result : before
    );
    return task === null ? notFound : { type: 'setReady', task };
  }

  async completeTask(request: CompleteTaskRequest): Promise<CompleteTaskResult> {
    this.completedTasks.push(request);
    const task = this.changeProgress(request, before => toCompletedProgress(before, request));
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
    task.statusBeforeDone = request.statusBeforeDone;
    return { type: 'restored', task: { ...task } };
  }

  async undoCompletion({
    id,
    completionId,
  }: Omit<CompletionUndoInput, 'completion'>): Promise<RestoreProgressResult> {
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
