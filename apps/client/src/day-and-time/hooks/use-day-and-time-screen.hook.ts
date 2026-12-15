import { listTimeZoneChoices } from '@run-my-day/core/day-and-time';
import {
  createDayAndTimeScreenMachine,
  type DayAndTimeDraft,
  type DayAndTimeScreenState,
} from '@run-my-day/core/day-and-time-screen';
import { useMachine } from '@xstate/react';
import { useState } from 'react';

import { useAppClients } from '../../app.context';
import {
  useAddressKey,
  useKeepOnExpiry,
  useRestoreKeptInput,
} from '../../authentication/hooks/use-kept-input.hook';

export function useDayAndTimeScreen() {
  const { dayAndTimeApi, deviceTimeZone, clock } = useAppClients();
  const [timeZoneChoices] = useState(() => {
    const now = clock.now().toISOString();
    return listTimeZoneChoices(now);
  });
  const [machine] = useState(() => {
    const timeZone = deviceTimeZone.readTimeZone();
    return createDayAndTimeScreenMachine(dayAndTimeApi, timeZone);
  });
  const [snapshot, send] = useMachine(machine);
  const {
    draft,
    timeZoneError,
    rejection,
    saveUnconfirmed,
    deviceTimeZone: deviceZone,
  } = snapshot.context;
  const isUnsaved = snapshot.value === 'saving' || rejection !== null || saveUnconfirmed;
  const keptInputKey = useAddressKey('day-and-time-draft');
  useKeepOnExpiry(keptInputKey, isUnsaved ? draft : null);
  useRestoreKeptInput<DayAndTimeDraft>(keptInputKey, snapshot.value === 'ready', kept =>
    send({ type: 'chosen', change: kept })
  );

  const state: DayAndTimeScreenState = {
    phase: snapshot.value,
    draft,
    timeZoneError,
    rejection,
    saveUnconfirmed,
  };

  return {
    state,
    deviceTimeZone: deviceZone,
    timeZoneChoices,
    retryLoad(): void {
      send({ type: 'retried' });
    },
    choose(change: Partial<DayAndTimeDraft>): void {
      send({ type: 'chosen', change });
    },
  };
}
