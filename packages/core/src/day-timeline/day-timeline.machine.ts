import { assertEvent, assign, fromCallback, setup } from 'xstate';

import type {
  DayTimelineApis,
  DayTimelineEvent,
  DayTimelineMachineTypes,
} from './day-timeline.domain';

export function createDayTimelineMachine(apis: DayTimelineApis) {
  return setup({
    types: {} as DayTimelineMachineTypes,
    actors: { loadDay: createDayLoadRequest(apis) },
    actions: {
      recordLoadedLists: assign(({ event }) => {
        assertEvent(event, 'loaded');
        return { lists: event.lists };
      }),
      clearLists: assign({ lists: null }),
    },
  }).createMachine({
    context: { lists: null },
    initial: 'loading',
    states: {
      loading: {
        invoke: { src: 'loadDay' },
        on: {
          refreshed: { target: 'loading', reenter: true },
          loaded: { target: 'ready', actions: 'recordLoadedLists' },
          loadFailed: { target: 'loadFailed', actions: 'clearLists' },
        },
      },
      loadFailed: { on: { refreshed: 'loading' } },
      ready: { on: { refreshed: 'loading' } },
    },
  });
}

function createDayLoadRequest(apis: DayTimelineApis) {
  return fromCallback<DayTimelineEvent>(({ sendBack }) => {
    const controller = new AbortController();
    const answer = attemptDayLoad(apis, controller.signal);
    void answer.then(sendBack);

    return () => controller.abort();
  });
}

async function attemptDayLoad(
  { calendarApi, dayAndTimeApi }: DayTimelineApis,
  signal: AbortSignal
): Promise<DayTimelineEvent> {
  try {
    const events = calendarApi.findEvents();
    const versions = dayAndTimeApi.listDayAndTimeHistory(signal);
    const [calendarRead, dayAndTimeHistory] = await Promise.all([events, versions] as const);
    return { type: 'loaded', lists: { calendarRead, dayAndTimeHistory } };
  } catch {
    return { type: 'loadFailed' };
  }
}
