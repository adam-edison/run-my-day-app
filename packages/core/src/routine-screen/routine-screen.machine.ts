import { assertEvent, assign, fromCallback, setup } from 'xstate';

import { createRoutineSaveRequest, readNameError } from '../routine/routine-save.helpers';
import { type CreateRoutineRequest, routineNameSchema } from '../routine/routine.domain';
import {
  initialRoutineScreenContents,
  type RoutineApiInterface,
  type RoutineScreenEffects,
  type RoutineScreenEvent,
  type RoutineScreenMachineTypes,
  type RoutineScreenPieceInput,
} from './routine-screen.domain';

export function createRoutineScreenMachine(
  routineApi: RoutineApiInterface,
  effects: RoutineScreenEffects
) {
  return setup({
    types: {} as RoutineScreenMachineTypes,
    actors: {
      loadRoutines: createRoutineLoadRequest(routineApi),
      createRoutine: createRoutineSaveRequest(routineApi),
    },
    guards: { nameInvalid: isSubmittedNameInvalid },
    actions: {
      recordLoadedRoutines: assign(toLoadedContents),
      clearNameErrors: assign({ nameError: null, saveRejection: null }),
      recordNameError: assign(toNameErrorContents),
      recordRequest: assign(toRequestContents),
      recordSavedRoutine: assign(toSavedContents),
      recordSaveRefusal: assign(toSaveRefusalContents),
      clearName: () => effects.clearName(),
    },
  }).createMachine({
    context: initialRoutineScreenContents,
    initial: 'loading',
    states: {
      loading: {
        invoke: { src: 'loadRoutines' },
        on: {
          loaded: { target: 'ready', actions: 'recordLoadedRoutines' },
          loadFailed: 'loadFailed',
        },
      },
      loadFailed: { on: { refreshed: 'loading' } },
      ready: {
        on: {
          refreshed: 'loading',
          nameChanged: { actions: 'clearNameErrors' },
          submitted: [
            { guard: 'nameInvalid', actions: 'recordNameError' },
            { target: 'saving', actions: 'recordRequest' },
          ],
        },
      },
      saving: {
        invoke: { src: 'createRoutine', input: ({ context }) => context.request },
        on: {
          saved: { target: 'ready', actions: ['recordSavedRoutine', 'clearName'] },
          saveRefused: { target: 'ready', actions: 'recordSaveRefusal' },
          saveUnconfirmed: 'saveUnconfirmed',
        },
      },
      saveUnconfirmed: { on: { refreshed: 'loading' } },
    },
  });
}

function toLoadedContents({ event }: RoutineScreenPieceInput) {
  assertEvent(event, 'loaded');
  return { routines: event.routines };
}

function isSubmittedNameInvalid({ event }: RoutineScreenPieceInput): boolean {
  assertEvent(event, 'submitted');
  return !routineNameSchema.safeParse(event.name).success;
}

function toNameErrorContents({ event }: RoutineScreenPieceInput) {
  assertEvent(event, 'submitted');
  return { nameError: readNameError(event.name) };
}

function toRequestContents({ event }: RoutineScreenPieceInput) {
  assertEvent(event, 'submitted');
  const request: CreateRoutineRequest = { name: routineNameSchema.parse(event.name) };
  return { request, saveRejection: null };
}

function toSavedContents({ context, event }: RoutineScreenPieceInput) {
  assertEvent(event, 'saved');
  return { routines: [...context.routines, event.routine], nameError: null };
}

function toSaveRefusalContents({ event }: RoutineScreenPieceInput) {
  assertEvent(event, 'saveRefused');
  return { saveRejection: event.rejection };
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
