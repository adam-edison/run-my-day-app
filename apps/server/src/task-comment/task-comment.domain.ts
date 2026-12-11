import type {
  AddTaskCommentRequest,
  TaskComment,
  TaskCommentIdRequest,
  TaskCommentsRequest,
  UpdateTaskCommentRequest,
} from '@run-my-day/core/task-comment';

import type { ActivityLogRepositoryInterface } from '../activity-log/activity-log.domain';
import type { api } from '../api/api.domain';
import type { SignedInUser } from '../authentication/authentication.domain';
import type { ClockClientInterface } from '../clock/clock.domain';
import type { DatabaseTransaction } from '../database/database.domain';
import type { TaskRepositoryInterface } from '../task/task.domain';

export interface NewTaskComment extends AddTaskCommentRequest {
  userId: string;
}

export interface TaskCommentRepositoryInterface {
  addComment(comment: NewTaskComment): Promise<TaskComment>;
  findComments(request: TaskCommentsRequest, userId: string): Promise<TaskComment[]>;
  getComment(request: TaskCommentIdRequest, userId: string): Promise<TaskComment>;
  updateComment(update: UpdateTaskCommentRequest, userId: string): Promise<TaskComment>;
  deleteComment(request: TaskCommentIdRequest, userId: string): Promise<TaskComment>;
}

export interface TaskCommentServiceInterface {
  findComments(request: TaskCommentsRequest): Promise<TaskComment[]>;
  addComment(request: AddTaskCommentRequest): Promise<TaskComment>;
  editComment(request: UpdateTaskCommentRequest): Promise<TaskComment>;
  deleteComment(request: TaskCommentIdRequest): Promise<void>;
}

export interface TaskCommentRepositoryInput {
  databaseTransaction: DatabaseTransaction;
}

export interface TaskCommentServiceInput {
  signedInUser: SignedInUser;
  taskRepository: TaskRepositoryInterface;
  taskCommentRepository: TaskCommentRepositoryInterface;
  activityLogRepository: ActivityLogRepositoryInterface;
  clockClient: ClockClientInterface;
}

export interface TaskCommentControllerInput {
  userTransactionMiddleware: { signedInApi: ReturnType<typeof api.use> };
}
