import { assertEvent, assign, fromCallback, setup } from 'xstate';

import { listLoadStates } from '../list-load/list-load.states';
import type {
  RoutineApiInterface,
  RoutineScreenEvent,
  RoutineScreenMachineTypes,
  RoutineScreenPieceInput,
} from './routine-screen.domain';

export function createRoutineScreenMachine(routineApi: RoutineApiInterface) {
  return setup({
    types: {} as RoutineScreenMachineTypes,
    actors: { loadList: createRoutineLoadRequest(routineApi) },
    actions: { recordLoadedList: assign(toLoadedContents) },
  }).createMachine({
    context: { routines: [] },
    initial: 'loading',
    states: listLoadStates,
  });
}

function toLoadedContents({ event }: RoutineScreenPieceInput) {
  assertEvent(event, 'loaded');
  return { routines: event.routines.filter(routine => !routine.isArchived) };
}

function createRoutineLoadRequest(routineApi: RoutineApiInterface) {
  return fromCallback<RoutineScreenEvent>(({ sendBack }) => {
    const controller = new AbortController();
    const answer = attemptRoutineLoad(routineApi, controller.signal);
    void answer.then(sendBack);

    return () => controller.abort();
  });
}

async function attemptRoutineLoad(
  routineApi: RoutineApiInterface,
  signal: AbortSignal
): Promise<RoutineScreenEvent> {
  try {
    const routines = await routineApi.listRoutines(signal);
    return { type: 'loaded', routines };
  } catch {
    return { type: 'loadFailed' };
  }
}
