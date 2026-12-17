import { ORPCError } from '@orpc/server';

import { resolveApiResult } from '../api/api.domain';
import type { RoutineControllerInput } from './routine.domain';
import {
  RoutineContainsItselfError,
  RoutineEntryMissingError,
  RoutineNotFoundError,
  RoutineTooDeepError,
  RoutineTooLongError,
} from './routine.error';

export class RoutineController {
  readonly routes;

  constructor(input: RoutineControllerInput) {
    this.routes = this.createRoutes(input);
  }

  private createRoutes({ userTransactionMiddleware }: RoutineControllerInput) {
    const { routines } = userTransactionMiddleware.signedInApi;
    return {
      create: routines.create.handler(({ context, input }) =>
        context.scope.cradle.routineService.createRoutine(input)
      ),
      list: routines.list.handler(({ context }) =>
        context.scope.cradle.routineService.findRoutines()
      ),
      get: routines.get.handler(({ context, input }) => {
        const result = context.scope.cradle.routineService.getRoutine(input);
        return resolveApiResult(result, toRoutineApiError);
      }),
      update: routines.update.handler(({ context, input }) => {
        const { appliedChangeService, routineService } = context.scope.cradle;
        const result = appliedChangeService.applyOnce({
          changeId: input.changeId,
          apply: () => routineService.updateRoutine(input),
          readApplied: () => routineService.getRoutine({ id: input.id }),
        });
        return resolveApiResult(result, toRoutineApiError);
      }),
      delete: routines.delete.handler(async ({ context, input }) => {
        const { appliedChangeService, routineService } = context.scope.cradle;
        const result = appliedChangeService.applyOnce({
          changeId: input.changeId,
          apply: () => routineService.deleteRoutine(input),
          readApplied: () => Promise.resolve(),
        });
        await resolveApiResult(result, toRoutineApiError);
        return {};
      }),
    };
  }
}

function toRoutineApiError(error: unknown): unknown {
  if (error instanceof RoutineNotFoundError) {
    return new ORPCError('NOT_FOUND');
  }

  if (error instanceof RoutineEntryMissingError) {
    return new ORPCError('CONFLICT', { message: error.message });
  }

  if (error instanceof RoutineContainsItselfError) {
    return new ORPCError('CONTAINS_ITSELF', { status: 422, message: error.message });
  }

  if (error instanceof RoutineTooDeepError) {
    return new ORPCError('TOO_DEEP', { status: 422, message: error.message });
  }

  if (error instanceof RoutineTooLongError) {
    return new ORPCError('UNPROCESSABLE_CONTENT', { message: error.message });
  }

  return error;
}
