import type { CommentState } from '@run-my-day/core/activity-log';
import type {
  AddTaskCommentRequest,
  EditTaskCommentRequest,
  TaskComment,
  TaskCommentIdRequest,
  TaskCommentsRequest,
} from '@run-my-day/core/task-comment';

import type { ItemEditLogServiceInterface } from '../activity-log/activity-log.domain';
import type { api } from '../api/api.domain';
import type { SignedInUser } from '../authentication/authentication.domain';
import type { ClockClientInterface } from '../clock/clock.domain';
import type { DatabaseTransaction } from '../database/database.domain';
import type { OpenTaskLockServiceInterface } from '../task/open-task-lock.domain';
import type { TaskRepositoryInterface } from '../task/task.domain';

export interface NewTaskComment extends Omit<AddTaskCommentRequest, 'editEventId'> {
  userId: string;
}

export interface TaskCommentCreation {
  comment: TaskComment;
  isNew: boolean;
}

export interface CommentChangeRecord {
  taskId: string;
  comment: TaskComment;
  editEventId: string | null;
  before: CommentState;
  after: CommentState;
}

export interface TaskCommentRepositoryInterface {
  addComment(comment: NewTaskComment): Promise<TaskCommentCreation>;
  findComments(request: TaskCommentsRequest, userId: string): Promise<TaskComment[]>;
  findComment(request: TaskCommentIdRequest, userId: string): Promise<TaskComment>;
  editComment(request: EditTaskCommentRequest, userId: string): Promise<TaskComment>;
  deleteComment(request: TaskCommentIdRequest, userId: string): Promise<TaskComment>;
}

export interface TaskCommentServiceInterface {
  findComments(request: TaskCommentsRequest): Promise<TaskComment[]>;
  addComment(request: AddTaskCommentRequest): Promise<TaskComment>;
  editComment(request: EditTaskCommentRequest): Promise<TaskComment>;
  deleteComment(request: TaskCommentIdRequest): Promise<void>;
}

export interface TaskCommentRepositoryInput {
  databaseTransaction: DatabaseTransaction;
}

export interface TaskCommentServiceInput {
  signedInUser: SignedInUser;
  taskRepository: TaskRepositoryInterface;
  openTaskLockService: OpenTaskLockServiceInterface;
  taskCommentRepository: TaskCommentRepositoryInterface;
  itemEditLogService: ItemEditLogServiceInterface;
  clockClient: ClockClientInterface;
}

export interface TaskCommentControllerInput {
  userTransactionMiddleware: { signedInApi: ReturnType<typeof api.use> };
}
