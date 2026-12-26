import { assertEvent, assign, fromPromise, setup } from 'xstate';

import type {
  CalendarConnectionResult,
  CalendarConnectionStart,
  CalendarStatus,
  ReadAhead,
} from '../calendar/calendar.domain';
import { isDaysAheadAllowed, toDaysAhead } from '../calendar/calendar-read-ahead.helpers';
import {
  emptyReadAheadDraft,
  toReadAheadDraft,
  toStatusWithDaysAhead,
} from './calendar-read-ahead.helpers';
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
      saveReadAhead: fromPromise<ReadAhead, ReadAhead>(({ input, signal }) =>
        calendarApi.saveReadAhead(input, signal)
      ),
    },
    guards: {
      isReadAheadAllowed: ({ context }) => {
        const daysAhead = toDaysAhead(context.readAheadDraft.text);
        return isDaysAheadAllowed(daysAhead);
      },
      isReadAheadUnconfirmed: ({ context }) => context.readAheadDraft.problem === 'saveFailed',
    },
  }).createMachine({
    context: {
      status: null,
      lastReadAt: null,
      message: connectionResult === 'connected' ? null : connectionResult,
      readAheadDraft: emptyReadAheadDraft,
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
          readAheadOpened: {
            target: 'editingReadAhead',
            actions: assign({
              message: null,
              readAheadDraft: ({ context }) => toReadAheadDraft(context.status),
            }),
          },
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
      editingReadAhead: {
        on: {
          readAheadChanged: {
            actions: assign({
              readAheadDraft: ({ event }) => ({ text: event.text, problem: null }),
            }),
          },
          readAheadClosed: [{ guard: 'isReadAheadUnconfirmed', target: 'reloading' }, 'ready'],
          readAheadSaveRequested: [
            { guard: 'isReadAheadAllowed', target: 'savingReadAhead' },
            {
              actions: assign({
                readAheadDraft: ({ context }) => ({
                  ...context.readAheadDraft,
                  problem: 'outOfRange',
                }),
              }),
            },
          ],
        },
      },
      savingReadAhead: {
        entry: assign({
          readAheadDraft: ({ context }) => ({ ...context.readAheadDraft, problem: null }),
        }),
        invoke: {
          src: 'saveReadAhead',
          input: ({ context }) => ({ daysAhead: toDaysAhead(context.readAheadDraft.text) }),
          onDone: {
            target: 'ready',
            actions: assign({
              status: ({ context, event }) =>
                context.status === null
                  ? null
                  : toStatusWithDaysAhead(context.status, event.output.daysAhead),
            }),
          },
          onError: {
            target: 'editingReadAhead',
            actions: assign({
              readAheadDraft: ({ context }) => ({
                ...context.readAheadDraft,
                problem: 'saveFailed',
              }),
            }),
          },
        },
      },
    },
  });
}
