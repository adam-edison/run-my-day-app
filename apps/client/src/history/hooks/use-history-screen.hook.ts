import {
  createHistoryScreenMachine,
  type HistoryKindFilter,
  type HistoryRange,
  toHistoryDays,
  toHistoryListItems,
} from '@run-my-day/core/history-screen';
import { useMachine } from '@xstate/react';
import { useCallback, useContext, useEffect, useState } from 'react';

import { useAppClients } from '../../app.context';
import type { DeviceDataEvent } from '../../device-data/device-data-event.domain';
import { LastHistoryContext } from '../last-history.context';
import { useRefreshOnReturn } from '../../navigation/hooks/use-refresh-on-return.hook';

const historyEvents: DeviceDataEvent[] = ['copyReplaced', 'changeSent', 'commentsChanged'];

export function useHistoryScreen() {
  const { historyApi, taskApi, routineApi, dayAndTimeApi, deviceTimeZone, clock } = useAppClients();
  const { lists, keep } = useContext(LastHistoryContext);
  const [machine] = useState(() =>
    createHistoryScreenMachine({ historyApi, taskApi, routineApi, dayAndTimeApi }, lists)
  );
  const [snapshot, send] = useMachine(machine);
  const refresh = useCallback(() => send({ type: 'refreshed' }), [send]);
  useRefreshOnReturn(refresh, historyEvents);

  const { events, tasks, routines, dayAndTimeHistory, filter, openEntryId, isEntryOpen } =
    snapshot.context;
  const isLoaded = snapshot.value === 'ready';
  useEffect(() => {
    if (isLoaded) {
      keep({ events, tasks, routines, dayAndTimeHistory });
    }
  }, [isLoaded, events, tasks, routines, dayAndTimeHistory, keep]);

  const days = toHistoryDays({
    events,
    tasks,
    routines,
    dayAndTimeHistory,
    deviceTimeZone: deviceTimeZone.readTimeZone(),
    now: clock.now().toISOString(),
    filter,
  });

  const entries = days.flatMap(day => day.entries);
  const openedEntry = entries.find(entry => entry.id === openEntryId) ?? null;

  return {
    phase: snapshot.value,
    items: toHistoryListItems(days),
    openedEntry,
    isEntryOpen: isEntryOpen && openedEntry !== null,
    filter,
    hasEvents: events.length > 0,
    retry: refresh,
    search(search: string): void {
      send({ type: 'searched', search });
    },
    chooseKind(kind: HistoryKindFilter): void {
      send({ type: 'kindChosen', kind });
    },
    chooseRange(range: HistoryRange): void {
      send({ type: 'rangeChosen', range });
    },
    openEntry(id: string): void {
      send({ type: 'entryOpened', id });
    },
    closeEntry(): void {
      send({ type: 'entryClosed' });
    },
  };
}
