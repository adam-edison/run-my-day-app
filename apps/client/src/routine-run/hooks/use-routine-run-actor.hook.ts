import { createRoutineRunMachine, type RoutineRunActor } from '@run-my-day/core/routine-run';
import { useActorRef } from '@xstate/react';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { useAppClients } from '../../app.context';
import { useSignedInUserId } from '../../device-data/hooks/use-signed-in-user-id.hook';

export function useRoutineRunActor(isShown: boolean): RoutineRunActor {
  const clients = useAppClients();
  const { routineApi, taskApi, dayAndTimeApi, runLogApi, runStore } = clients;
  const { deviceData, deviceTimeZone, clock } = clients;
  const [machine] = useState(() =>
    createRoutineRunMachine({ routineApi, taskApi, dayAndTimeApi, runLogApi, runStore }, clock)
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
