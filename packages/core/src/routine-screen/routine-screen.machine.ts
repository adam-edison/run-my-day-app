import { assertEvent, assign, fromCallback, setup } from 'xstate';

import {
  createRoutineSaveRequest,
  isNameInvalid,
  readNameError,
  toCreateRoutineRequest,
} from '../routine/routine-save.helpers';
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
    guards: {
      nameInvalid: isSubmittedNameInvalid,
      hasRefreshWaiting: ({ context }) => context.isRefreshWaiting,
    },
    actions: {
      recordLoadedRoutines: assign(toLoadedContents),
      clearNameErrors: assign({ nameError: null, saveRejection: null }),
      recordNameError: assign(toNameErrorContents),
      recordRequest: assign(toRequestContents),
      recordSavedRoutine: assign(toSavedContents),
      recordSaveRefusal: assign(toSaveRefusalContents),
      clearName: () => effects.clearName(),
      holdRefresh: assign({ isRefreshWaiting: true }),
      dropHeldRefresh: assign({ isRefreshWaiting: false }),
    },
  }).createMachine({
    context: initialRoutineScreenContents,
    initial: 'loading',
    states: {
      loading: {
        entry: 'dropHeldRefresh',
        invoke: { src: 'loadRoutines' },
        on: {
          loaded: { target: 'ready', actions: 'recordLoadedRoutines' },
          loadFailed: 'loadFailed',
          refreshed: { target: 'loading', reenter: true },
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
          refreshed: { actions: 'holdRefresh' },
          saved: [
            {
              guard: 'hasRefreshWaiting',
              target: 'loading',
              actions: ['recordSavedRoutine', 'clearName'],
            },
            { target: 'ready', actions: ['recordSavedRoutine', 'clearName'] },
          ],
          saveRefused: [
            { guard: 'hasRefreshWaiting', target: 'loading', actions: 'recordSaveRefusal' },
            { target: 'ready', actions: 'recordSaveRefusal' },
          ],
          saveUnconfirmed: [
            { guard: 'hasRefreshWaiting', target: 'loading' },
            { target: 'saveUnconfirmed' },
          ],
        },
      },
      saveUnconfirmed: { on: { refreshed: 'loading' } },
    },
  });
}

function toLoadedContents({ event }: RoutineScreenPieceInput) {
  assertEvent(event, 'loaded');
  return { routines: event.routines.filter(routine => !routine.isArchived) };
}

function isSubmittedNameInvalid({ event }: RoutineScreenPieceInput): boolean {
  assertEvent(event, 'submitted');
  return isNameInvalid(event.name);
}

function toNameErrorContents({ event }: RoutineScreenPieceInput) {
  assertEvent(event, 'submitted');
  return { nameError: readNameError(event.name) };
}

function toRequestContents({ event }: RoutineScreenPieceInput) {
  assertEvent(event, 'submitted');
  return { request: toCreateRoutineRequest(event.name), saveRejection: null };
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
