import { toStatusChangedEvents, toTaskEditedEvents } from '@run-my-day/core/activity-log';
import type { DayAndTimeHistory } from '@run-my-day/core/day-and-time';
import { restartRecurringTask, type Task } from '@run-my-day/core/task';

import type { ActivityLogRepositoryInterface } from '../activity-log/activity-log.domain';
import type { DayAndTimeRepositoryInterface } from '../day-and-time/day-and-time.domain';
import type {
  TaskRecurrenceServiceInput,
  TaskRecurrenceServiceInterface,
  TaskRepositoryInterface,
} from './task.domain';
import { DayAndTimeSettingsMissingError } from './task.error';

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

    const [firstVersion, ...laterVersions] = await this.dayAndTimeRepository.findHistory(
      this.userId
    );

    if (firstVersion === undefined) {
      throw new DayAndTimeSettingsMissingError();
    }

    const history: DayAndTimeHistory = [firstVersion, ...laterVersions];
    const restarted = restartRecurringTask(completed, { history, now: occurredAt });
    const after = await this.taskRepository.updateTask(restarted, this.userId);
    const events = [
      ...toStatusChangedEvents(completed, after, occurredAt),
      ...toTaskEditedEvents(completed, after, occurredAt),
    ];
    await this.activityLogRepository.addEvents(events, this.userId);
    return after;
  }
}
