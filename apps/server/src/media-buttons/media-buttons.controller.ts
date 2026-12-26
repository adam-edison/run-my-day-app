import type { MediaButtonsControllerInput } from './media-buttons.domain';

export class MediaButtonsController {
  readonly routes;

  constructor({ userTransactionMiddleware }: MediaButtonsControllerInput) {
    const { mediaButtons } = userTransactionMiddleware.signedInApi;
    this.routes = {
      save: mediaButtons.save.handler(({ context, input }) =>
        context.scope.cradle.mediaButtonsService.saveMediaButton(input)
      ),
    };
  }
}
