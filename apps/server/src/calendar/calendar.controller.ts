import { ORPCError } from '@orpc/server';

import type { CalendarControllerInput } from './calendar.domain';
import { CalendarNotConfiguredError } from './calendar.error';

export class CalendarController {
  readonly routes;

  constructor({ userTransactionMiddleware }: CalendarControllerInput) {
    const { calendar } = userTransactionMiddleware.signedInApi;
    this.routes = {
      status: calendar.status.handler(({ context }) =>
        context.scope.cradle.calendarService.findStatus()
      ),
      startConnection: calendar.startConnection.handler(({ context }) => {
        try {
          return context.scope.cradle.calendarService.startConnection();
        } catch (error) {
          throw toCalendarApiError(error);
        }
      }),
      disconnect: calendar.disconnect.handler(({ context }) =>
        context.scope.cradle.calendarService.disconnect()
      ),
    };
  }
}

function toCalendarApiError(error: unknown): unknown {
  return error instanceof CalendarNotConfiguredError ? new ORPCError('PRECONDITION_FAILED') : error;
}
