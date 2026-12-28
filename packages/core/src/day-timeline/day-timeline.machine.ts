import { assertEvent, assign, fromCallback, setup } from 'xstate';

import { loadBlockLists } from '../block-screen/block-lists.helpers';
import type { BlockScreenApis } from '../block-screen/block-screen.domain';
import type { DayTimelineEvent, DayTimelineMachineTypes } from './day-timeline.domain';

export function createDayTimelineMachine(apis: BlockScreenApis) {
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

function createDayLoadRequest(apis: BlockScreenApis) {
  return fromCallback<DayTimelineEvent>(({ sendBack }) => {
    const controller = new AbortController();
    const answer = attemptDayLoad(apis, controller.signal);
    void answer.then(sendBack);

    return () => controller.abort();
  });
}

async function attemptDayLoad(
  apis: BlockScreenApis,
  signal: AbortSignal
): Promise<DayTimelineEvent> {
  try {
    const lists = await loadBlockLists(apis, signal);
    return { type: 'loaded', lists };
  } catch {
    return { type: 'loadFailed' };
  }
}
