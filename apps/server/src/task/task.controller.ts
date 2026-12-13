import { ORPCError } from '@orpc/server';

import type { TaskControllerInput } from './task.domain';
import {
  DayAndTimeSettingsMissingError,
  DoneStepChangedError,
  NoLaterOccurrenceError,
  RepeatNeedsDueError,
  StepNotFoundError,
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
        return this.resolveTask(result);
      }),
      update: tasks.update.handler(({ context, input }) => {
        const result = context.scope.cradle.taskService.updateTask(input);
        return this.resolveTask(result);
      }),
      markStepDone: tasks.markStepDone.handler(({ context, input }) => {
        const result = context.scope.cradle.taskProgressService.markStepDone(input);
        return this.resolveTask(result);
      }),
      restoreProgress: tasks.restoreProgress.handler(({ context, input }) => {
        const result = context.scope.cradle.taskProgressService.restoreProgress(input);
        return this.resolveTask(result);
      }),
      complete: tasks.complete.handler(({ context, input }) => {
        const result = context.scope.cradle.taskProgressService.completeTask(input);
        return this.resolveTask(result);
      }),
      skipOccurrence: tasks.skipOccurrence.handler(({ context, input }) => {
        const result = context.scope.cradle.taskRecurrenceService.skipOccurrence(input);
        return this.resolveTask(result);
      }),
      delete: tasks.delete.handler(async ({ context, input }) => {
        const result = context.scope.cradle.taskService.deleteTask(input);
        await this.resolveTask(result);
        return {};
      }),
    };
  }

  private async resolveTask<T>(result: Promise<T>): Promise<T> {
    try {
      return await result;
    } catch (error) {
      throw this.toApiError(error);
    }
  }

  private toApiError(error: unknown): unknown {
    if (error instanceof TaskNotFoundError || error instanceof StepNotFoundError) {
      return new ORPCError('NOT_FOUND');
    }

    if (error instanceof DoneStepChangedError) {
      return new ORPCError('CONFLICT', { message: error.message });
    }

    if (error instanceof DayAndTimeSettingsMissingError) {
      return new ORPCError('PRECONDITION_FAILED', { message: error.message });
    }

    if (error instanceof RepeatNeedsDueError || error instanceof NoLaterOccurrenceError) {
      return new ORPCError('BAD_REQUEST', { message: error.message });
    }

    return error;
  }
}
