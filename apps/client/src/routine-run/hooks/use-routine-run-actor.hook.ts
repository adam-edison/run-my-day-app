import {
  createRunListMachine,
  type RunListActor,
  type RunStoreInterface,
} from '@run-my-day/core/routine-run';
import { useActorRef } from '@xstate/react';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { useAppClients } from '../../app.context';
import { useSignedInUserId } from '../../device-data/hooks/use-signed-in-user-id.hook';

export function useRoutineRunActor(isShown: boolean): RunListActor {
  const clients = useAppClients();
  const { routineApi, taskApi, dayAndTimeApi, runLogApi, runStore } = clients;
  const { deviceData, deviceTimeZone, clock, ids } = clients;
  const [machine] = useState(() =>
    createRunListMachine({ routineApi, taskApi, dayAndTimeApi, runLogApi, runStore, ids }, clock)
  );
  const actor = useActorRef(machine, {
    input: { deviceTimeZone: deviceTimeZone.readTimeZone() },
  });
  const userId = useSignedInUserId();

  useEffect(() => {
    if (!isShown || userId === null) {
      return;
    }

    void deviceData.openFor(userId);
    actor.send({ type: 'opened' });
    return () => actor.send({ type: 'closed' });
  }, [isShown, userId, deviceData, actor]);

  useEffect(
    () =>
      deviceData.subscribe(event => {
        if (event === 'runsChanged') {
          void followDevice(actor, runStore);
        }
      }),
    [deviceData, runStore, actor]
  );

  useEffect(() => {
    const subscription = AppState.addEventListener('change', appState => {
      if (appState !== 'active') {
        actor.send({ type: 'pageHidden' });
      }
    });
    return () => subscription.remove();
  }, [actor]);

  return actor;
}

async function followDevice(actor: RunListActor, runStore: RunStoreInterface): Promise<void> {
  const { runs, elsewhere } = await runStore.readRuns();
  actor.send({ type: 'runsRead', runs, elsewhere });
}
