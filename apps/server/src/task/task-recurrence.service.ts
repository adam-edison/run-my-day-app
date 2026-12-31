import {
  type NewActivityEvent,
  toExtraCompletionEvents,
  toStatusChangedEvents,
  toTaskEditedEvents,
} from '@run-my-day/core/activity-log';
import type { DayAndTimeHistory } from '@run-my-day/core/day-and-time';
import {
  type CompletedTask,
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

  async toCurrentTasks(tasks: Task[]): Promise<Task[]> {
    const [first, ...later] = await this.dayAndTimeRepository.findHistory(this.userId);

    if (first === undefined) {
      return tasks;
    }

    const history: DayAndTimeHistory = [first, ...later];
    const now = this.clockClient.now().toISOString();
    return tasks.map(task => toCurrentTask(task, { history, now }));
  }

  async toCurrentTask(task: Task): Promise<Task> {
    const [current = task] = await this.toCurrentTasks([task]);
    return current;
  }

  async recordProgress(
    { before, after, events, isExtra }: RecordedProgress,
    occurredAt: string
  ): Promise<Task> {
    const isCompletion = before.status !== 'done' && after.status === 'done';
    const isRestarting = after.repeat !== null || after.extraCompletions === true || isExtra;

    if (!isCompletion || !isRestarting) {
      await this.activityLogRepository.addEvents(events, this.userId);
      return after;
    }

    const history = await this.findHistory();
    const moment = { history, now: occurredAt };
    const completion: CompletedTask = { before, completed: after, isExtra };
    const update = restartCompletedTask(completion, moment);
    const restarted = await this.taskRepository.updateTask(update, this.userId);
    const change = { completed: after, restarted };
    const allEvents = isExtraCompletion(completion, moment)
      ? toExtraCompletionEvents(events, change, occurredAt)
      : [...events, ...toRestartEvents(change, occurredAt)];
    await this.activityLogRepository.addEvents(allEvents, this.userId);
    return restarted;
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

function toRestartEvents(
  { completed, restarted }: { completed: Task; restarted: Task },
  occurredAt: string
): NewActivityEvent[] {
  return [
    ...toStatusChangedEvents(completed, restarted, occurredAt),
    ...toTaskEditedEvents(completed, restarted, occurredAt),
  ];
}
