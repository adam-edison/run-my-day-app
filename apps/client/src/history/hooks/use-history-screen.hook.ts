import {
  createHistoryScreenMachine,
  type HistoryRange,
  listHistoryEntries,
  toHistoryDays,
  toHistoryListItems,
} from '@run-my-day/core/history-screen';
import { useMachine } from '@xstate/react';
import { useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { useAppClients } from '../../app.context';
import type { DeviceDataEvent } from '../../device-data/device-data-event.domain';
import { LastHistoryContext } from '../last-history.context';
import { useRefreshOnReturn } from '../../navigation/hooks/use-refresh-on-return.hook';
import { useGoingStepRuns } from '../../routine-run/hooks/use-routine-run.hook';

const historyEvents: DeviceDataEvent[] = ['copyReplaced', 'changeSent', 'commentsChanged'];

export function useHistoryScreen() {
  const { historyApi, taskApi, routineApi, dayAndTimeApi, deviceTimeZone, clock } = useAppClients();
  const { lists, keep } = useContext(LastHistoryContext);
  const [machine] = useState(() =>
    createHistoryScreenMachine({ historyApi, taskApi, routineApi, dayAndTimeApi }, lists)
  );
  const [snapshot, send] = useMachine(machine);
  const goingStepRuns = useGoingStepRuns();
  const refresh = useCallback(() => send({ type: 'refreshed' }), [send]);
  useRefreshOnReturn(refresh, historyEvents);

  const { events, tasks, routines, dayAndTimeHistory, filter } = snapshot.context;
  const { pressedIds, pressedIdsInSearch, openEntryId, isEntryOpen } = snapshot.context;
  const isLoaded = snapshot.value === 'ready';
  useEffect(() => {
    if (isLoaded) {
      keep({ events, tasks, routines, dayAndTimeHistory });
    }
  }, [isLoaded, events, tasks, routines, dayAndTimeHistory, keep]);

  const days = useMemo(
    () =>
      toHistoryDays({
        events,
        goingStepRuns,
        tasks,
        routines,
        dayAndTimeHistory,
        deviceTimeZone: deviceTimeZone.readTimeZone(),
        now: clock.now().toISOString(),
        filter,
      }),
    [events, goingStepRuns, tasks, routines, dayAndTimeHistory, deviceTimeZone, clock, filter]
  );

  const items = useMemo(
    () => toHistoryListItems(days, { filter, pressedIds, pressedIdsInSearch }),
    [days, filter, pressedIds, pressedIdsInSearch]
  );
  const openedEntry = listHistoryEntries(days).find(({ id }) => id === openEntryId) ?? null;

  return {
    phase: snapshot.value,
    items,
    openedEntry,
    isEntryOpen: isEntryOpen && openedEntry !== null,
    filter,
    hasEvents: events.length > 0,
    retry: refresh,
    search(search: string): void {
      send({ type: 'searched', search });
    },
    chooseRange(range: HistoryRange): void {
      send({ type: 'rangeChosen', range });
    },
    pressRow(id: string): void {
      send({ type: 'rowPressed', id });
    },
    openEntry(id: string): void {
      send({ type: 'entryOpened', id });
    },
    closeEntry(): void {
      send({ type: 'entryClosed' });
    },
  };
}
