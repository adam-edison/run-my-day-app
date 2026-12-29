import {
  createRunListMachine,
  type RunListActor,
  type RunStoreInterface,
} from '@run-my-day/core/routine-run';
import { useActorRef } from '@xstate/react';
import { useEffect, useState } from 'react';

import { useAppClients } from '../../app.context';
import { useSignedInActor } from '../../device-data/hooks/use-signed-in-actor.hook';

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
  useSignedInActor(actor, isShown);

  useEffect(
    () =>
      deviceData.subscribe(event => {
        if (event === 'runsChanged') {
          void followDevice(actor, runStore);
        }
      }),
    [deviceData, runStore, actor]
  );

  return actor;
}

async function followDevice(actor: RunListActor, runStore: RunStoreInterface): Promise<void> {
  const { runs, elsewhere } = await runStore.readRuns();
  actor.send({ type: 'runsRead', runs, elsewhere });
}
