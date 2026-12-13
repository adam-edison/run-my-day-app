import { toStatusChangedEvents, toTaskEditedEvents } from '@run-my-day/core/activity-log';
import type { DayAndTimeHistory } from '@run-my-day/core/day-and-time';
import {
  restartRecurringTask,
  skipRecurringOccurrence,
  type Task,
  type TaskIdRequest,
} from '@run-my-day/core/task';

import type { ActivityLogRepositoryInterface } from '../activity-log/activity-log.domain';
import type { ClockClientInterface } from '../clock/clock.domain';
import type { DayAndTimeRepositoryInterface } from '../day-and-time/day-and-time.domain';
import type {
  TaskRecurrenceServiceInput,
  TaskRecurrenceServiceInterface,
  TaskRepositoryInterface,
} from './task.domain';
import { DayAndTimeSettingsMissingError, NoLaterOccurrenceError } from './task.error';

export class TaskRecurrenceService implements TaskRecurrenceServiceInterface {
  private readonly taskRepository: TaskRepositoryInterface;
  private readonly activityLogRepository: ActivityLogRepositoryInterface;
  private readonly dayAndTimeRepository: DayAndTimeRepositoryInterface;
  private readonly clockClient: ClockClientInterface;
  private readonly userId: string;

  constructor(input: TaskRecurrenceServiceInput) {
    this.userId = input.signedInUser.id;
    this.taskRepository = input.taskRepository;
    this.activityLogRepository = input.activityLogRepository;
    this.dayAndTimeRepository = input.dayAndTimeRepository;
    this.clockClient = input.clockClient;
  }

  async restartIfRecurring(completed: Task, occurredAt: string): Promise<Task> {
    if (completed.status !== 'done' || completed.repeat === null) {
      return completed;
    }

    const history = await this.findHistory();
    const restarted = restartRecurringTask(completed, { history, now: occurredAt });
    return this.saveMovedTask(completed, restarted, occurredAt);
  }

  async skipOccurrence(request: TaskIdRequest): Promise<Task> {
    const before = await this.taskRepository.lockTask(request, this.userId);
    const occurredAt = this.clockClient.now().toISOString();
    const history = await this.findHistory();
    const skipped = skipRecurringOccurrence(before, { history, now: occurredAt });

    if (skipped.type === 'ended') {
      throw new NoLaterOccurrenceError();
    }

    return this.saveMovedTask(before, skipped.task, occurredAt);
  }

  private async findHistory(): Promise<DayAndTimeHistory> {
    const [firstVersion, ...laterVersions] = await this.dayAndTimeRepository.findHistory(
      this.userId
    );

    if (firstVersion === undefined) {
      throw new DayAndTimeSettingsMissingError();
    }

    return [firstVersion, ...laterVersions];
  }

  private async saveMovedTask(before: Task, moved: Task, occurredAt: string): Promise<Task> {
    const after = await this.taskRepository.updateTask(moved, this.userId);
    const events = [
      ...toStatusChangedEvents(before, after, occurredAt),
      ...toTaskEditedEvents(before, after, occurredAt),
    ];
    await this.activityLogRepository.addEvents(events, this.userId);
    return after;
  }
}
