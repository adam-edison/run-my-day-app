import { fromCallback } from 'xstate';

import {
  type CreateRoutineRequest,
  type CreateRoutineResult,
  type RoutineCreateApiInterface,
  type RoutineSaveEvent,
  routineNameSchema,
} from './routine.domain';

export function isNameInvalid(name: string): boolean {
  return !routineNameSchema.safeParse(name).success;
}

export function toCreateRoutineRequest(name: string, operationId: string): CreateRoutineRequest {
  return { name: routineNameSchema.parse(name), operationId };
}

export function readNameError(name: string): string {
  const parsed = routineNameSchema.safeParse(name);
  return parsed.error?.issues[0]?.message ?? 'Enter a valid name.';
}

export function createRoutineSaveRequest(routineApi: RoutineCreateApiInterface) {
  return fromCallback<RoutineSaveEvent, CreateRoutineRequest>(({ input, sendBack }) => {
    const controller = new AbortController();
    const answer = attemptRoutineSave(routineApi, input, controller.signal);
    void answer.then(sendBack);

    return () => controller.abort();
  });
}

async function attemptRoutineSave(
  routineApi: RoutineCreateApiInterface,
  request: CreateRoutineRequest,
  signal: AbortSignal
): Promise<RoutineSaveEvent> {
  try {
    const result = await routineApi.createRoutine(request, signal);
    return toSaveEvent(result);
  } catch {
    return { type: 'saveUnconfirmed' };
  }
}

function toSaveEvent(result: CreateRoutineResult): RoutineSaveEvent {
  if (result.type === 'created') {
    return { type: 'saved', routine: result.routine };
  }

  return { type: 'saveRefused', rejection: result.rejection };
}
