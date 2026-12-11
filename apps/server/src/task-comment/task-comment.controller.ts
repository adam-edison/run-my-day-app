import { ORPCError } from '@orpc/server';

import { resolveApiResult } from '../api/api.domain';
import { TaskNotFoundError } from '../task/task.error';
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
        return resolveApiResult(result, toApiError);
      }),
      add: taskComments.add.handler(({ context, input }) => {
        const result = context.scope.cradle.taskCommentService.addComment(input);
        return resolveApiResult(result, toApiError);
      }),
      edit: taskComments.edit.handler(({ context, input }) => {
        const result = context.scope.cradle.taskCommentService.editComment(input);
        return resolveApiResult(result, toApiError);
      }),
      delete: taskComments.delete.handler(async ({ context, input }) => {
        const result = context.scope.cradle.taskCommentService.deleteComment(input);
        await resolveApiResult(result, toApiError);
        return {};
      }),
    };
  }
}

function toApiError(error: unknown): unknown {
  if (error instanceof TaskNotFoundError || error instanceof TaskCommentNotFoundError) {
    return new ORPCError('NOT_FOUND');
  }

  return error;
}
