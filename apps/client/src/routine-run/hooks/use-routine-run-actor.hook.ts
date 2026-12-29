import { createRunListMachine, type RunListActor } from '@run-my-day/core/routine-run';
import { useActorRef } from '@xstate/react';
import { useEffect, useState } from 'react';

import { useAppClients } from '../../app.context';
import type { DeviceDataEvent } from '../../device-data/device-data.domain';
import { useSignedInActor } from '../../device-data/hooks/use-signed-in-actor.hook';

const taskEvents: DeviceDataEvent[] = ['copyReplaced', 'changeQueued'];

export function useRoutineRunActor(isShown: boolean): RunListActor {
  const clients = useAppClients();
  const { routineApi, taskApi, dayAndTimeApi, runLogApi, runStore } = clients;
  const { deviceTimeZone, clock, ids, deviceData } = clients;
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
        if (taskEvents.includes(event)) {
          actor.send({ type: 'tasksChanged' });
        }
      }),
    [actor, deviceData]
  );

  return actor;
}
