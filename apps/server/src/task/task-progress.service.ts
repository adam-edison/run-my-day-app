import {
  type TaskCompletion,
  toLastCompletion,
  toStatusChangedEvents,
} from '@run-my-day/core/activity-log';
import {
  applyStepProgress,
  completeAllSteps,
  markStepDone,
  type MarkStepDoneRequest,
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
} from '@run-my-day/core/task';

import type { ActivityLogRepositoryInterface } from '../activity-log/activity-log.domain';
import type { ClockClientInterface } from '../clock/clock.domain';
import type {
  TaskProgressServiceInterface,
  TaskRepositoryInterface,
  TaskServiceInput,
} from './task.domain';
import { StepNotFoundError } from './task.error';

export class TaskProgressService implements TaskProgressServiceInterface {
  private readonly taskRepository: TaskRepositoryInterface;
  private readonly activityLogRepository: ActivityLogRepositoryInterface;
  private readonly clockClient: ClockClientInterface;
  private readonly userId: string;

  constructor(input: TaskServiceInput) {
    this.userId = input.signedInUser.id;
    this.taskRepository = input.taskRepository;
    this.activityLogRepository = input.activityLogRepository;
    this.clockClient = input.clockClient;
  }

  async markStepDone({ id, stepId, timeSpentSeconds }: MarkStepDoneRequest): Promise<Task> {
    const before = await this.lockTaskWithStep(id, stepId);

    const steps = markStepDone(before.steps, stepId, timeSpentSeconds);
    const status = toStatusAfterSteps(steps, before.status);
    return this.saveProgress(before, steps, status);
  }

  async completeTask({ id }: TaskIdRequest): Promise<Task> {
    const before = await this.taskRepository.lockTask({ id }, this.userId);
    const steps = completeAllSteps(before.steps);
    const status = toStatusAfterSteps(steps, before.status);
    return this.saveProgress(before, steps, status);
  }

  async reopenStep({ id, stepId }: StepIdRequest): Promise<Task> {
    const before = await this.lockTaskWithStep(id, stepId);

    const steps = reopenSteps(before.steps, [stepId]);
    const completion = await this.readLastCompletion(before);
    const status = toStatusAfterReopen(steps, before.status, completion.statusBeforeDone);
    return this.saveProgress(before, steps, status);
  }

  async reopenTask({ id, status }: ReopenTaskRequest): Promise<Task> {
    const before = await this.taskRepository.lockTask({ id }, this.userId);
    const completion = await this.readLastCompletion(before);
    const isDone = before.status === 'done';
    const steps = isDone ? reopenSteps(before.steps, completion.stepIds) : before.steps;
    const nextStatus = toStatusAfterSteps(steps, status);
    return this.saveProgress(before, steps, nextStatus);
  }

  async restoreProgress({ id, status, steps }: RestoreProgressRequest): Promise<Task> {
    const before = await this.taskRepository.lockTask({ id }, this.userId);
    const restoredSteps = applyStepProgress(before.steps, steps);
    return this.saveProgress(before, restoredSteps, status);
  }

  private async lockTaskWithStep(id: string, stepId: string): Promise<Task> {
    const task = await this.taskRepository.lockTask({ id }, this.userId);
    const hasStep = task.steps.some(step => step.id === stepId);

    if (!hasStep) {
      throw new StepNotFoundError();
    }

    return task;
  }

  private async readLastCompletion(task: Task): Promise<TaskCompletion> {
    const itemIds = [task.id, ...task.steps.map(step => step.id)];
    const events = await this.activityLogRepository.findItemEvents(itemIds, this.userId);
    return toLastCompletion(events, task.id);
  }

  private async saveProgress(before: Task, steps: Step[], status: TaskStatus): Promise<Task> {
    const { id, title, due } = before;
    const after = await this.taskRepository.updateTask(
      { id, title, status, steps, due },
      this.userId
    );
    const occurredAt = this.readTime();
    const events = toStatusChangedEvents(before, after, occurredAt);
    await this.activityLogRepository.addEvents(events, this.userId);
    return after;
  }

  private readTime(): string {
    return this.clockClient.now().toISOString();
  }
}
