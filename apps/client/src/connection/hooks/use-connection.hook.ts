import {
  createConnectionMachine,
  isSameConnectionState,
  toConnectionState,
} from '@run-my-day/core/connection';
import { useActorRef, useSelector } from '@xstate/react';
import { useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';

import { useAppClients } from '../../app.context';
import type { ConnectionView } from '../connection.domain';

export function useConnection(isShown: boolean): ConnectionView {
  const { healthApi, connectionEvents } = useAppClients();
  const [machine] = useState(() => createConnectionMachine(healthApi));
  const actor = useActorRef(machine);

  useEffect(() => {
    if (!isShown) {
      actor.send({ type: 'stopped' });
      return;
    }

    actor.send({ type: 'started', isNetworkLost: !connectionEvents.isOnline() });
    const stopNetwork = connectionEvents.subscribe(isOnline =>
      actor.send({ type: isOnline ? 'networkFound' : 'networkLost' })
    );
    const appState = AppState.addEventListener('change', state => {
      if (state === 'active') {
        actor.send({ type: 'checkRequested' });
      }
    });

    return () => {
      stopNetwork();
      appState.remove();
    };
  }, [isShown, actor, connectionEvents]);

  const state = useSelector(
    actor,
    snapshot => toConnectionState(snapshot.context),
    isSameConnectionState
  );
  return useMemo(
    () => ({ ...state, markCausesSeen: () => actor.send({ type: 'causesSeen' }) }),
    [state, actor]
  );
}
