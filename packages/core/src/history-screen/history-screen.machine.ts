import { assertEvent, assign, fromCallback, setup } from 'xstate';

import { toScreenLoadingStates } from '../screen/screen-loading.helpers';
import { hasSearch } from './history-filter.helpers';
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
        return { filter: { ...context.filter, search: event.search }, pressedIdsInSearch: [] };
      }),
      recordRange: assign(({ context, event }) => {
        assertEvent(event, 'rangeChosen');
        return { filter: { ...context.filter, range: event.range } };
      }),
      recordPressedRow: assign(({ context, event }) => {
        assertEvent(event, 'rowPressed');
        const { filter, pressedIds, pressedIdsInSearch } = context;
        return hasSearch(filter)
          ? { pressedIdsInSearch: toToggledIds(pressedIdsInSearch, event.id) }
          : { pressedIds: toToggledIds(pressedIds, event.id) };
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
      rangeChosen: { actions: 'recordRange' },
      rowPressed: { actions: 'recordPressedRow' },
      entryOpened: { actions: 'recordOpenEntry' },
      entryClosed: { actions: 'closeEntry' },
    },
    states: toScreenLoadingStates('loadHistory', 'recordLoadedHistory'),
  });
}

function toToggledIds(ids: string[], id: string): string[] {
  return ids.includes(id) ? ids.filter(other => other !== id) : [...ids, id];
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
