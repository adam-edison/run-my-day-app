import { assertEvent, assign, fromCallback, setup } from 'xstate';

import type {
  CalendarEventsApiInterface,
  DayReadEvent,
  DayReadMachineTypes,
} from './day-timeline.domain';

export function createDayReadMachine(calendarApi: CalendarEventsApiInterface) {
  return setup({
    types: {} as DayReadMachineTypes,
    actors: { readDay: createDayReadRequest(calendarApi) },
    guards: {
      hasDate: ({ event }) => event.type === 'dayShown' && event.date !== null,
    },
    actions: {
      startDay: assign(({ context, event }) => {
        assertEvent(event, 'dayShown');
        const { date } = event;

        if (date === null || context.read?.date === date) {
          return {};
        }

        return { read: { date, events: null, hasFailed: false } };
      }),
      recordEvents: assign(({ context, event }) => {
        assertEvent(event, 'dayRead');
        return {
          read: context.read && { ...context.read, events: event.events, hasFailed: false },
        };
      }),
      recordFailure: assign(({ context }) => ({
        read: context.read && { ...context.read, hasFailed: true },
      })),
      startAgain: assign(({ context }) => ({
        read: context.read && { ...context.read, hasFailed: false },
      })),
    },
  }).createMachine({
    context: { read: null },
    initial: 'idle',
    on: {
      dayShown: [
        {
          guard: 'hasDate',
          target: '.reading',
          reenter: true,
          actions: ['startDay', 'startAgain'],
        },
        { target: '.idle' },
      ],
    },
    states: {
      idle: {},
      reading: {
        invoke: { src: 'readDay', input: ({ context }) => context.read?.date ?? '' },
        on: {
          readAgain: { target: 'reading', reenter: true },
          dayRead: { target: 'shown', actions: 'recordEvents' },
          readFailed: { target: 'shown', actions: 'recordFailure' },
        },
      },
      shown: { on: { readAgain: { target: 'reading', actions: 'startAgain' } } },
    },
  });
}

function createDayReadRequest(calendarApi: CalendarEventsApiInterface) {
  return fromCallback<DayReadEvent, string>(({ sendBack, input }) => {
    const controller = new AbortController();
    const answer = attemptDayRead(calendarApi, input, controller.signal);
    void answer.then(sendBack);

    return () => controller.abort();
  });
}

async function attemptDayRead(
  calendarApi: CalendarEventsApiInterface,
  date: string,
  signal: AbortSignal
): Promise<DayReadEvent> {
  try {
    const { events } = await calendarApi.readDay({ date }, signal);
    return { type: 'dayRead', events };
  } catch {
    return { type: 'readFailed' };
  }
}
