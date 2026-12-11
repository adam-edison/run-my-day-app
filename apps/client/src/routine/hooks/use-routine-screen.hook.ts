import {
  createRoutineScreenMachine,
  type RoutineScreenState,
} from '@run-my-day/core/routine-screen';
import { useMachine } from '@xstate/react';
import { useState } from 'react';

import { useAppClients } from '../../app.context';
import { useRefreshOnReturn } from '../../layout/hooks/use-refresh-on-return.hook';

export function useRoutineScreen() {
  const [name, setName] = useState('');

  const { routineApi } = useAppClients();
  const [machine] = useState(() =>
    createRoutineScreenMachine(routineApi, { clearName: () => setName('') })
  );
  const [snapshot, send, actor] = useMachine(machine);
  const refresh = useRefreshOnReturn(send);

  const { items: routines, textError: nameError, saveRejection } = snapshot.context;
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
      const current = actor.getSnapshot();

      if (current.value === 'ready') {
        setName(value);
        send({ type: 'textChanged' });
      }
    },
    submitRoutine(): void {
      send({ type: 'submitted', text: name });
    },
    refreshRoutines(): void {
      refresh();
    },
  };
}
