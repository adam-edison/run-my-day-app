import { ORPCError } from '@orpc/server';

import { resolveApiResult } from '../api/api.domain';
import { TaskLockedError, TaskNotFoundError } from '../task/task.error';
import type { TaskCommentControllerInput } from './task-comment.domain';
import { TaskCommentNotFoundError } from './task-comment.error';

export class TaskCommentController {
  readonly routes;

  constructor(input: TaskCommentControllerInput) {
    this.routes = this.createRoutes(input);
  }

  private createRoutes({ userTransactionMiddleware }: TaskCommentControllerInput) {
    const { taskComments } = userTransactionMiddleware.signedInApi;
    return {
      list: taskComments.list.handler(({ context, input }) => {
        const result = context.scope.cradle.taskCommentService.findComments(input);
        return resolveApiResult(result, toTaskCommentApiError);
      }),
      add: taskComments.add.handler(({ context, input }) => {
        const result = context.scope.cradle.taskCommentService.addComment(input);
        return resolveApiResult(result, toTaskCommentApiError);
      }),
      edit: taskComments.edit.handler(({ context, input }) => {
        const result = context.scope.cradle.taskCommentService.editComment(input);
        return resolveApiResult(result, toTaskCommentApiError);
      }),
      delete: taskComments.delete.handler(async ({ context, input }) => {
        const result = context.scope.cradle.taskCommentService.deleteComment(input);
        await resolveApiResult(result, toTaskCommentApiError);
        return {};
      }),
    };
  }
}

function toTaskCommentApiError(error: unknown): unknown {
  if (error instanceof TaskLockedError) {
    return new ORPCError('LOCKED', { status: 423, message: error.message });
  }

  const isNotFound =
    error instanceof TaskNotFoundError || error instanceof TaskCommentNotFoundError;
  return isNotFound ? new ORPCError('NOT_FOUND') : error;
}
