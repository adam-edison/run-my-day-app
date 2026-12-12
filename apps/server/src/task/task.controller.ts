import { ORPCError } from '@orpc/server';

import { resolveApiResult } from '../api/api.domain';
import type { TaskControllerInput } from './task.domain';
import { DoneByHandError, GroupingError, StepNotFoundError, TaskNotFoundError } from './task.error';

export class TaskController {
  readonly routes;

  constructor(input: TaskControllerInput) {
    this.routes = this.createRoutes(input);
  }

  private createRoutes({ userTransactionMiddleware }: TaskControllerInput) {
    const { tasks } = userTransactionMiddleware.signedInApi;
    return {
      create: tasks.create.handler(({ context, input }) =>
        context.scope.cradle.taskService.createTask(input)
      ),
      list: tasks.list.handler(({ context }) => context.scope.cradle.taskService.findTasks()),
      get: tasks.get.handler(({ context, input }) => {
        const result = context.scope.cradle.taskService.getTask(input);
        return resolveApiResult(result, toApiError);
      }),
      update: tasks.update.handler(({ context, input }) => {
        const result = context.scope.cradle.taskService.updateTask(input);
        return resolveApiResult(result, toApiError);
      }),
      markStepDone: tasks.markStepDone.handler(({ context, input }) => {
        const result = context.scope.cradle.taskService.markStepDone(input);
        return resolveApiResult(result, toApiError);
      }),
      delete: tasks.delete.handler(async ({ context, input }) => {
        const result = context.scope.cradle.taskService.deleteTask(input);
        await resolveApiResult(result, toApiError);
        return {};
      }),
    };
  }
}

function toApiError(error: unknown): unknown {
  if (error instanceof TaskNotFoundError || error instanceof StepNotFoundError) {
    return new ORPCError('NOT_FOUND');
  }

  if (error instanceof DoneByHandError || error instanceof GroupingError) {
    return new ORPCError('BAD_REQUEST', { message: error.message });
  }

  return error;
}
