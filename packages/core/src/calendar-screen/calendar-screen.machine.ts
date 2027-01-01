import { assign, setup } from 'xstate';

import type { CalendarConnectionResult } from '../calendar/calendar.domain';
import { isDaysAheadAllowed, toDaysAhead } from '../calendar/calendar-read-ahead.helpers';
import {
  hasSameIds,
  toBlocksCalendarIds,
  toSavedChoice,
  toToggledIds,
} from './blocks-calendar-choice.helpers';
import { createCalendarActors } from './calendar-screen.actors';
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
} from './calendar-screen.domain';

export function createCalendarScreenMachine(
  calendarApi: CalendarApiInterface,
  effects: CalendarScreenEffects,
  connectionResult: CalendarConnectionResult | null
) {
  return setup({
    types: {} as { context: CalendarScreenContext; events: CalendarScreenEvent },
    actors: createCalendarActors(calendarApi),
    guards: {
      isReadAheadAllowed: ({ context }) => {
        const daysAhead = toDaysAhead(context.readAheadDraft.text);
        return isDaysAheadAllowed(daysAhead);
      },
      isNewChoiceWaiting: ({ context }) => !hasSameIds(context.wantedIds, context.savingIds),
      isReadAheadUnconfirmed: ({ context }) => context.readAheadDraft.problem === 'saveFailed',
    },
  }).createMachine({
    context: {
      status: null,
      blocksCalendarReads: [],
      savingIds: [],
      wantedIds: [],
      message: connectionResult === 'connected' ? null : connectionResult,
      readAheadDraft: emptyReadAheadDraft,
    },
    initial: 'loading',
    on: {
      eventsRead: {
        actions: assign({ blocksCalendarReads: ({ event }) => event.blocksCalendarReads }),
      },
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
          blocksCalendarToggled: {
            target: 'choosing',
            actions: assign({
              message: null,
              wantedIds: ({ context, event }) => {
                const savedIds = toBlocksCalendarIds(context.status);
                return toToggledIds(savedIds, event.calendarId);
              },
            }),
          },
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
            actions: assign({ status: ({ event }) => event.output, blocksCalendarReads: [] }),
          },
          onError: { target: 'ready', actions: assign({ message: 'disconnectFailed' }) },
        },
      },
      choosing: {
        entry: assign({ savingIds: ({ context }) => context.wantedIds }),
        on: {
          blocksCalendarToggled: {
            actions: assign({
              wantedIds: ({ context, event }) => toToggledIds(context.wantedIds, event.calendarId),
            }),
          },
        },
        invoke: {
          src: 'chooseBlocksCalendars',
          input: ({ context }) => context.wantedIds,
          onDone: [
            {
              guard: ({ event }) => event.output.type === 'calendarMissing',
              target: 'reloading',
              actions: assign({ message: 'chosenCalendarMissing' }),
            },
            {
              guard: 'isNewChoiceWaiting',
              target: 'choosing',
              reenter: true,
              actions: assign(({ event }) => toSavedChoice(event.output)),
            },
            {
              target: 'ready',
              actions: assign(({ event }) => toSavedChoice(event.output)),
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
