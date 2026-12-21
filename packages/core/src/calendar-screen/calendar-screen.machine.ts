import { assertEvent, assign, fromPromise, setup } from 'xstate';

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
  ChooseBlocksCalendarResult,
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
      chooseBlocksCalendar: fromPromise<ChooseBlocksCalendarResult, string>(({ input, signal }) =>
        calendarApi.chooseBlocksCalendar({ calendarId: input }, signal)
      ),
    },
  }).createMachine({
    context: {
      status: null,
      lastReadAt: null,
      message: connectionResult === 'connected' ? null : connectionResult,
    },
    initial: 'loading',
    on: {
      eventsRead: { actions: assign({ lastReadAt: ({ event }) => event.lastReadAt }) },
    },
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
          retried: { target: 'reloading', actions: assign({ message: null }) },
          connectPressed: { target: 'connecting', actions: assign({ message: null }) },
          disconnectPressed: { target: 'disconnecting', actions: assign({ message: null }) },
          chosen: { target: 'choosing', actions: assign({ message: null }) },
        },
      },
      reloading: {
        invoke: {
          src: 'loadStatus',
          onDone: { target: 'ready', actions: assign({ status: ({ event }) => event.output }) },
          onError: 'loadFailed',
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
          onDone: {
            target: 'ready',
            actions: assign({ status: ({ event }) => event.output, lastReadAt: null }),
          },
          onError: { target: 'ready', actions: assign({ message: 'disconnectFailed' }) },
        },
      },
      choosing: {
        invoke: {
          src: 'chooseBlocksCalendar',
          input: ({ event }) => {
            assertEvent(event, 'chosen');
            return event.calendarId;
          },
          onDone: [
            {
              guard: ({ event }) => event.output.type === 'calendarMissing',
              target: 'reloading',
              actions: assign({ message: 'chosenCalendarMissing' }),
            },
            {
              target: 'ready',
              actions: assign({
                lastReadAt: null,
                status: ({ context, event }) =>
                  event.output.type === 'chosen' ? event.output.status : context.status,
              }),
            },
          ],
          onError: { target: 'ready', actions: assign({ message: 'chooseFailed' }) },
        },
      },
    },
  });
}
