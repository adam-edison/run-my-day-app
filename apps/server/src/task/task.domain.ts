import type {
  CreateTaskRequest,
  StepRequest,
  Task,
  TaskIdRequest,
  UpdateTaskRequest,
} from '@run-my-day/core/task';

import type { SignedInUser } from '../authentication/authentication.domain';
import type { DatabaseTransaction } from '../database/database.domain';
import type { api } from '../api/api.domain';

export interface NewTask extends CreateTaskRequest {
  steps: StepRequest[];
  userId: string;
}

export interface TaskRow {
  id: string;
  title: string;
  createdAt: Date;
}

export interface TaskRepositoryInterface {
  createTask(task: NewTask): Promise<Task>;
  findTasks(userId: string): Promise<Task[]>;
  getTask(request: TaskIdRequest, userId: string): Promise<Task>;
  updateTask(request: UpdateTaskRequest, userId: string): Promise<Task>;
  deleteTask(request: TaskIdRequest, userId: string): Promise<void>;
}

export interface TaskServiceInterface {
  createTask(request: CreateTaskRequest): Promise<Task>;
  findTasks(): Promise<Task[]>;
  getTask(request: TaskIdRequest): Promise<Task>;
  updateTask(request: UpdateTaskRequest): Promise<Task>;
  deleteTask(request: TaskIdRequest): Promise<void>;
}

export interface TaskRepositoryInput {
  databaseTransaction: DatabaseTransaction;
}

export interface TaskServiceInput {
  signedInUser: SignedInUser;
  taskRepository: TaskRepositoryInterface;
}

export interface TaskControllerInput {
  userTransactionMiddleware: { signedInApi: ReturnType<typeof api.use> };
}
