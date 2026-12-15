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

export interface NewTask extends CreateTaskRequest {
  status: TaskStatus;
  priority: TaskPriority;
  steps: StepUpdate[];
  userId: string;
}

export interface TaskUpdate extends TaskIdRequest {
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  steps: StepUpdate[];
  due: Due | null;
  repeat: Repeat | null;
}

export interface TaskRepositoryInterface {
  createTask(task: NewTask): Promise<Task>;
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
  toCurrentTasks(tasks: Task[]): Promise<Task[]>;
  toCurrentTask(task: Task): Promise<Task>;
}

export interface TaskRecurrenceServiceInput {
  signedInUser: SignedInUser;
  taskRepository: TaskRepositoryInterface;
  activityLogRepository: ActivityLogRepositoryInterface;
  dayAndTimeRepository: DayAndTimeRepositoryInterface;
  clockClient: ClockClientInterface;
}

export interface TaskProgressServiceInterface {
  markStepDone(request: MarkStepDoneRequest): Promise<Task>;
  completeTask(request: TaskIdRequest): Promise<Task>;
  restoreProgress(request: RestoreProgressRequest): Promise<Task>;
}

export interface TaskRepositoryInput {
  databaseTransaction: DatabaseTransaction;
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
