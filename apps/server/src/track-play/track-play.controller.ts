import type { TrackPlayControllerInput } from './track-play.domain';

export class TrackPlayController {
  readonly routes;

  constructor({ userTransactionMiddleware }: TrackPlayControllerInput) {
    const { trackPlays } = userTransactionMiddleware.signedInApi;
    this.routes = {
      record: trackPlays.record.handler(async ({ context, input }) => {
        await context.scope.cradle.trackPlayService.recordPlay(input);
        return {};
      }),
    };
  }
}
