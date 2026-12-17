import { ORPCError } from '@orpc/server';

import { resolveApiResult } from '../api/api.domain';
import type { TaskControllerInput } from './task.domain';
import {
  DoneStepChangedError,
  DuplicateTargetClosedError,
  DuplicateTargetNotFoundError,
  EndCountBelowCompletionsError,
  StepAlreadyDoneError,
  StepNotFoundError,
  TaskLockedError,
  TaskNotFoundError,
} from './task.error';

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
        return resolveApiResult(result, toTaskApiError);
      }),
      update: tasks.update.handler(({ context, input }) => {
        const result = context.scope.cradle.taskService.updateTask(input);
        return resolveApiResult(result, toTaskApiError);
      }),
      markStepDone: tasks.markStepDone.handler(({ context, input }) => {
        const result = context.scope.cradle.taskProgressService.markStepDone(input);
        return resolveApiResult(result, toTaskApiError);
      }),
      restoreProgress: tasks.restoreProgress.handler(({ context, input }) => {
        const result = context.scope.cradle.taskProgressService.restoreProgress(input);
        return resolveApiResult(result, toTaskApiError);
      }),
      complete: tasks.complete.handler(({ context, input }) => {
        const result = context.scope.cradle.taskProgressService.completeTask(input);
        return resolveApiResult(result, toTaskApiError);
      }),
      review: tasks.review.handler(({ context, input }) => {
        const result = context.scope.cradle.taskReviewService.reviewTask(input);
        return resolveApiResult(result, toTaskApiError);
      }),
      delete: tasks.delete.handler(async ({ context, input }) => {
        const result = context.scope.cradle.taskService.deleteTask(input);
        await resolveApiResult(result, toTaskApiError);
        return {};
      }),
    };
  }
}

function toTaskApiError(error: unknown): unknown {
  if (error instanceof TaskNotFoundError || error instanceof StepNotFoundError) {
    return new ORPCError('NOT_FOUND');
  }

  if (error instanceof DuplicateTargetNotFoundError) {
    return new ORPCError('PRECONDITION_FAILED', { message: error.message });
  }

  if (
    error instanceof DoneStepChangedError ||
    error instanceof StepAlreadyDoneError ||
    error instanceof DuplicateTargetClosedError
  ) {
    return new ORPCError('CONFLICT', { message: error.message });
  }

  if (error instanceof EndCountBelowCompletionsError) {
    return new ORPCError('PRECONDITION_FAILED', { message: error.message });
  }

  if (error instanceof TaskLockedError) {
    return new ORPCError('LOCKED', { status: 423, message: error.message });
  }

  return error;
}
