import { createSyncMachine, type SyncActor } from '@run-my-day/core/sync';
import { useActorRef } from '@xstate/react';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { useAppClients } from '../../app.context';
import { useChangeStream } from './use-change-stream.hook';
import { useSignedInUserId } from './use-signed-in-user-id.hook';

export function useDeviceSync(isShown: boolean): void {
  const { syncApis, deviceData, connectionEvents, calendarApi } = useAppClients();
  const [machine] = useState(() => createSyncMachine(syncApis));
  const actor = useActorRef(machine);
  const userId = useSignedInUserId();
  useChangeStream(isShown ? userId : null, area => {
    if (area === 'comments') {
      deviceData.notify('commentsChanged');
      return;
    }

    if (area === 'calendar') {
      void calendarApi.readEvents().catch(() => undefined);
      return;
    }

    if (area === 'runs') {
      actor.send({ type: 'runsNoticed' });
      return;
    }

    deviceData.notify('changeNoticed');
    actor.send({ type: 'changeNoticed' });
  });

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
}

function sendQueuedChange(actor: SyncActor, event: string): void {
  if (event === 'changeQueued' || event === 'runsQueued') {
    actor.send({ type: 'changeQueued' });
  }
}

function sendForeground(actor: SyncActor, state: string): void {
  if (state === 'active') {
    actor.send({ type: 'refreshRequested' });
  }
}
