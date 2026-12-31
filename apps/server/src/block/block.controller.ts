import { ORPCError } from '@orpc/server';

import { resolveApiResult } from '../api/api.domain';
import type { BlockControllerInput } from './block.domain';
import { BlockArchivedError, BlockNameTakenError, BlockNotFoundError } from './block.error';

export class BlockController {
  readonly routes;

  constructor(input: BlockControllerInput) {
    this.routes = this.createRoutes(input);
  }

  private createRoutes({ userTransactionMiddleware }: BlockControllerInput) {
    const { blocks } = userTransactionMiddleware.signedInApi;
    return {
      create: blocks.create.handler(({ context, input }) => {
        const { appliedChangeService, blockService } = context.scope.cradle;
        const result = appliedChangeService.applyOnce({
          changeId: input.operationId,
          apply: () => blockService.createBlock(input),
          readApplied: () => blockService.getBlock({ id: input.operationId ?? '' }),
        });
        return resolveApiResult(result, toBlockApiError);
      }),
      list: blocks.list.handler(({ context }) => context.scope.cradle.blockService.findBlocks()),
      get: blocks.get.handler(({ context, input }) => {
        const result = context.scope.cradle.blockService.getBlock(input);
        return resolveApiResult(result, toBlockApiError);
      }),
      update: blocks.update.handler(({ context, input }) => {
        const { appliedChangeService, blockService } = context.scope.cradle;
        const result = appliedChangeService.applyOnce({
          changeId: input.changeId,
          apply: () => blockService.updateBlock(input),
          readApplied: () => blockService.getBlock({ id: input.id }),
        });
        return resolveApiResult(result, toBlockApiError);
      }),
      archive: blocks.archive.handler(({ context, input }) => {
        const { appliedChangeService, blockService } = context.scope.cradle;
        const result = appliedChangeService.applyOnce({
          changeId: input.changeId,
          apply: () => blockService.archiveBlock(input),
          readApplied: () => blockService.getBlock({ id: input.id }),
        });
        return resolveApiResult(result, toBlockApiError);
      }),
      restore: blocks.restore.handler(({ context, input }) => {
        const { appliedChangeService, blockService } = context.scope.cradle;
        const result = appliedChangeService.applyOnce({
          changeId: input.changeId,
          apply: () => blockService.restoreBlock(input),
          readApplied: () => blockService.getBlock({ id: input.id }),
        });
        return resolveApiResult(result, toBlockApiError);
      }),
    };
  }
}

function toBlockApiError(error: unknown): unknown {
  if (error instanceof BlockNotFoundError) {
    return new ORPCError('NOT_FOUND');
  }

  if (error instanceof BlockArchivedError) {
    return new ORPCError('LOCKED', { status: 423, message: error.message });
  }

  if (error instanceof BlockNameTakenError) {
    return new ORPCError('CONFLICT', { message: error.message });
  }

  return error;
}
