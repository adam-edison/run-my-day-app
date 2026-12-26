import { createRoutineCaptureMachine } from '@run-my-day/core/routine-capture';
import { useMachine } from '@xstate/react';
import { useState } from 'react';

import { useAppClients } from '../../app.context';
import { useKeepOnExpiry, useKeptInput } from '../../authentication/hooks/use-kept-input.hook';
import type { RoutineCaptureInput } from '../routine.domain';
import { ROUTINE_UNCONFIRMED_MESSAGE, toRoutineSaveError } from '../routine.messages';

const CAPTURE_NAME_KEY = 'capture-routine-name';

export function useRoutineCapture({ onCaptured, onUnconfirmed }: RoutineCaptureInput) {
  const { routineApi, ids } = useAppClients();
  const keptName = useKeptInput<string>(CAPTURE_NAME_KEY);
  const [name, setName] = useState(keptName ?? '');
  useKeepOnExpiry(CAPTURE_NAME_KEY, name === '' ? null : name);
  const [machine] = useState(() =>
    createRoutineCaptureMachine(routineApi, {
      finishCapture: routine => {
        setName('');
        onCaptured(routine);
      },
      refreshRoutines: onUnconfirmed,
    })
  );
  const [snapshot, send] = useMachine(machine);
  const { nameError, saveRejection, isSaveUnconfirmed } = snapshot.context;

  return {
    name,
    nameError,
    saveError: isSaveUnconfirmed ? ROUTINE_UNCONFIRMED_MESSAGE : toRoutineSaveError(saveRejection),
    isSaving: snapshot.matches('saving'),
    changeName(value: string): void {
      setName(value);
      send({ type: 'nameChanged' });
    },
    submitRoutine(isEditorWanted: boolean): void {
      send({ type: 'submitted', name, operationId: ids.createId(), isEditorWanted });
    },
  };
}
