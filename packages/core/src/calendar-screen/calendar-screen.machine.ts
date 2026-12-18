import { assign, fromPromise, setup } from 'xstate';

import type {
  CalendarConnectionResult,
  CalendarConnectionStart,
  CalendarStatus,
} from '../calendar/calendar.domain';
import type {
  CalendarApiInterface,
  CalendarScreenContext,
  CalendarScreenEffects,
  CalendarScreenEvent,
} from './calendar-screen.domain';

export function createCalendarScreenMachine(
  calendarApi: CalendarApiInterface,
  effects: CalendarScreenEffects,
  connectionResult: CalendarConnectionResult | null
) {
  return setup({
    types: {} as { context: CalendarScreenContext; events: CalendarScreenEvent },
    actors: {
      loadStatus: fromPromise<CalendarStatus>(({ signal }) =>
        calendarApi.findCalendarStatus(signal)
      ),
      startConnection: fromPromise<CalendarConnectionStart>(({ signal }) =>
        calendarApi.startCalendarConnection(signal)
      ),
      disconnect: fromPromise<CalendarStatus>(({ signal }) =>
        calendarApi.disconnectCalendar(signal)
      ),
    },
  }).createMachine({
    context: {
      status: null,
      message: connectionResult === 'connected' ? null : connectionResult,
    },
    initial: 'loading',
    states: {
      loading: {
        invoke: {
          src: 'loadStatus',
          onDone: { target: 'ready', actions: assign({ status: ({ event }) => event.output }) },
          onError: 'loadFailed',
        },
      },
      loadFailed: { on: { retried: 'loading' } },
      ready: {
        on: {
          connectPressed: { target: 'connecting', actions: assign({ message: null }) },
          disconnectPressed: { target: 'disconnecting', actions: assign({ message: null }) },
        },
      },
      connecting: {
        invoke: {
          src: 'startConnection',
          onDone: {
            actions: ({ event }) => effects.openAuthorizationPage(event.output.authorizationUrl),
          },
          onError: { target: 'ready', actions: assign({ message: 'connectFailed' }) },
        },
      },
      disconnecting: {
        invoke: {
          src: 'disconnect',
          onDone: { target: 'ready', actions: assign({ status: ({ event }) => event.output }) },
          onError: { target: 'ready', actions: assign({ message: 'disconnectFailed' }) },
        },
      },
    },
  });
}
