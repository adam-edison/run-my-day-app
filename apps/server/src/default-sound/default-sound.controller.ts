import type { DefaultSoundControllerInput } from './default-sound.domain';

export class DefaultSoundController {
  readonly routes;

  constructor({ userTransactionMiddleware }: DefaultSoundControllerInput) {
    const { defaultSound } = userTransactionMiddleware.signedInApi;
    this.routes = {
      save: defaultSound.save.handler(async ({ context, input }) => {
        const { appliedChangeService, defaultSoundService } = context.scope.cradle;
        const { changeId, ...change } = input;
        await appliedChangeService.applyOnce({
          changeId,
          apply: () => defaultSoundService.saveDefaultSound(change),
          readApplied: () => Promise.resolve(),
        });
        return {};
      }),
    };
  }
}
