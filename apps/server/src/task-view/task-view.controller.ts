import { ORPCError } from '@orpc/server';

import { resolveApiResult } from '../api/api.domain';
import type { TaskViewControllerInput } from './task-view.domain';
import { TaskViewNotFoundError } from './task-view.error';

export class TaskViewController {
  readonly routes;

  constructor(input: TaskViewControllerInput) {
    this.routes = this.createRoutes(input);
  }

  private createRoutes({ userTransactionMiddleware }: TaskViewControllerInput) {
    const { taskViews } = userTransactionMiddleware.signedInApi;
    return {
      create: taskViews.create.handler(({ context, input }) =>
        context.scope.cradle.taskViewService.createTaskView(input)
      ),
      list: taskViews.list.handler(({ context }) =>
        context.scope.cradle.taskViewService.findTaskViews()
      ),
      get: taskViews.get.handler(({ context, input }) => {
        const result = context.scope.cradle.taskViewService.getTaskView(input);
        return resolveApiResult(result, toTaskViewApiError);
      }),
      update: taskViews.update.handler(({ context, input }) => {
        const result = context.scope.cradle.taskViewService.updateTaskView(input);
        return resolveApiResult(result, toTaskViewApiError);
      }),
      rename: taskViews.rename.handler(({ context, input }) => {
        const result = context.scope.cradle.taskViewService.renameTaskView(input);
        return resolveApiResult(result, toTaskViewApiError);
      }),
      delete: taskViews.delete.handler(async ({ context, input }) => {
        const result = context.scope.cradle.taskViewService.deleteTaskView(input);
        await resolveApiResult(result, toTaskViewApiError);
        return {};
      }),
    };
  }
}

function toTaskViewApiError(error: unknown): unknown {
  return error instanceof TaskViewNotFoundError ? new ORPCError('NOT_FOUND') : error;
}
