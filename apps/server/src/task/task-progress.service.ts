import {
  toEventsOfRun,
  toRestoredEventIds,
  toStatusChangedEvents,
  toStepsFinishedEvents,
  toTaskEditedEvents,
} from '@run-my-day/core/activity-log';
import {
  applyStepProgress,
  type CompleteTaskRequest,
  isLockedStatus,
  type MarkStepDoneRequest,
  moveToNextDate,
  type NextDateRequest,
  type InterruptStepRequest,
  type RestoreProgressRequest,
  type SetStepReadyRequest,
  type Task,
  toCompletedProgress,
  toCompletionRecord,
  toDoneMoment,
  toRestoredRecord,
  toStepDone,
  toStepInterrupted,
  toStepReady,
} from '@run-my-day/core/task';

import type { ActivityLogRepositoryInterface } from '../activity-log/activity-log.domain';
import type { AppliedChangeServiceInterface } from '../applied-change/applied-change.domain';
import type { ClockClientInterface } from '../clock/clock.domain';
import type {
  TaskProgressServiceInput,
  TaskProgressServiceInterface,
  TaskRecurrenceServiceInterface,
  TaskRepositoryInterface,
} from './task.domain';
import type { ProgressSave, StepSave } from './task-progress.domain';
import { TaskLockedError } from './task.error';
import { toNextDateError, toStepDoneError } from './task-refusal.error';

export class TaskProgressService implements TaskProgressServiceInterface {
  private readonly taskRepository: TaskRepositoryInterface;
  private readonly activityLogRepository: ActivityLogRepositoryInterface;
  private readonly appliedChangeService: AppliedChangeServiceInterface;
  private readonly clockClient: ClockClientInterface;
  private readonly taskRecurrenceService: TaskRecurrenceServiceInterface;
  private readonly userId: string;

  constructor(input: TaskProgressServiceInput) {
    this.userId = input.signedInUser.id;
    this.taskRepository = input.taskRepository;
    this.activityLogRepository = input.activityLogRepository;
    this.appliedChangeService = input.appliedChangeService;
    this.clockClient = input.clockClient;
    this.taskRecurrenceService = input.taskRecurrenceService;
  }

  async markStepDone(request: MarkStepDoneRequest): Promise<Task> {
    const now = this.readTime();
    const occurredAt = toDoneMoment(request, now);
    const before = await this.lockCurrentTask(request.id, occurredAt);
    const result = toStepDone(before, request);
    const { changeId, run } = request;
    const save = { result, changeId, runId: run?.runId, occurredAt };
    const toEvents = request.run === undefined ? toStepsFinishedEvents : toStatusChangedEvents;
    return this.saveStepResult(before, save, toEvents);
  }

  async setStepReady(request: SetStepReadyRequest): Promise<Task> {
    const before = await this.lockCurrentTask(request.id);
    const { changeId, runId } = request;
    const save = { result: toStepReady(before, request), changeId, runId };
    return this.saveStepResult(before, save, toStatusChangedEvents);
  }

  async interruptStep(request: InterruptStepRequest): Promise<Task> {
    const before = await this.lockCurrentTask(request.id);
    const { changeId, runId } = request;
    const save = { result: toStepInterrupted(before, request), changeId, runId };
    return this.saveStepResult(before, save, toStatusChangedEvents);
  }

  async completeTask(request: CompleteTaskRequest): Promise<Task> {
    const before = await this.lockCurrentTask(request.id);
    const change = { ...toCompletedProgress(before, request), changeId: request.changeId };
    return this.saveProgress(before, change, toStepsFinishedEvents);
  }

  async moveToNextDate(request: NextDateRequest): Promise<Task> {
    const before = await this.lockCurrentTask(request.id);
    const result = moveToNextDate(before, request);

    if (result.type === 'refused') {
      throw toNextDateError(result.refusal);
    }

    const occurredAt = this.readTime();
    const after = await this.taskRepository.updateTask(result.task, this.userId);
    const events = [
      ...toStatusChangedEvents(before, after, occurredAt),
      ...toTaskEditedEvents(before, after, occurredAt),
    ];
    await this.activityLogRepository.addEvents(events, this.userId);
    await this.appliedChangeService.recordTaskChange(request.changeId, {
      before,
      after,
      occurredAt,
    });
    return after;
  }

  async restoreProgress(request: RestoreProgressRequest): Promise<Task> {
    const { id, status, steps, due, repeat } = request;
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
      ...toRestoredRecord(before, request),
    };
    const after = await this.taskRepository.updateTask(update, this.userId);
    const itemIds = [id, ...before.steps.map(step => step.id)];
    const events = await this.activityLogRepository.findItemEvents(itemIds, this.userId);
    const lastEventIds = toRestoredEventIds(events, before, after);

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

  private async lockCurrentTask(id: string, now?: string): Promise<Task> {
    const saved = await this.taskRepository.lockTask({ id }, this.userId);
    return this.taskRecurrenceService.toCurrentTask(saved, now);
  }

  private async saveStepResult(
    before: Task,
    { result, changeId, runId, occurredAt }: StepSave,
    toEvents: typeof toStatusChangedEvents
  ): Promise<Task> {
    if (result.type === 'refused') {
      throw toStepDoneError(result.refusal);
    }

    return result.type === 'unchanged'
      ? before
      : this.saveProgress(before, { ...result, changeId, runId, occurredAt }, toEvents);
  }

  private async saveProgress(
    before: Task,
    { steps, status, changeId, runId, occurredAt = this.readTime() }: ProgressSave,
    toEvents: typeof toStatusChangedEvents
  ): Promise<Task> {
    const { id, title, priority, notes, due, repeat } = before;
    const completion = toCompletionRecord(before, status, occurredAt);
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
      ...completion,
    };
    const after = await this.taskRepository.updateTask(update, this.userId);
    const changes = toEvents(before, after, occurredAt);
    const events = toEventsOfRun(changes, runId);
    await this.activityLogRepository.addEvents(events, this.userId);
    const current = await this.taskRecurrenceService.restartIfRecurring(after, occurredAt, runId);
    await this.appliedChangeService.recordTaskChange(changeId, {
      before,
      after: current,
      occurredAt,
    });
    return current;
  }

  private readTime(): string {
    return this.clockClient.now().toISOString();
  }
}
