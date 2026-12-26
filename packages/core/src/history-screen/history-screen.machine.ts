import { assertEvent, assign, fromCallback, setup } from 'xstate';

import {
  type HistoryLists,
  type HistoryScreenApis,
  type HistoryScreenEvent,
  type HistoryScreenMachineTypes,
  initialHistoryScreenContext,
} from './history-screen.domain';

export function createHistoryScreenMachine(apis: HistoryScreenApis, lastLoaded: HistoryLists) {
  return setup({
    types: {} as HistoryScreenMachineTypes,
    actors: { loadHistory: createHistoryLoadRequest(apis) },
    actions: {
      recordLoadedHistory: assign(({ event }) => {
        assertEvent(event, 'loaded');
        const { events, tasks, routines, dayAndTimeHistory } = event;
        return { events, tasks, routines, dayAndTimeHistory };
      }),
      recordSearch: assign(({ context, event }) => {
        assertEvent(event, 'searched');
        return { filter: { ...context.filter, search: event.search } };
      }),
      recordKind: assign(({ context, event }) => {
        assertEvent(event, 'kindChosen');
        return { filter: { ...context.filter, kind: event.kind } };
      }),
      recordRange: assign(({ context, event }) => {
        assertEvent(event, 'rangeChosen');
        return { filter: { ...context.filter, range: event.range } };
      }),
      recordOpenEntry: assign(({ event }) => {
        assertEvent(event, 'entryOpened');
        return { openEntryId: event.id, isEntryOpen: true };
      }),
      closeEntry: assign({ isEntryOpen: false }),
    },
  }).createMachine({
    context: { ...initialHistoryScreenContext, ...lastLoaded },
    initial: 'loading',
    on: {
      searched: { actions: 'recordSearch' },
      kindChosen: { actions: 'recordKind' },
      rangeChosen: { actions: 'recordRange' },
      entryOpened: { actions: 'recordOpenEntry' },
      entryClosed: { actions: 'closeEntry' },
    },
    states: {
      loading: {
        invoke: { src: 'loadHistory' },
        on: {
          loaded: { target: 'ready', actions: 'recordLoadedHistory' },
          loadFailed: 'loadFailed',
          refreshed: { target: 'loading', reenter: true },
        },
      },
      loadFailed: { on: { refreshed: 'loading' } },
      ready: { on: { refreshed: 'loading' } },
    },
  });
}

function createHistoryLoadRequest(apis: HistoryScreenApis) {
  return fromCallback<HistoryScreenEvent>(({ sendBack }) => {
    const controller = new AbortController();
    const answer = attemptHistoryLoad(apis, controller.signal);
    void answer.then(sendBack);

    return () => controller.abort();
  });
}

async function attemptHistoryLoad(
  { historyApi, taskApi, routineApi, dayAndTimeApi }: HistoryScreenApis,
  signal: AbortSignal
): Promise<HistoryScreenEvent> {
  try {
    const eventList = historyApi.listActivityLog(signal);
    const taskList = taskApi.listTasks(signal);
    const routineList = routineApi.listRoutines(signal);
    const versions = dayAndTimeApi.listDayAndTimeHistory(signal);
    const lists = [eventList, taskList, routineList, versions] as const;
    const [events, tasks, routines, dayAndTimeHistory] = await Promise.all(lists);
    return { type: 'loaded', events, tasks, routines, dayAndTimeHistory };
  } catch {
    return { type: 'loadFailed' };
  }
}
