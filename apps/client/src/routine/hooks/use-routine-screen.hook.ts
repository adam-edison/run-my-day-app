import {
  createRoutineScreenMachine,
  type RoutineScreenState,
} from '@run-my-day/core/routine-screen';
import { useMachine } from '@xstate/react';
import { useCallback, useState } from 'react';

import { useAppClients } from '../../app.context';
import {
  useAddressKey,
  useKeepOnExpiry,
  useKeptInput,
} from '../../authentication/hooks/use-kept-input.hook';
import { useAddFieldText } from '../../form/hooks/use-add-field-text.hook';
import { useRefreshOnReturn } from '../../navigation/hooks/use-refresh-on-return.hook';

export function useRoutineScreen() {
  const keptInputKey = useAddressKey('routine-name');
  const nameField = useAddFieldText(useKeptInput<string>(keptInputKey) ?? '');
  useKeepOnExpiry(keptInputKey, nameField.text === '' ? null : nameField.text);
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
    clearName(): void {
      nameField.setText('');
      send({ type: 'nameChanged' });
    },
    submitRoutine(): void {
      send({ type: 'submitted', name: nameField.submitText() });
    },
    refreshRoutines: refresh,
  };
}
