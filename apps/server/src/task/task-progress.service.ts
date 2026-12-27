import {
  toRestoredEventIds,
  toStatusChangedEvents,
  toStepsFinishedEvents,
  toTaskEditedEvents,
} from '@run-my-day/core/activity-log';
import {
  applyStepProgress,
  type CompleteTaskRequest,
  endBeforeDueMessage,
  isLockedStatus,
  type MarkStepDoneRequest,
  moveToNextDate,
  type NextDateRequest,
  type NextDateRefusal,
  type RestoreProgressRequest,
  type SetStepReadyRequest,
  type Task,
  type TaskChangeRequest,
  toCompletedProgress,
  toCompletionRecord,
  toRestoredRecord,
  type StepDoneRefusal,
  toStepDone,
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
import {
  InvalidTaskSaveError,
  StepAlreadyDoneError,
  StepNotFoundError,
  TaskLockedError,
} from './task.error';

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
    const before = await this.lockCurrentTask(request.id);
    const result = toStepDone(before, request);

    if (result.type === 'refused') {
      throw toStepDoneError(result.refusal);
    }

    if (result.type === 'unchanged') {
      return before;
    }

    const toEvents = request.run === undefined ? toStepsFinishedEvents : toStatusChangedEvents;
    return this.saveProgress(before, { ...result, changeId: request.changeId }, toEvents);
  }

  async setStepReady(request: SetStepReadyRequest): Promise<Task> {
    const before = await this.lockCurrentTask(request.id);
    const result = toStepReady(before, request);

    if (result.type === 'refused') {
      throw toStepDoneError(result.refusal);
    }

    if (result.type === 'unchanged') {
      return before;
    }

    const change = { ...result, changeId: request.changeId };
    return this.saveProgress(before, change, toStatusChangedEvents);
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

  private async lockCurrentTask(id: string): Promise<Task> {
    const saved = await this.taskRepository.lockTask({ id }, this.userId);
    return this.taskRecurrenceService.toCurrentTask(saved);
  }

  private async saveProgress(
    before: Task,
    {
      steps,
      status,
      changeId,
    }: Pick<Task, 'steps' | 'status'> & Pick<TaskChangeRequest, 'changeId'>,
    toEvents: typeof toStatusChangedEvents
  ): Promise<Task> {
    const { id, title, priority, notes, due, repeat } = before;
    const occurredAt = this.readTime();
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
    const events = toEvents(before, after, occurredAt);
    await this.activityLogRepository.addEvents(events, this.userId);
    const current = await this.taskRecurrenceService.restartIfRecurring(after, occurredAt);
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

function toNextDateError(refusal: NextDateRefusal): Error {
  if (refusal === 'taskLocked') {
    return new TaskLockedError();
  }

  return new InvalidTaskSaveError([{ message: endBeforeDueMessage, path: ['due', 'date'] }]);
}

function toStepDoneError(refusal: StepDoneRefusal): Error {
  if (refusal === 'notFound') {
    return new StepNotFoundError();
  }

  return refusal === 'taskLocked' ? new TaskLockedError() : new StepAlreadyDoneError();
}
