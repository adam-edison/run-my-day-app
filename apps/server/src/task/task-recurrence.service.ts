import {
  type NewActivityEvent,
  toEventsOfRun,
  toExtraCompletionEvents,
  toStatusChangedEvents,
  toTaskEditedEvents,
} from '@run-my-day/core/activity-log';
import type { DayAndTimeHistory } from '@run-my-day/core/day-and-time';
import {
  type CompletedTask,
  isCompleted,
  isExtraCompletion,
  restartCompletedTask,
  type Task,
  toCurrentTask,
} from '@run-my-day/core/task';

import type { ActivityLogRepositoryInterface } from '../activity-log/activity-log.domain';
import type { ClockClientInterface } from '../clock/clock.domain';
import type { DayAndTimeRepositoryInterface } from '../day-and-time/day-and-time.domain';
import type { TaskRepositoryInterface } from './task.domain';
import type {
  RecordedProgress,
  TaskRecurrenceServiceInput,
  TaskRecurrenceServiceInterface,
} from './task-recurrence.domain';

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

  async recordProgress(
    { before, after, events, isExtra, runId }: RecordedProgress,
    occurredAt: string
  ): Promise<Task> {
    const completion: CompletedTask = { before, completed: after, isExtra };
    const history = await this.dayAndTimeRepository.findHistory(this.userId);
    const moment = { history, now: occurredAt };
    const isExtraCompleted = isExtraCompletion(completion, moment);
    const isRepeatCompleted = isCompleted(completion) && after.repeat !== null;

    if (!isExtraCompleted && !isRepeatCompleted) {
      const eventsOfRun = toEventsOfRun(events, runId);
      await this.activityLogRepository.addEvents(eventsOfRun, this.userId);
      return after;
    }

    if (!isExtraCompleted && history.length === 0) {
      throw new Error(
        'The app stores the day and time settings before a recurring task is completed'
      );
    }

    const update = restartCompletedTask(completion, moment);
    const restarted = await this.taskRepository.updateTask(update, this.userId);
    const change = { completed: after, restarted };
    const allEvents = isExtraCompleted
      ? toExtraCompletionEvents(events, change, occurredAt)
      : [...events, ...toRestartEvents(change, occurredAt)];
    const eventsOfRun = toEventsOfRun(allEvents, runId);
    await this.activityLogRepository.addEvents(eventsOfRun, this.userId);
    return restarted;
  }
}

function toRestartEvents(
  { completed, restarted }: { completed: Task; restarted: Task },
  occurredAt: string
): NewActivityEvent[] {
  return [
    ...toStatusChangedEvents(completed, restarted, occurredAt),
    ...toTaskEditedEvents(completed, restarted, occurredAt),
  ];
}
