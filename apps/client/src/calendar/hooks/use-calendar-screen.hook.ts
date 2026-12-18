import { CALENDAR_RESULT_PARAMETER, calendarConnectionResults } from '@run-my-day/core/calendar';
import {
  type CalendarScreenState,
  createCalendarScreenMachine,
} from '@run-my-day/core/calendar-screen';
import { useMachine } from '@xstate/react';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import { useEffect, useState } from 'react';

import { useAppClients } from '../../app.context';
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
  const state: CalendarScreenState = { phase: snapshot.value, ...snapshot.context };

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
    chooseBlocksCalendar(calendarId: string): void {
      send({ type: 'chosen', calendarId });
    },
  };
}
