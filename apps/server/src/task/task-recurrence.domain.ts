import type { NewActivityEvent } from '@run-my-day/core/activity-log';
import type { CompletedTask, Task } from '@run-my-day/core/task';

import type { ActivityLogRepositoryInterface } from '../activity-log/activity-log.domain';
import type { SignedInUser } from '../authentication/authentication.domain';
import type { ClockClientInterface } from '../clock/clock.domain';
import type { DayAndTimeRepositoryInterface } from '../day-and-time/day-and-time.domain';
import type { TaskRepositoryInterface } from './task.domain';

export interface RecordedProgress extends Pick<CompletedTask, 'isExtra'> {
  before: Task;
  after: Task;
  events: NewActivityEvent[];
  runId?: string | undefined;
}

export interface TaskRecurrenceServiceInterface {
  recordProgress(progress: RecordedProgress, occurredAt: string): Promise<Task>;
  toCurrentTasks(tasks: Task[], now?: string): Promise<Task[]>;
  toCurrentTask(task: Task, now?: string): Promise<Task>;
}

export interface TaskRecurrenceServiceInput {
  signedInUser: SignedInUser;
  taskRepository: TaskRepositoryInterface;
  activityLogRepository: ActivityLogRepositoryInterface;
  dayAndTimeRepository: DayAndTimeRepositoryInterface;
  clockClient: ClockClientInterface;
}
