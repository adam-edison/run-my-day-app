import type { NameCaptureRequest } from '../name-capture/name-capture.domain';
import { createNameCaptureMachine } from '../name-capture/name-capture.machine';
import type { RoutineCreateApiInterface } from '../routine/routine.domain';
import type { RoutineCaptureEffects } from './routine-capture.domain';

export function createRoutineCaptureMachine(
  routineApi: RoutineCreateApiInterface,
  effects: RoutineCaptureEffects
) {
  return createNameCaptureMachine(
    async (request: NameCaptureRequest, signal: AbortSignal) => {
      const result = await routineApi.createRoutine(request, signal);
      return result.type === 'created' ? { type: 'created', id: result.routine.id } : result;
    },
    {
      finishCapture: routine => effects.finishCapture(routine),
      refreshItems: () => effects.refreshRoutines(),
    }
  );
}
