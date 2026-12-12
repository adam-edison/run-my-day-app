import { randomUUID } from 'node:crypto';

import {
  completeAllSteps,
  type CreateTaskRequest,
  type CreateTaskResult,
  keepStepProgress,
  markStepDone,
  type MarkStepDoneRequest,
  applyStepProgress,
  type ReopenTaskRequest,
  reopenSteps,
  type RestoreProgressRequest,
  type Step,
  type StepIdRequest,
  type Task,
  type TaskIdRequest,
  type TaskStatus,
  toStatusAfterReopen,
  toStatusAfterSteps,
  type UpdateTaskRequest,
} from '@run-my-day/core/task';
import type {
  CompleteTaskResult,
  DeleteTaskResult,
  LoadTaskResult,
  MarkStepDoneResult,
  ReopenStepResult,
  ReopenTaskResult,
  RestoreProgressResult,
  SaveTaskResult,
  TaskEditorApiInterface,
} from '@run-my-day/core/task-editor';
import type { TaskApiInterface } from '@run-my-day/core/task-screen';

const notFound = { type: 'rejected', rejection: 'notFound' } as const;

export class TaskApiFake implements TaskApiInterface, TaskEditorApiInterface {
  readonly listSignals: AbortSignal[] = [];
  readonly createSignals: AbortSignal[] = [];
  readonly loadSignals: AbortSignal[] = [];
  readonly savedRequests: UpdateTaskRequest[] = [];
  readonly stepDoneRequests: MarkStepDoneRequest[] = [];
  readonly completedTasks: TaskIdRequest[] = [];
  readonly deletedTasks: TaskIdRequest[] = [];
  private readonly savedTasks: Task[];
  private readonly completions = new Map<string, { statusBefore: TaskStatus; stepIds: string[] }>();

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
    const step = { id: randomUUID(), title, estimateSeconds: 300 };
    const steps = [{ ...step, status: 'ready' as const, timeSpentSeconds: null }];
    const task = { id: randomUUID(), title, status: 'ready' as const, createdAt, steps, due: null };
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
    task.steps = steps.map(({ id, ...step }) => ({ id: id ?? randomUUID(), ...step }));
    task.status = toStatusAfterSteps(task.steps, request.status ?? task.status);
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

  async reopenStep(request: StepIdRequest): Promise<ReopenStepResult> {
    const task = this.savedTasks.find(savedTask => savedTask.id === request.id);
    if (task === undefined) {
      return { type: 'rejected', rejection: 'notFound' };
    }

    const statusBefore = this.completions.get(task.id)?.statusBefore ?? 'ready';
    task.steps = reopenSteps(task.steps, [request.stepId]);
    task.status = toStatusAfterReopen(task.steps, task.status, statusBefore);
    return { type: 'reopened', task: { ...task } };
  }

  async reopenTask(request: ReopenTaskRequest): Promise<ReopenTaskResult> {
    const task = this.savedTasks.find(savedTask => savedTask.id === request.id);
    if (task === undefined) {
      return notFound;
    }

    const stepIds = task.status === 'done' ? (this.completions.get(task.id)?.stepIds ?? []) : [];
    task.steps = reopenSteps(task.steps, stepIds);
    task.status = toStatusAfterSteps(task.steps, request.status);
    return { type: 'taskReopened', task: { ...task } };
  }

  async restoreProgress(request: RestoreProgressRequest): Promise<RestoreProgressResult> {
    const task = this.savedTasks.find(savedTask => savedTask.id === request.id);
    if (task === undefined) {
      return notFound;
    }

    task.steps = applyStepProgress(task.steps, request.steps);
    task.status = request.status;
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
    const statusBefore = task.status;
    const newlyDone = steps.filter((step, index) => step.status !== task.steps[index]?.status);
    task.steps = steps;
    task.status = toStatusAfterSteps(steps, statusBefore);

    if (statusBefore !== 'done' && task.status === 'done') {
      const stepIds = newlyDone.map(step => step.id);
      this.completions.set(task.id, { statusBefore, stepIds });
    }
  }
}
