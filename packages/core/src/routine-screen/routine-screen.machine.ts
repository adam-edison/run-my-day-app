import type { CreateItemResult } from '../list-screen/list-screen.domain';
import { createListScreenMachine } from '../list-screen/list-screen.machine';
import {
  type CreateRoutineRequest,
  createRoutineRequestSchema,
  type Routine,
  type RoutineRejection,
} from '../routine/routine.domain';
import type { RoutineApiInterface, RoutineScreenEffects } from './routine-screen.domain';

export function createRoutineScreenMachine(
  routineApi: RoutineApiInterface,
  effects: RoutineScreenEffects
) {
  return createListScreenMachine<Routine, CreateRoutineRequest, RoutineRejection>({
    loadItems: signal => routineApi.listRoutines(signal),
    createItem: (request, signal) => createRoutine(routineApi, request, signal),
    parseText: name => createRoutineRequestSchema.safeParse({ name }),
    clearText: () => effects.clearName(),
  });
}

async function createRoutine(
  routineApi: RoutineApiInterface,
  request: CreateRoutineRequest,
  signal: AbortSignal
): Promise<CreateItemResult<Routine, RoutineRejection>> {
  const result = await routineApi.createRoutine(request, signal);
  return result.type === 'created' ? { type: 'created', item: result.routine } : result;
}
