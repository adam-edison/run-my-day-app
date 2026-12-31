import { ORPCError } from '@orpc/server';

import { applyEmptyChangeOnce } from '../api/api.domain';
import type { OwnSoundControllerInput } from './own-sound.domain';
import { OwnSoundNotFoundError } from './own-sound.error';

export class OwnSoundController {
  readonly routes;

  constructor(input: OwnSoundControllerInput) {
    this.routes = this.createRoutes(input);
  }

  private createRoutes({ userTransactionMiddleware }: OwnSoundControllerInput) {
    const { ownSounds } = userTransactionMiddleware.signedInApi;
    return {
      create: ownSounds.create.handler(({ context, input }) => {
        const { appliedChangeService, ownSoundService } = context.scope.cradle;
        return applyEmptyChangeOnce(appliedChangeService, {
          changeId: input.operationId,
          apply: () => ownSoundService.createOwnSound(input),
          toApiError: toOwnSoundApiError,
        });
      }),
      rename: ownSounds.rename.handler(({ context, input }) => {
        const { appliedChangeService, ownSoundService } = context.scope.cradle;
        return applyEmptyChangeOnce(appliedChangeService, {
          changeId: input.changeId,
          apply: () => ownSoundService.renameOwnSound(input),
          toApiError: toOwnSoundApiError,
        });
      }),
      delete: ownSounds.delete.handler(({ context, input }) => {
        const { appliedChangeService, ownSoundService } = context.scope.cradle;
        return applyEmptyChangeOnce(appliedChangeService, {
          changeId: input.changeId,
          apply: () => ownSoundService.deleteOwnSound(input),
          toApiError: toOwnSoundApiError,
        });
      }),
    };
  }
}

function toOwnSoundApiError(error: unknown): unknown {
  return error instanceof OwnSoundNotFoundError ? new ORPCError('NOT_FOUND') : error;
}
