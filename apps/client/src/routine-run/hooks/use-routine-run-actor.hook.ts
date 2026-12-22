import { createRoutineRunMachine, type RoutineRunActor } from '@run-my-day/core/routine-run';
import { useActorRef } from '@xstate/react';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { useAppClients } from '../../app.context';

export function useRoutineRunActor(isShown: boolean): RoutineRunActor {
  const { routineApi, taskApi, dayAndTimeApi, runLogApi, runStore, deviceTimeZone, clock } =
    useAppClients();
  const [machine] = useState(() =>
    createRoutineRunMachine({ routineApi, taskApi, dayAndTimeApi, runLogApi, runStore }, clock)
  );
  const actor = useActorRef(machine, {
    input: { deviceTimeZone: deviceTimeZone.readTimeZone() },
  });

  useEffect(() => {
    if (!isShown) {
      return;
    }

    actor.send({ type: 'opened' });
    return () => actor.send({ type: 'closed' });
  }, [isShown, actor]);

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
