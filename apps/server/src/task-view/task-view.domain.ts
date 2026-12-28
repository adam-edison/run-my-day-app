import type {
  CreateTaskViewRequest,
  ManualOrderRequest,
  RenameTaskViewRequest,
  TaskView,
  TaskViewIdRequest,
  UpdateTaskViewRequest,
} from '@run-my-day/core/task-view';

import type { api } from '../api/api.domain';
import type { SignedInUser } from '../authentication/authentication.domain';
import type { LabelServiceInterface } from '../label/label.domain';
import type { DatabaseTransaction } from '../database/database.domain';

export interface NewTaskView extends CreateTaskViewRequest {
  userId: string;
}

export type TaskViewChange = Partial<Omit<TaskView, 'id' | 'createdAt'>>;

export interface TaskViewRepositoryInterface {
  createTaskView(taskView: NewTaskView): Promise<TaskView>;
  findTaskViews(userId: string): Promise<TaskView[]>;
  getTaskView(request: TaskViewIdRequest, userId: string): Promise<TaskView>;
  updateTaskView(update: UpdateTaskViewRequest, userId: string): Promise<TaskView>;
  renameTaskView(rename: RenameTaskViewRequest, userId: string): Promise<TaskView>;
  deleteTaskView(request: TaskViewIdRequest, userId: string): Promise<void>;
  saveManualOrder(request: ManualOrderRequest, userId: string): Promise<TaskView>;
  addToManualOrder(request: ManualOrderRequest, userId: string): Promise<TaskView>;
}

export interface TaskViewServiceInterface {
  createTaskView(request: CreateTaskViewRequest): Promise<TaskView>;
  findTaskViews(): Promise<TaskView[]>;
  getTaskView(request: TaskViewIdRequest): Promise<TaskView>;
  updateTaskView(request: UpdateTaskViewRequest): Promise<TaskView>;
  renameTaskView(request: RenameTaskViewRequest): Promise<TaskView>;
  deleteTaskView(request: TaskViewIdRequest): Promise<void>;
  saveManualOrder(request: ManualOrderRequest): Promise<TaskView>;
  addToManualOrder(request: ManualOrderRequest): Promise<TaskView>;
}

export interface TaskViewRepositoryInput {
  databaseTransaction: DatabaseTransaction;
}

export interface TaskViewServiceInput {
  signedInUser: SignedInUser;
  taskViewRepository: TaskViewRepositoryInterface;
  labelService: LabelServiceInterface;
}

export interface TaskViewControllerInput {
  userTransactionMiddleware: { signedInApi: ReturnType<typeof api.use> };
}
