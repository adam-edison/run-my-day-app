import { listTimeZoneChoices } from '@run-my-day/core/day-and-time';
import {
  createDayAndTimeScreenMachine,
  type DayAndTimeDraft,
  type DayAndTimeScreenState,
  toTimeZoneOptions,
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
  const [timeZone] = useState(() => deviceTimeZone.readTimeZone());
  const [timeZoneOptions] = useState(() => {
    const now = clock.now().toISOString();
    const timeZoneChoices = listTimeZoneChoices(now);
    return toTimeZoneOptions(timeZoneChoices, timeZone, now);
  });
  const [machine] = useState(() => createDayAndTimeScreenMachine(dayAndTimeApi, timeZone));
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
    timeZoneOptions,
    retryLoad(): void {
      send({ type: 'retried' });
    },
    choose(change: Partial<DayAndTimeDraft>): void {
      send({ type: 'chosen', change });
    },
  };
}
