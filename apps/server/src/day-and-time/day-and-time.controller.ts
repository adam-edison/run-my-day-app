import type { DayAndTimeControllerInput } from './day-and-time.domain';

export class DayAndTimeController {
  readonly routes;

  constructor({ userTransactionMiddleware }: DayAndTimeControllerInput) {
    const { dayAndTime } = userTransactionMiddleware.signedInApi;
    this.routes = {
      history: dayAndTime.history.handler(({ context }) =>
        context.scope.cradle.dayAndTimeService.findHistory()
      ),
      save: dayAndTime.save.handler(({ context, input }) =>
        context.scope.cradle.dayAndTimeService.saveSettings(input)
      ),
    };
  }
}
