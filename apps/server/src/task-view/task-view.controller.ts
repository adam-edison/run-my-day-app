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
      create: taskViews.create.handler(({ context, input }) => {
        const { appliedChangeService, taskViewService } = context.scope.cradle;
        const result = appliedChangeService.applyOnce({
          changeId: input.operationId,
          apply: () => taskViewService.createTaskView(input),
          readApplied: () => taskViewService.getTaskView({ id: input.operationId ?? '' }),
        });
        return resolveApiResult(result, toTaskViewApiError);
      }),
      list: taskViews.list.handler(({ context }) =>
        context.scope.cradle.taskViewService.findTaskViews()
      ),
      get: taskViews.get.handler(({ context, input }) => {
        const result = context.scope.cradle.taskViewService.getTaskView(input);
        return resolveApiResult(result, toTaskViewApiError);
      }),
      update: taskViews.update.handler(({ context, input }) => {
        const { appliedChangeService, taskViewService } = context.scope.cradle;
        const result = appliedChangeService.applyOnce({
          changeId: input.changeId,
          apply: () => taskViewService.updateTaskView(input),
          readApplied: () => taskViewService.getTaskView({ id: input.id }),
        });
        return resolveApiResult(result, toTaskViewApiError);
      }),
      rename: taskViews.rename.handler(({ context, input }) => {
        const { appliedChangeService, taskViewService } = context.scope.cradle;
        const result = appliedChangeService.applyOnce({
          changeId: input.changeId,
          apply: () => taskViewService.renameTaskView(input),
          readApplied: () => taskViewService.getTaskView({ id: input.id }),
        });
        return resolveApiResult(result, toTaskViewApiError);
      }),
      delete: taskViews.delete.handler(async ({ context, input }) => {
        const { appliedChangeService, taskViewService } = context.scope.cradle;
        const result = appliedChangeService.applyOnce({
          changeId: input.changeId,
          apply: () => taskViewService.deleteTaskView(input),
          readApplied: () => Promise.resolve(),
        });
        await resolveApiResult(result, toTaskViewApiError);
        return {};
      }),
      saveManualOrder: taskViews.saveManualOrder.handler(({ context, input }) => {
        const { appliedChangeService, taskViewService } = context.scope.cradle;
        const result = appliedChangeService.applyOnce({
          changeId: input.changeId,
          apply: () => taskViewService.saveManualOrder(input),
          readApplied: () => taskViewService.getTaskView({ id: input.id }),
        });
        return resolveApiResult(result, toTaskViewApiError);
      }),
      addToManualOrder: taskViews.addToManualOrder.handler(({ context, input }) => {
        const { appliedChangeService, taskViewService } = context.scope.cradle;
        const result = appliedChangeService.applyOnce({
          changeId: input.changeId,
          apply: () => taskViewService.addToManualOrder(input),
          readApplied: () => taskViewService.getTaskView({ id: input.id }),
        });
        return resolveApiResult(result, toTaskViewApiError);
      }),
    };
  }
}

function toTaskViewApiError(error: unknown): unknown {
  return error instanceof TaskViewNotFoundError ? new ORPCError('NOT_FOUND') : error;
}
