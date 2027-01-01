import { CALENDAR_RESULT_PARAMETER, calendarConnectionResults } from '@run-my-day/core/calendar';
import {
  type CalendarScreenState,
  createCalendarScreenMachine,
  toBlocksCalendarIds,
  toStatusWithLastReads,
} from '@run-my-day/core/calendar-screen';
import { useMachine } from '@xstate/react';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import { useContext, useEffect, useState } from 'react';

import { useAppClients } from '../../app.context';
import { CalendarReadContext } from '../calendar.context';
import type { ParamsNavigation } from '../calendar.domain';

export function useCalendarScreen() {
  const { calendarApi, authorizationPage } = useAppClients();
  const navigation = useNavigation<ParamsNavigation>();
  const { [CALENDAR_RESULT_PARAMETER]: resultParameter } = useLocalSearchParams<{
    [CALENDAR_RESULT_PARAMETER]?: string;
  }>();
  const [machine] = useState(() => {
    const result = calendarConnectionResults.find(value => value === resultParameter) ?? null;
    return createCalendarScreenMachine(calendarApi, authorizationPage, result);
  });
  const [snapshot, send] = useMachine(machine);
  const { status, blocksCalendarReads, wantedIds, message, readAheadDraft } = snapshot.context;
  const state: CalendarScreenState = {
    phase: snapshot.value,
    status: status === null ? null : toStatusWithLastReads(status, blocksCalendarReads),
    blocksCalendarIds: snapshot.matches('choosing') ? wantedIds : toBlocksCalendarIds(status),
    message,
    readAheadDraft,
  };

  const calendarRead = useContext(CalendarReadContext);
  const [readBeforeOpening] = useState(calendarRead);

  useEffect(() => {
    if (calendarRead !== null && calendarRead !== readBeforeOpening) {
      send({ type: 'eventsRead', blocksCalendarReads: calendarRead.blocksCalendarReads });
    }
  }, [calendarRead, readBeforeOpening, send]);

  useEffect(() => {
    if (resultParameter !== undefined) {
      navigation.setParams({ [CALENDAR_RESULT_PARAMETER]: undefined });
    }
  }, [navigation, resultParameter]);

  return {
    state,
    retryLoad(): void {
      send({ type: 'retried' });
    },
    connect(): void {
      send({ type: 'connectPressed' });
    },
    disconnect(): void {
      send({ type: 'disconnectPressed' });
    },
    toggleBlocksCalendar(calendarId: string): void {
      send({ type: 'blocksCalendarToggled', calendarId });
    },
    openReadAhead(): void {
      send({ type: 'readAheadOpened' });
    },
    changeReadAhead(text: string): void {
      send({ type: 'readAheadChanged', text });
    },
    closeReadAhead(): void {
      send({ type: 'readAheadClosed' });
    },
    saveReadAhead(): void {
      send({ type: 'readAheadSaveRequested' });
    },
  };
}
