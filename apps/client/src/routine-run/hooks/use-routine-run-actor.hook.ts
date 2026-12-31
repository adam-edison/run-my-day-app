import {
  createRunListMachine,
  type RunListActor,
  type RunStoreInterface,
} from '@run-my-day/core/routine-run';
import { useActorRef } from '@xstate/react';
import { useEffect, useState } from 'react';

import { useAppClients } from '../../app.context';
import type { DeviceDataEvent } from '../../device-data/device-data-event.domain';
import { useSignedInActor } from '../../device-data/hooks/use-signed-in-actor.hook';

const ITEM_CHANGES = new Set<DeviceDataEvent>(['changeQueued', 'copyReplaced', 'calendarRead']);

export function useRoutineRunActor(isShown: boolean): RunListActor {
  const clients = useAppClients();
  const { routineApi, taskApi, dayAndTimeApi, runLogApi, runStore } = clients;
  const { deviceTimeZone, clock, ids, deviceData } = clients;
  const [machine] = useState(() =>
    createRunListMachine(
      { routineApi, taskApi, dayAndTimeApi, runLogApi, runStore, ids, blockApis: clients },
      clock
    )
  );
  const actor = useActorRef(machine, {
    input: { deviceTimeZone: deviceTimeZone.readTimeZone() },
  });
  useSignedInActor(actor, isShown);

  useEffect(
    () =>
      deviceData.subscribe((event, changedTaskId) => {
        if (event === 'runsChanged') {
          void followDevice(actor, runStore);
        }

        if (ITEM_CHANGES.has(event)) {
          actor.send({ type: 'itemsChanged', changedTaskId });
        }
      }),
    [deviceData, runStore, actor]
  );

  return actor;
}

async function followDevice(actor: RunListActor, runStore: RunStoreInterface): Promise<void> {
  const deviceRuns = await runStore.readRuns();
  actor.send({ type: 'runsRead', ...deviceRuns });
}
