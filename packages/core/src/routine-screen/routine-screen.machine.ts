import { assertEvent, assign, fromCallback, setup } from 'xstate';

import type {
  RoutineApiInterface,
  RoutineScreenEvent,
  RoutineScreenMachineTypes,
  RoutineScreenPieceInput,
} from './routine-screen.domain';

export function createRoutineScreenMachine(routineApi: RoutineApiInterface) {
  return setup({
    types: {} as RoutineScreenMachineTypes,
    actors: { loadRoutines: createRoutineLoadRequest(routineApi) },
    actions: { recordLoadedRoutines: assign(toLoadedContents) },
  }).createMachine({
    context: { routines: [] },
    initial: 'loading',
    states: {
      loading: {
        invoke: { src: 'loadRoutines' },
        on: {
          loaded: { target: 'ready', actions: 'recordLoadedRoutines' },
          loadFailed: 'loadFailed',
          refreshed: { target: 'loading', reenter: true },
        },
      },
      loadFailed: { on: { refreshed: 'loading' } },
      ready: { on: { refreshed: 'loading' } },
    },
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
