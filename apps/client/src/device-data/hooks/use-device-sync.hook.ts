import {
  createSyncMachine,
  type SyncActor,
  type SyncState,
  toSyncState,
} from '@run-my-day/core/sync';
import { useActorRef, useSelector } from '@xstate/react';
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';

import { useAppClients } from '../../app.context';

export function useDeviceSync(isShown: boolean): SyncState {
  const { syncApis, deviceData, connectionEvents } = useAppClients();
  const [machine] = useState(() => createSyncMachine(syncApis));
  const actor = useActorRef(machine);
  const userId = useSignedInUserId();

  useEffect(() => {
    if (isShown && userId !== null) {
      void deviceData.openFor(userId);
      actor.send({ type: 'refreshRequested' });
    }
  }, [isShown, userId, deviceData, actor]);

  useEffect(() => {
    if (!connectionEvents.isOnline()) {
      actor.send({ type: 'wentOffline' });
    }

    const stopConnection = connectionEvents.subscribe(isOnline =>
      actor.send({ type: isOnline ? 'wentOnline' : 'wentOffline' })
    );
    const stopDeviceData = deviceData.subscribe(event => sendQueuedChange(actor, event));
    const appState = AppState.addEventListener('change', state => sendForeground(actor, state));

    return () => {
      stopConnection();
      stopDeviceData();
      appState.remove();
    };
  }, [actor, connectionEvents, deviceData]);

  return useSelector(actor, toSyncState, isSameSyncState);
}

function useSignedInUserId(): string | null {
  const { sessionState, deviceData } = useAppClients();
  const subscribe = useCallback(
    (onChange: () => void) => sessionState.subscribe(onChange),
    [sessionState]
  );
  const readUserId = useCallback(() => sessionState.getUserId(), [sessionState]);
  const sessionUserId = useSyncExternalStore(subscribe, readUserId, readUserId);
  return sessionUserId ?? deviceData.readRememberedUser();
}

function sendQueuedChange(actor: SyncActor, event: string): void {
  if (event === 'changeQueued') {
    actor.send({ type: 'changeQueued' });
  }
}

function sendForeground(actor: SyncActor, state: string): void {
  if (state === 'active') {
    actor.send({ type: 'refreshRequested' });
  }
}

function isSameSyncState(first: SyncState, second: SyncState): boolean {
  return first.phase === second.phase && first.isOffline === second.isOffline;
}
