import { createRunListMachine, type RunListActor } from '@run-my-day/core/routine-run';
import { useActorRef } from '@xstate/react';
import { useState } from 'react';

import { useAppClients } from '../../app.context';
import { useSignedInActor } from '../../device-data/hooks/use-signed-in-actor.hook';

export function useRoutineRunActor(isShown: boolean): RunListActor {
  const clients = useAppClients();
  const { routineApi, taskApi, dayAndTimeApi, runLogApi, runStore } = clients;
  const { deviceTimeZone, clock, ids } = clients;
  const [machine] = useState(() =>
    createRunListMachine({ routineApi, taskApi, dayAndTimeApi, runLogApi, runStore, ids }, clock)
  );
  const actor = useActorRef(machine, {
    input: { deviceTimeZone: deviceTimeZone.readTimeZone() },
  });
  useSignedInActor(actor, isShown);
  return actor;
}
