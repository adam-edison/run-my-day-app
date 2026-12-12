import { createAutomaticTimeZoneMachine } from '@run-my-day/core/day-and-time-screen';
import { useActorRef } from '@xstate/react';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { useAppClients } from '../../app.context';

export function useAutomaticTimeZone(isSignedIn: boolean): void {
  const { dayAndTimeApi, deviceTimeZone } = useAppClients();
  const [machine] = useState(() => createAutomaticTimeZoneMachine(dayAndTimeApi));
  const actor = useActorRef(machine);

  useEffect(() => {
    if (!isSignedIn) {
      return;
    }

    const timeZone = deviceTimeZone.readTimeZone();
    actor.send({ type: 'checkRequested', deviceTimeZone: timeZone });
    const subscription = AppState.addEventListener('change', appState => {
      if (appState === 'active') {
        const currentTimeZone = deviceTimeZone.readTimeZone();
        actor.send({ type: 'checkRequested', deviceTimeZone: currentTimeZone });
      }
    });

    return () => subscription.remove();
  }, [isSignedIn, actor, deviceTimeZone]);
}
