import { ORPCError } from '@orpc/server';

import { resolveApiResult } from '../api/api.domain';
import type { AppliedChangeServiceInterface } from '../applied-change/applied-change.domain';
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
        return applyOwnSoundChangeOnce(appliedChangeService, input.operationId, () =>
          ownSoundService.createOwnSound(input)
        );
      }),
      rename: ownSounds.rename.handler(({ context, input }) => {
        const { appliedChangeService, ownSoundService } = context.scope.cradle;
        return applyOwnSoundChangeOnce(appliedChangeService, input.changeId, () =>
          ownSoundService.renameOwnSound(input)
        );
      }),
      delete: ownSounds.delete.handler(({ context, input }) => {
        const { appliedChangeService, ownSoundService } = context.scope.cradle;
        return applyOwnSoundChangeOnce(appliedChangeService, input.changeId, () =>
          ownSoundService.deleteOwnSound(input)
        );
      }),
    };
  }
}

async function applyOwnSoundChangeOnce(
  appliedChangeService: AppliedChangeServiceInterface,
  changeId: string | undefined,
  apply: () => Promise<void>
): Promise<Record<string, never>> {
  const result = appliedChangeService.applyOnce({
    changeId,
    apply,
    readApplied: () => Promise.resolve(),
  });
  await resolveApiResult(result, toOwnSoundApiError);
  return {};
}

function toOwnSoundApiError(error: unknown): unknown {
  return error instanceof OwnSoundNotFoundError ? new ORPCError('NOT_FOUND') : error;
}
