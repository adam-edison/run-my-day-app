import {
  createRoutineScreenMachine,
  type RoutineScreenState,
} from '@run-my-day/core/routine-screen';
import { useMachine } from '@xstate/react';
import { useCallback, useState } from 'react';

import { useAppClients } from '../../app.context';
import { useRefreshOnReturn } from '../../navigation/hooks/use-refresh-on-return.hook';

export function useRoutineScreen() {
  const [name, setName] = useState('');
  const { routineApi } = useAppClients();
  const [machine] = useState(() =>
    createRoutineScreenMachine(routineApi, { clearName: () => setName('') })
  );
  const [snapshot, send, actor] = useMachine(machine);
  const refresh = useCallback(() => actor.send({ type: 'refreshed' }), [actor]);
  useRefreshOnReturn(refresh);

  const { routines, nameError, saveRejection } = snapshot.context;
  const state: RoutineScreenState = {
    phase: snapshot.value,
    routines,
    name,
    nameError,
    saveRejection,
  };

  return {
    state,
    changeName(value: string): void {
      if (actor.getSnapshot().value === 'ready') {
        setName(value);
        send({ type: 'nameChanged' });
      }
    },
    submitRoutine(): void {
      send({ type: 'submitted', name });
    },
    refreshRoutines: refresh,
  };
}
