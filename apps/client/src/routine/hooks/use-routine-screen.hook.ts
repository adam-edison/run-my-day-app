import {
  createRoutineScreenMachine,
  type RoutineScreenState,
} from '@run-my-day/core/routine-screen';
import { useMachine } from '@xstate/react';
import { useCallback, useState } from 'react';

import { useAppClients } from '../../app.context';
import { useAddFieldText } from '../../form/hooks/use-add-field-text.hook';
import { useRefreshOnReturn } from '../../navigation/hooks/use-refresh-on-return.hook';

export function useRoutineScreen() {
  const nameField = useAddFieldText('');
  const { routineApi } = useAppClients();
  const [machine] = useState(() =>
    createRoutineScreenMachine(routineApi, { clearName: nameField.clearSubmittedText })
  );
  const [snapshot, send, actor] = useMachine(machine);
  const refresh = useCallback(() => actor.send({ type: 'refreshed' }), [actor]);
  useRefreshOnReturn(refresh);

  const { routines, nameError, saveRejection } = snapshot.context;
  const state: RoutineScreenState = {
    phase: snapshot.value,
    routines,
    name: nameField.text,
    nameError,
    saveRejection,
  };

  return {
    state,
    changeName(value: string): void {
      nameField.setText(value);
      send({ type: 'nameChanged' });
    },
    submitRoutine(): void {
      send({ type: 'submitted', name: nameField.submitText() });
    },
    refreshRoutines: refresh,
  };
}
