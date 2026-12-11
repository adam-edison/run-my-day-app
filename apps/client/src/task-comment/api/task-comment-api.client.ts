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
  BAD_REQUEST: 'invalidText',
  UNPROCESSABLE_CONTENT: 'invalidText',
  NOT_FOUND: 'notFound',
  UNAUTHORIZED: 'unauthorized',
  FORBIDDEN: 'forbidden',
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
      return this.toRejection(error);
    }
  }

  async addComment(request: AddTaskCommentRequest, signal: AbortSignal): Promise<AddCommentResult> {
    try {
      const comment = await this.serverConnection.rpc.taskComments.add(request, { signal });
      return { type: 'added', comment };
    } catch (error) {
      return this.toRejection(error);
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
      return this.toRejection(error);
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
      return this.toRejection(error);
    }
  }

  private toRejection(error: unknown): { type: 'rejected'; rejection: TaskCommentRejection } {
    if (!(error instanceof ORPCError)) {
      throw error;
    }

    const rejection = REJECTION_BY_CODE[error.code];

    if (rejection === undefined) {
      throw error;
    }

    return { type: 'rejected', rejection };
  }
}
