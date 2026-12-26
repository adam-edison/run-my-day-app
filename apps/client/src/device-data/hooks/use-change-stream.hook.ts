import type { ChangedArea } from '@run-my-day/core/contract';
import { type ChangeStreamActor, createChangeStreamMachine } from '@run-my-day/core/sync';
import { useActorRef } from '@xstate/react';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { useAppClients } from '../../app.context';
import type { ConnectionEventsInterface } from '../../connection/connection.domain';

export function useChangeStream(
  userId: string | null,
  noticeChange: (area: ChangedArea) => void
): void {
  const { changeStream, connectionEvents } = useAppClients();
  const [machine] = useState(() => createChangeStreamMachine(changeStream, { noticeChange }));
  const actor = useActorRef(machine);

  useEffect(
    () => (userId === null ? undefined : watchChanges(actor, connectionEvents)),
    [userId, actor, connectionEvents]
  );
}

function watchChanges(
  actor: ChangeStreamActor,
  connectionEvents: ConnectionEventsInterface
): () => void {
  actor.send({ type: 'connectRequested' });
  const stopConnection = connectionEvents.subscribe(isOnline => connectWhen(actor, isOnline));
  const appState = AppState.addEventListener('change', state =>
    connectWhen(actor, state === 'active')
  );

  return () => {
    stopConnection();
    appState.remove();
    actor.send({ type: 'watchStopped' });
  };
}

function connectWhen(actor: ChangeStreamActor, isReachable: boolean): void {
  if (isReachable) {
    actor.send({ type: 'connectRequested' });
  }
}
