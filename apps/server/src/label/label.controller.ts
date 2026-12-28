import { ORPCError } from '@orpc/server';

import { resolveApiResult } from '../api/api.domain';
import type { AppliedChangeServiceInterface } from '../applied-change/applied-change.domain';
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
        return applyLabelChangeOnce(appliedChangeService, input.operationId, () =>
          labelService.createLabel(input)
        );
      }),
      list: labels.list.handler(({ context }) => context.scope.cradle.labelService.findLabels()),
      update: labels.update.handler(({ context, input }) => {
        const { appliedChangeService, labelService } = context.scope.cradle;
        return applyLabelChangeOnce(appliedChangeService, input.changeId, () =>
          labelService.updateLabel(input)
        );
      }),
      move: labels.move.handler(({ context, input }) => {
        const { appliedChangeService, labelService } = context.scope.cradle;
        return applyLabelChangeOnce(appliedChangeService, input.changeId, () =>
          labelService.moveLabel(input)
        );
      }),
      delete: labels.delete.handler(({ context, input }) => {
        const { appliedChangeService, labelService } = context.scope.cradle;
        return applyLabelChangeOnce(appliedChangeService, input.changeId, () =>
          labelService.deleteLabel(input)
        );
      }),
    };
  }
}

async function applyLabelChangeOnce(
  appliedChangeService: AppliedChangeServiceInterface,
  changeId: string | undefined,
  apply: () => Promise<void>
): Promise<Record<string, never>> {
  const result = appliedChangeService.applyOnce({
    changeId,
    apply,
    readApplied: () => Promise.resolve(),
  });
  await resolveApiResult(result, toLabelApiError);
  return {};
}

function toLabelApiError(error: unknown): unknown {
  if (error instanceof LabelNotFoundError) {
    return new ORPCError('NOT_FOUND');
  }

  return error instanceof LabelMoveRefusedError
    ? new ORPCError('CONFLICT', { message: error.message })
    : error;
}
