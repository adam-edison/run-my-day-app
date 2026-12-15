import type {
  CreateTaskViewRequest,
  TaskView,
  TaskViewIdRequest,
  UpdateTaskViewRequest,
} from '@run-my-day/core/task-view';

import type { api } from '../api/api.domain';
import type { SignedInUser } from '../authentication/authentication.domain';
import type { DatabaseTransaction } from '../database/database.domain';

export interface NewTaskView extends CreateTaskViewRequest {
  userId: string;
}

export interface TaskViewRepositoryInterface {
  createTaskView(taskView: NewTaskView): Promise<TaskView>;
  findTaskViews(userId: string): Promise<TaskView[]>;
  getTaskView(request: TaskViewIdRequest, userId: string): Promise<TaskView>;
  updateTaskView(update: UpdateTaskViewRequest, userId: string): Promise<TaskView>;
}

export interface TaskViewServiceInterface {
  createTaskView(request: CreateTaskViewRequest): Promise<TaskView>;
  findTaskViews(): Promise<TaskView[]>;
  getTaskView(request: TaskViewIdRequest): Promise<TaskView>;
  updateTaskView(request: UpdateTaskViewRequest): Promise<TaskView>;
}

export interface TaskViewRepositoryInput {
  databaseTransaction: DatabaseTransaction;
}

export interface TaskViewServiceInput {
  signedInUser: SignedInUser;
  taskViewRepository: TaskViewRepositoryInterface;
}

export interface TaskViewControllerInput {
  userTransactionMiddleware: { signedInApi: ReturnType<typeof api.use> };
}
