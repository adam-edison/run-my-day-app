import { ORPCError } from '@orpc/server';

import { applyEmptyChangeOnce } from '../api/api.domain';
import type { LabelControllerInput } from './label.domain';
import { LabelMoveRefusedError, LabelNotFoundError } from './label.error';

export class LabelController {
  readonly routes;

  constructor(input: LabelControllerInput) {
    this.routes = this.createRoutes(input);
  }

  private createRoutes({ userTransactionMiddleware }: LabelControllerInput) {
    const { labels } = userTransactionMiddleware.signedInApi;
    return {
      create: labels.create.handler(({ context, input }) => {
        const { appliedChangeService, labelService } = context.scope.cradle;
        return applyEmptyChangeOnce(appliedChangeService, {
          changeId: input.operationId,
          apply: () => labelService.createLabel(input),
          toApiError: toLabelApiError,
        });
      }),
      list: labels.list.handler(({ context }) => context.scope.cradle.labelService.findLabels()),
      update: labels.update.handler(({ context, input }) => {
        const { appliedChangeService, labelService } = context.scope.cradle;
        return applyEmptyChangeOnce(appliedChangeService, {
          changeId: input.changeId,
          apply: () => labelService.updateLabel(input),
          toApiError: toLabelApiError,
        });
      }),
      move: labels.move.handler(({ context, input }) => {
        const { appliedChangeService, labelService } = context.scope.cradle;
        return applyEmptyChangeOnce(appliedChangeService, {
          changeId: input.changeId,
          apply: () => labelService.moveLabel(input),
          toApiError: toLabelApiError,
        });
      }),
      delete: labels.delete.handler(({ context, input }) => {
        const { appliedChangeService, labelService } = context.scope.cradle;
        return applyEmptyChangeOnce(appliedChangeService, {
          changeId: input.changeId,
          apply: () => labelService.deleteLabel(input),
          toApiError: toLabelApiError,
        });
      }),
    };
  }
}

function toLabelApiError(error: unknown): unknown {
  if (error instanceof LabelNotFoundError) {
    return new ORPCError('NOT_FOUND');
  }

  return error instanceof LabelMoveRefusedError
    ? new ORPCError('CONFLICT', { message: error.message })
    : error;
}
