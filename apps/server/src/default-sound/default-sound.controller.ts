import type { DefaultSoundControllerInput } from './default-sound.domain';

export class DefaultSoundController {
  readonly routes;

  constructor({ userTransactionMiddleware }: DefaultSoundControllerInput) {
    const { defaultSound } = userTransactionMiddleware.signedInApi;
    this.routes = {
      save: defaultSound.save.handler(async ({ context, input }) => {
        await context.scope.cradle.defaultSoundService.saveDefaultSound(input);
        return {};
      }),
    };
  }
}
