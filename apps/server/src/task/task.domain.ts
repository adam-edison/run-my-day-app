import type { CreateTaskRequest, Task } from '@run-my-day/core/task';

import type { SignedInUser } from '../authentication/authentication.domain';
import type { DatabaseTransaction } from '../database/database.domain';
import type { api } from '../api/api.domain';

export interface NewTask extends CreateTaskRequest {
  userId: string;
}

export interface TaskRepositoryInterface {
  createTask(task: NewTask): Promise<Task>;
  findTasks(userId: string): Promise<Task[]>;
}

export interface TaskServiceInterface {
  createTask(request: CreateTaskRequest): Promise<Task>;
  findTasks(): Promise<Task[]>;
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
