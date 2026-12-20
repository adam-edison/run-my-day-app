import {
  toLastProgressEventIds,
  toStatusChangedEvents,
  toTaskEditedEvents,
} from '@run-my-day/core/activity-log';
import {
  applyStepProgress,
  completeAllSteps,
  interruptStep,
  markStepDone,
  isStepDone,
  type InterruptStepRequest,
  isLockedStatus,
  type MarkStepDoneRequest,
  type RestoreProgressRequest,
  type Step,
  type Task,
  type TaskIdRequest,
  type TaskStatus,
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

  async markStepDone({ id, stepId, timeSpentSeconds }: MarkStepDoneRequest): Promise<Task> {
    const before = await this.loadEditableStep(id, stepId);
    const steps = markStepDone(before.steps, stepId, timeSpentSeconds);
    const status = toStatusAfterSteps(steps, before.status);
    return this.saveProgress(before, steps, status);
  }

  async interruptStep({
    id,
    stepId,
    timeSpentSeconds,
    routineId,
    runId,
    routineName,
    completedSteps,
  }: InterruptStepRequest): Promise<Task> {
    const before = await this.loadEditableStep(id, stepId);
    const steps = interruptStep(before.steps, stepId, timeSpentSeconds ?? 0);
    const task = await this.saveProgress(before, steps, before.status);
    const occurredAt = this.readTime();
    const estimateSeconds = before.steps.find(step => step.id === stepId)?.estimateSeconds ?? 0;
    await this.activityLogRepository.addEvents(
      [
        {
          occurredAt,
          itemType: 'step',
          itemId: stepId,
          eventType: 'run',
          changes: {
            runId,
            routineId,
            routineName,
            taskId: id,
            estimateSeconds,
            realSeconds: timeSpentSeconds ?? 0,
            outcome: 'interrupted',
          },
        },
        {
          occurredAt,
          itemType: 'routine',
          itemId: routineId,
          eventType: 'runEnded',
          changes: { runId, routineName, outcome: 'incomplete', completedSteps },
        },
      ],
      this.userId
    );
    return task;
  }

  async completeTask({ id }: TaskIdRequest): Promise<Task> {
    const before = await this.lockCurrentTask(id);
    const steps = completeAllSteps(before.steps);
    const status = toStatusAfterSteps(steps, before.status);
    return this.saveProgress(before, steps, status);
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
      steps: restoredSteps,
      due,
      repeat,
      lastCompletedAt,
    };
    const after = await this.taskRepository.updateTask(update, this.userId);
    const itemIds = [id, ...before.steps.map(step => step.id)];
    const events = await this.activityLogRepository.findItemEvents(itemIds, this.userId);
    const lastEventIds = toLastProgressEventIds(events, restoredSteps);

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

  private async loadEditableStep(id: string, stepId: string): Promise<Task> {
    const task = await this.lockCurrentTask(id);
    const hasStep = task.steps.some(step => step.id === stepId);

    if (!hasStep) {
      throw new StepNotFoundError();
    }

    if (isLockedStatus(task.status)) {
      throw new TaskLockedError();
    }

    if (isStepDone(task.steps, stepId)) {
      throw new StepAlreadyDoneError();
    }

    return task;
  }

  private async saveProgress(before: Task, steps: Step[], status: TaskStatus): Promise<Task> {
    const { id, title, priority, notes, due, repeat } = before;
    const occurredAt = this.readTime();
    const lastCompletedAt = toLastCompletedAt(before, status, occurredAt);
    const update = { id, title, status, priority, notes, steps, due, repeat, lastCompletedAt };
    const after = await this.taskRepository.updateTask(update, this.userId);
    const events = toStatusChangedEvents(before, after, occurredAt);
    await this.activityLogRepository.addEvents(events, this.userId);
    return this.taskRecurrenceService.restartIfRecurring(after, occurredAt);
  }

  private readTime(): string {
    return this.clockClient.now().toISOString();
  }
}
