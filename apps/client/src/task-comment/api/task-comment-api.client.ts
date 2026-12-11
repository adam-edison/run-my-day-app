import { ORPCError } from '@orpc/client';
import type {
  AddTaskCommentRequest,
  TaskCommentIdRequest,
  TaskCommentRejection,
  TaskCommentsRequest,
  UpdateTaskCommentRequest,
} from '@run-my-day/core/task-comment';
import type {
  AddCommentResult,
  DeleteCommentResult,
  EditCommentResult,
  LoadCommentsResult,
  TaskCommentApiInterface,
} from '@run-my-day/core/task-comment-list';

import type { ServerConnectionInterface } from '../../server-connection/server-connection.domain';
import type { TaskCommentApiClientInput } from '../task-comment.domain';

const REJECTION_BY_CODE: Partial<Record<string, TaskCommentRejection>> = {
  NOT_FOUND: 'notFound',
  UNAUTHORIZED: 'unauthorized',
  FORBIDDEN: 'forbidden',
};

const SAVE_REJECTION_BY_CODE: Partial<Record<string, TaskCommentRejection>> = {
  ...REJECTION_BY_CODE,
  BAD_REQUEST: 'invalidText',
  UNPROCESSABLE_CONTENT: 'invalidText',
};

export class TaskCommentApiClient implements TaskCommentApiInterface {
  private readonly serverConnection: ServerConnectionInterface;

  constructor({ serverConnection }: TaskCommentApiClientInput) {
    this.serverConnection = serverConnection;
  }

  async listComments(
    request: TaskCommentsRequest,
    signal: AbortSignal
  ): Promise<LoadCommentsResult> {
    try {
      const comments = await this.serverConnection.rpc.taskComments.list(request, { signal });
      return { type: 'loaded', comments };
    } catch (error) {
      return this.toRejection(error, REJECTION_BY_CODE);
    }
  }

  async addComment(request: AddTaskCommentRequest, signal: AbortSignal): Promise<AddCommentResult> {
    try {
      const comment = await this.serverConnection.rpc.taskComments.add(request, { signal });
      return { type: 'added', comment };
    } catch (error) {
      return this.toRejection(error, SAVE_REJECTION_BY_CODE);
    }
  }

  async editComment(
    request: UpdateTaskCommentRequest,
    signal: AbortSignal
  ): Promise<EditCommentResult> {
    try {
      const comment = await this.serverConnection.rpc.taskComments.edit(request, { signal });
      return { type: 'edited', comment };
    } catch (error) {
      return this.toRejection(error, SAVE_REJECTION_BY_CODE);
    }
  }

  async deleteComment(
    request: TaskCommentIdRequest,
    signal: AbortSignal
  ): Promise<DeleteCommentResult> {
    try {
      await this.serverConnection.rpc.taskComments.delete(request, { signal });
      return { type: 'deleted' };
    } catch (error) {
      return this.toRejection(error, REJECTION_BY_CODE);
    }
  }

  private toRejection(
    error: unknown,
    rejectionByCode: Partial<Record<string, TaskCommentRejection>>
  ): { type: 'rejected'; rejection: TaskCommentRejection } {
    if (!(error instanceof ORPCError)) {
      throw error;
    }

    const rejection = rejectionByCode[error.code];

    if (rejection === undefined) {
      throw error;
    }

    return { type: 'rejected', rejection };
  }
}
