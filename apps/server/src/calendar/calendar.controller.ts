import { ORPCError } from '@orpc/server';

import type { CalendarControllerInput } from './calendar.domain';
import {
  BlocksCalendarMissingError,
  CalendarNotConfiguredError,
  CalendarNotReadError,
} from './calendar.error';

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
      chooseBlocksCalendars: calendar.chooseBlocksCalendars.handler(async ({ context, input }) => {
        try {
          return await context.scope.cradle.calendarService.chooseBlocksCalendars(input);
        } catch (error) {
          throw toCalendarApiError(error);
        }
      }),
      saveReadAhead: calendar.saveReadAhead.handler(({ context, input }) =>
        context.scope.cradle.calendarSettingsService.saveReadAhead(input)
      ),
      readEvents: calendar.readEvents.handler(({ context }) =>
        context.scope.cradle.calendarEventsReadService.readEvents()
      ),
      readDay: calendar.readDay.handler(async ({ context, input }) => {
        try {
          return await context.scope.cradle.calendarEventsReadService.readDay(input);
        } catch (error) {
          throw toCalendarApiError(error);
        }
      }),
    };
  }
}

function toCalendarApiError(error: unknown): unknown {
  if (error instanceof CalendarNotConfiguredError) {
    return new ORPCError('PRECONDITION_FAILED');
  }

  if (error instanceof CalendarNotReadError) {
    return new ORPCError('BAD_GATEWAY', { message: error.message });
  }

  return error instanceof BlocksCalendarMissingError ? new ORPCError('NOT_FOUND') : error;
}
