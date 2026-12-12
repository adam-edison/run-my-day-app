import type {
  CreateTaskRequest,
  MarkStepDoneRequest,
  StepGroup,
  StepUpdate,
  Task,
  TaskIdRequest,
  TaskPriority,
  TaskStatus,
  UpdateTaskRequest,
} from '@run-my-day/core/task';

import type { ActivityLogRepositoryInterface } from '../activity-log/activity-log.domain';
import type { SignedInUser } from '../authentication/authentication.domain';
import type { ClockClientInterface } from '../clock/clock.domain';
import type { DatabaseTransaction } from '../database/database.domain';
import type { IdClientInterface } from '../id/id.domain';
import type { api } from '../api/api.domain';

export interface NewTask extends CreateTaskRequest {
  status: TaskStatus;
  priority: TaskPriority;
  steps: StepUpdate[];
  groups: StepGroup[];
  userId: string;
}

export interface TaskUpdate extends TaskIdRequest {
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  steps: StepUpdate[];
  groups: StepGroup[];
}

export interface TaskRepositoryInterface {
  createTask(task: NewTask): Promise<Task>;
  findTasks(userId: string): Promise<Task[]>;
  getTask(request: TaskIdRequest, userId: string): Promise<Task>;
  updateTask(update: TaskUpdate, userId: string): Promise<Task>;
  deleteTask(request: TaskIdRequest, userId: string): Promise<void>;
}

export interface TaskServiceInterface {
  createTask(request: CreateTaskRequest): Promise<Task>;
  findTasks(): Promise<Task[]>;
  getTask(request: TaskIdRequest): Promise<Task>;
  updateTask(request: UpdateTaskRequest): Promise<Task>;
  markStepDone(request: MarkStepDoneRequest): Promise<Task>;
  deleteTask(request: TaskIdRequest): Promise<void>;
}

export interface StepGroupRepositoryInterface {
  insertGroups(taskId: string, groups: StepGroup[], userId: string): Promise<StepGroup[]>;
  replaceGroups(taskId: string, groups: StepGroup[], userId: string): Promise<StepGroup[]>;
  findGroupsByTask(taskIds: string[], userId: string): Promise<Map<string, StepGroup[]>>;
}

export interface StepGroupRepositoryInput {
  databaseTransaction: DatabaseTransaction;
}

export interface TaskRepositoryInput {
  databaseTransaction: DatabaseTransaction;
  stepGroupRepository: StepGroupRepositoryInterface;
}

export interface TaskServiceInput {
  signedInUser: SignedInUser;
  taskRepository: TaskRepositoryInterface;
  activityLogRepository: ActivityLogRepositoryInterface;
  clockClient: ClockClientInterface;
  idClient: IdClientInterface;
}

export interface TaskControllerInput {
  userTransactionMiddleware: { signedInApi: ReturnType<typeof api.use> };
}
