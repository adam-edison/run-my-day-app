import { createRoutineCaptureMachine } from '@run-my-day/core/routine-capture';

import { useAppClients } from '../../app.context';
import { useKeptInput } from '../../authentication/hooks/use-kept-input.hook';
import { useNameCapture } from '../../form/hooks/use-name-capture.hook';
import type { NameCaptureCallbacks } from '../../form/name-capture.domain';
import { ROUTINE_UNCONFIRMED_MESSAGE, toRoutineSaveError } from '../routine.messages';

const CAPTURE_NAME_KEY = 'capture-routine-name';

export function useRoutineCapture({ added, onCaptured, onUnconfirmed }: NameCaptureCallbacks) {
  const { routineApi } = useAppClients();
  const keptName = useKeptInput<string>(CAPTURE_NAME_KEY);

  return useNameCapture({
    added,
    keptName,
    keptNameKey: CAPTURE_NAME_KEY,
    unconfirmedMessage: ROUTINE_UNCONFIRMED_MESSAGE,
    createMachine: ({ finishCapture, refreshItems }) =>
      createRoutineCaptureMachine(routineApi, { finishCapture, refreshRoutines: refreshItems }),
    toSaveError: toRoutineSaveError,
    onCaptured,
    onUnconfirmed,
  });
}
