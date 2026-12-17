import {
  toRepeatBeforeRemoval,
  toStatusChangedEvents,
  toTaskEditedEvents,
} from '@run-my-day/core/activity-log';
import type { DayAndTimeHistory } from '@run-my-day/core/day-and-time';
import { restartRecurringTask, type Task, type UpdateTaskRequest } from '@run-my-day/core/task';

import type { ActivityLogRepositoryInterface } from '../activity-log/activity-log.domain';
import type { DayAndTimeRepositoryInterface } from '../day-and-time/day-and-time.domain';
import type {
  TaskRecurrenceServiceInput,
  TaskRecurrenceServiceInterface,
  TaskRepositoryInterface,
} from './task.domain';

export class TaskRecurrenceService implements TaskRecurrenceServiceInterface {
  private readonly taskRepository: TaskRepositoryInterface;
  private readonly activityLogRepository: ActivityLogRepositoryInterface;
  private readonly dayAndTimeRepository: DayAndTimeRepositoryInterface;
  private readonly userId: string;

  constructor(input: TaskRecurrenceServiceInput) {
    this.userId = input.signedInUser.id;
    this.taskRepository = input.taskRepository;
    this.activityLogRepository = input.activityLogRepository;
    this.dayAndTimeRepository = input.dayAndTimeRepository;
  }

  async restartIfRecurring(completed: Task, occurredAt: string): Promise<Task> {
    if (completed.status !== 'done' || completed.repeat === null) {
      return completed;
    }

    const history = await this.findHistory();
    const restarted = restartRecurringTask(completed, { history, now: occurredAt });
    const after = await this.taskRepository.updateTask(restarted, this.userId);
    const events = [
      ...toStatusChangedEvents(completed, after, occurredAt),
      ...toTaskEditedEvents(completed, after, occurredAt),
    ];
    await this.activityLogRepository.addEvents(events, this.userId);
    return after;
  }

  async findRepeatBeforeRemoval(before: Task, request: UpdateTaskRequest): Promise<Task['repeat']> {
    if (request.undoRepeatRemoval !== true || before.repeat !== null) {
      return before.repeat;
    }

    const events = await this.activityLogRepository.findItemEvents([before.id], this.userId);
    return toRepeatBeforeRemoval(events, before.repeat);
  }

  private async findHistory(): Promise<DayAndTimeHistory> {
    const [first, ...later] = await this.dayAndTimeRepository.findHistory(this.userId);

    if (first === undefined) {
      throw new Error(
        'The app stores the day and time settings before a recurring task is completed'
      );
    }

    return [first, ...later];
  }
}
