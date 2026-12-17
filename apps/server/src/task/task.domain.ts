import type { InboxReviewChange, ReviewTaskRequest } from '@run-my-day/core/inbox-review';
import type {
  CreateTaskRequest,
  Due,
  MarkStepDoneRequest,
  Repeat,
  RestoreProgressRequest,
  SavedTask,
  StepUpdate,
  Task,
  TaskIdRequest,
  TaskPriority,
  TaskStatus,
  UpdateTaskRequest,
} from '@run-my-day/core/task';

import type {
  ActivityLogRepositoryInterface,
  StepEditLogServiceInterface,
} from '../activity-log/activity-log.domain';
import type { SignedInUser } from '../authentication/authentication.domain';
import type { ClockClientInterface } from '../clock/clock.domain';
import type { DatabaseTransaction } from '../database/database.domain';
import type { DayAndTimeRepositoryInterface } from '../day-and-time/day-and-time.domain';
import type { api } from '../api/api.domain';

export interface NewTask extends Pick<
  CreateTaskRequest,
  'title' | 'priority' | 'due' | 'repeat' | 'operationId'
> {
  status: TaskStatus;
  steps: StepUpdate[];
  userId: string;
}

export interface TaskCreation {
  task: Task;
  isNew: boolean;
}

export interface TaskUpdate extends TaskIdRequest {
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  notes: string;
  steps: StepUpdate[];
  due: Due | null;
  repeat: Repeat | null;
  lastCompletedAt: string | null;
}

export interface TaskReviewUpdate extends TaskIdRequest, InboxReviewChange {}

export interface TaskReviewRepositoryInterface {
  saveReview(update: TaskReviewUpdate, userId: string): Promise<void>;
}

export interface TaskRow {
  id: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  notes: string;
  createdAt: Date;
  dueDate: string | null;
  dueTime: string | null;
  repeat: Repeat | null;
  snoozedUntil: Date | null;
  duplicateOfTaskId: string | null;
  lastCompletedAt: Date | null;
}

export type DuplicateOfRow = Pick<Task, 'id' | 'title'> | null;

export interface TaskRepositoryInterface {
  createTask(task: NewTask): Promise<TaskCreation>;
  findTasks(userId: string): Promise<Task[]>;
  findTasksByIds(ids: string[], userId: string): Promise<Task[]>;
  getTask(request: TaskIdRequest, userId: string): Promise<Task>;
  lockTask(request: TaskIdRequest, userId: string): Promise<Task>;
  updateTask(update: TaskUpdate, userId: string): Promise<Task>;
  deleteTask(request: TaskIdRequest, userId: string): Promise<void>;
}

export interface TaskServiceInterface {
  createTask(request: CreateTaskRequest): Promise<Task>;
  findTasks(): Promise<Task[]>;
  getTask(request: TaskIdRequest): Promise<Task>;
  updateTask(request: UpdateTaskRequest): Promise<SavedTask>;
  deleteTask(request: TaskIdRequest): Promise<void>;
}

export interface TaskRecurrenceServiceInterface {
  restartIfRecurring(completed: Task, occurredAt: string): Promise<Task>;
  findRepeatBeforeRemoval(before: Task, request: UpdateTaskRequest): Promise<Task['repeat']>;
}

export interface TaskRecurrenceServiceInput {
  signedInUser: SignedInUser;
  taskRepository: TaskRepositoryInterface;
  activityLogRepository: ActivityLogRepositoryInterface;
  dayAndTimeRepository: DayAndTimeRepositoryInterface;
}

export interface TaskProgressServiceInterface {
  markStepDone(request: MarkStepDoneRequest): Promise<Task>;
  completeTask(request: TaskIdRequest): Promise<Task>;
  restoreProgress(request: RestoreProgressRequest): Promise<Task>;
}

export interface TaskReviewServiceInterface {
  reviewTask(request: ReviewTaskRequest): Promise<Task>;
}

export interface TaskRepositoryInput {
  databaseTransaction: DatabaseTransaction;
}

export interface TaskReviewServiceInput {
  signedInUser: SignedInUser;
  taskRepository: TaskRepositoryInterface;
  taskReviewRepository: TaskReviewRepositoryInterface;
  activityLogRepository: ActivityLogRepositoryInterface;
  clockClient: ClockClientInterface;
}

export interface TaskServiceInput {
  signedInUser: SignedInUser;
  taskRepository: TaskRepositoryInterface;
  activityLogRepository: ActivityLogRepositoryInterface;
  stepEditLogService: StepEditLogServiceInterface;
  taskRecurrenceService: TaskRecurrenceServiceInterface;
  clockClient: ClockClientInterface;
}

export interface TaskControllerInput {
  userTransactionMiddleware: { signedInApi: ReturnType<typeof api.use> };
}
