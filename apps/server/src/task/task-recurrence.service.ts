import {
  toEventsOfRun,
  toStatusChangedEvents,
  toTaskEditedEvents,
} from '@run-my-day/core/activity-log';
import type { DayAndTimeHistory } from '@run-my-day/core/day-and-time';
import { restartRecurringTask, type Task, toCurrentTask } from '@run-my-day/core/task';

import type { ActivityLogRepositoryInterface } from '../activity-log/activity-log.domain';
import type { ClockClientInterface } from '../clock/clock.domain';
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
  private readonly clockClient: ClockClientInterface;
  private readonly userId: string;

  constructor(input: TaskRecurrenceServiceInput) {
    this.userId = input.signedInUser.id;
    this.taskRepository = input.taskRepository;
    this.activityLogRepository = input.activityLogRepository;
    this.dayAndTimeRepository = input.dayAndTimeRepository;
    this.clockClient = input.clockClient;
  }

  async toCurrentTasks(
    tasks: Task[],
    now: string = this.clockClient.now().toISOString()
  ): Promise<Task[]> {
    const [first, ...later] = await this.dayAndTimeRepository.findHistory(this.userId);

    if (first === undefined) {
      return tasks;
    }

    const history: DayAndTimeHistory = [first, ...later];
    return tasks.map(task => toCurrentTask(task, { history, now }));
  }

  async toCurrentTask(task: Task, now?: string): Promise<Task> {
    const [current = task] = await this.toCurrentTasks([task], now);
    return current;
  }

  async restartIfRecurring(completed: Task, occurredAt: string, runId?: string): Promise<Task> {
    if (completed.status !== 'done' || completed.repeat === null) {
      return completed;
    }

    const history = await this.findHistory();
    const restarted = restartRecurringTask(completed, { history, now: occurredAt });
    const after = await this.taskRepository.updateTask(restarted, this.userId);
    const changes = [
      ...toStatusChangedEvents(completed, after, occurredAt),
      ...toTaskEditedEvents(completed, after, occurredAt),
    ];
    const events = toEventsOfRun(changes, runId);
    await this.activityLogRepository.addEvents(events, this.userId);
    return after;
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
