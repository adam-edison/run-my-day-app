import {
  toLastProgressEventIds,
  toStatusChangedEvents,
  toStepsFinishedEvents,
  toTaskEditedEvents,
} from '@run-my-day/core/activity-log';
import {
  applyStepProgress,
  completeAllSteps,
  markStepDone,
  isStepDone,
  isLockedStatus,
  type MarkStepDoneRequest,
  type RestoreProgressRequest,
  type Task,
  type TaskIdRequest,
  toLastCompletedAt,
  toStatusAfterSteps,
} from '@run-my-day/core/task';

import type { ActivityLogRepositoryInterface } from '../activity-log/activity-log.domain';
import type { ClockClientInterface } from '../clock/clock.domain';
import type {
  TaskProgressServiceInterface,
  TaskRecurrenceServiceInterface,
  TaskRepositoryInterface,
  TaskServiceInput,
} from './task.domain';
import { StepAlreadyDoneError, StepNotFoundError, TaskLockedError } from './task.error';

export class TaskProgressService implements TaskProgressServiceInterface {
  private readonly taskRepository: TaskRepositoryInterface;
  private readonly activityLogRepository: ActivityLogRepositoryInterface;
  private readonly clockClient: ClockClientInterface;
  private readonly taskRecurrenceService: TaskRecurrenceServiceInterface;
  private readonly userId: string;

  constructor(input: TaskServiceInput) {
    this.userId = input.signedInUser.id;
    this.taskRepository = input.taskRepository;
    this.activityLogRepository = input.activityLogRepository;
    this.clockClient = input.clockClient;
    this.taskRecurrenceService = input.taskRecurrenceService;
  }

  async markStepDone(request: MarkStepDoneRequest): Promise<Task> {
    const { id, stepId, isInRun = false } = request;
    const before = await this.lockTaskWithStep(id, stepId);

    if (isLockedStatus(before.status)) {
      throw new TaskLockedError();
    }

    if (isStepDone(before.steps, stepId)) {
      throw new StepAlreadyDoneError();
    }

    const steps = markStepDone(before.steps, before.groups, request);
    const status = toStatusAfterSteps(steps, before.status);
    const toEvents = isInRun ? toStatusChangedEvents : toStepsFinishedEvents;
    return this.saveProgress(before, { steps, status }, toEvents);
  }

  async completeTask({ id }: TaskIdRequest): Promise<Task> {
    const before = await this.lockCurrentTask(id);
    const steps = completeAllSteps(before.steps, before.groups);
    const status = toStatusAfterSteps(steps, before.status);
    return this.saveProgress(before, { steps, status }, toStepsFinishedEvents);
  }

  async restoreProgress(request: RestoreProgressRequest): Promise<Task> {
    const { id, status, steps, due, repeat, lastCompletedAt } = request;
    const before = await this.lockCurrentTask(id);

    if (isLockedStatus(before.status) && status === before.status) {
      throw new TaskLockedError();
    }

    const { title, priority, notes } = before;
    const restoredSteps = applyStepProgress(before.steps, steps);
    const update = {
      id,
      title,
      status,
      priority,
      notes,
      groups: before.groups,
      steps: restoredSteps,
      due,
      repeat,
      lastCompletedAt,
    };
    const after = await this.taskRepository.updateTask(update, this.userId);
    const itemIds = [id, ...before.steps.map(step => step.id)];
    const events = await this.activityLogRepository.findItemEvents(itemIds, this.userId);
    const lastEventIds = toLastProgressEventIds(events, {
      steps: restoredSteps,
      groups: before.groups,
    });

    if (lastEventIds.length === 0) {
      const occurredAt = this.readTime();
      const restoreEvents = [
        ...toStatusChangedEvents(before, after, occurredAt),
        ...toTaskEditedEvents(before, after, occurredAt),
      ];
      await this.activityLogRepository.addEvents(restoreEvents, this.userId);
    }

    for (const eventId of lastEventIds) {
      await this.activityLogRepository.deleteEvent(eventId, this.userId);
    }

    return after;
  }

  private async lockCurrentTask(id: string): Promise<Task> {
    const saved = await this.taskRepository.lockTask({ id }, this.userId);
    return this.taskRecurrenceService.toCurrentTask(saved);
  }

  private async lockTaskWithStep(id: string, stepId: string): Promise<Task> {
    const task = await this.lockCurrentTask(id);
    const hasStep = task.steps.some(step => step.id === stepId);

    if (!hasStep) {
      throw new StepNotFoundError();
    }

    return task;
  }

  private async saveProgress(
    before: Task,
    { steps, status }: Pick<Task, 'steps' | 'status'>,
    toEvents: typeof toStatusChangedEvents
  ): Promise<Task> {
    const { id, title, priority, notes, due, repeat } = before;
    const occurredAt = this.readTime();
    const lastCompletedAt = toLastCompletedAt(before, status, occurredAt);
    const update = {
      id,
      title,
      status,
      priority,
      notes,
      groups: before.groups,
      steps,
      due,
      repeat,
      lastCompletedAt,
    };
    const after = await this.taskRepository.updateTask(update, this.userId);
    const events = toEvents(before, after, occurredAt);
    await this.activityLogRepository.addEvents(events, this.userId);
    return this.taskRecurrenceService.restartIfRecurring(after, occurredAt);
  }

  private readTime(): string {
    return this.clockClient.now().toISOString();
  }
}
