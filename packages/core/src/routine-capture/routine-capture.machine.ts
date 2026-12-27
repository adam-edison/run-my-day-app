import { assertEvent, assign, setup } from 'xstate';

import {
  createRoutineSaveRequest,
  isNameInvalid,
  readNameError,
  toCreateRoutineRequest,
} from '../routine/routine-save.helpers';
import type { RoutineCreateApiInterface } from '../routine/routine.domain';
import {
  type CapturedRoutine,
  initialRoutineCaptureContents,
  type RoutineCaptureEffects,
  type RoutineCaptureMachineTypes,
  type RoutineCapturePieceInput,
} from './routine-capture.domain';

export function createRoutineCaptureMachine(
  routineApi: RoutineCreateApiInterface,
  effects: RoutineCaptureEffects
) {
  return setup({
    types: {} as RoutineCaptureMachineTypes,
    actors: { createRoutine: createRoutineSaveRequest(routineApi) },
    guards: { nameInvalid: isSubmittedNameInvalid },
    actions: {
      clearErrors: assign({ nameError: null, saveRejection: null, isSaveUnconfirmed: false }),
      recordNameError: assign(toNameErrorContents),
      recordRequest: assign(toRequestContents),
      recordSaveRefusal: assign(toSaveRefusalContents),
      recordUnconfirmedSave: assign(toUnconfirmedContents),
      forgetUnconfirmedSave: assign({ unconfirmedRequest: null }),
      finishCapture: input => {
        const routine = toCapturedRoutine(input);
        effects.finishCapture(routine);
      },
      refreshRoutines: () => effects.refreshRoutines(),
    },
  }).createMachine({
    context: initialRoutineCaptureContents,
    initial: 'ready',
    states: {
      ready: {
        on: {
          nameChanged: { actions: 'clearErrors' },
          submitted: [
            { guard: 'nameInvalid', actions: 'recordNameError' },
            { target: 'saving', actions: ['clearErrors', 'recordRequest'] },
          ],
        },
      },
      saving: {
        invoke: { src: 'createRoutine', input: ({ context }) => context.request },
        on: {
          saved: { target: 'ready', actions: ['forgetUnconfirmedSave', 'finishCapture'] },
          saveRefused: { target: 'ready', actions: 'recordSaveRefusal' },
          saveUnconfirmed: {
            target: 'ready',
            actions: ['recordUnconfirmedSave', 'refreshRoutines'],
          },
        },
      },
    },
  });
}

function isSubmittedNameInvalid({ event }: RoutineCapturePieceInput): boolean {
  assertEvent(event, 'submitted');
  return isNameInvalid(event.name);
}

function toNameErrorContents({ event }: RoutineCapturePieceInput) {
  assertEvent(event, 'submitted');
  return { nameError: readNameError(event.name) };
}

function toRequestContents({ context, event }: RoutineCapturePieceInput) {
  assertEvent(event, 'submitted');
  const { unconfirmedRequest } = context;
  const request = toCreateRoutineRequest(event.name, event.operationId);
  const isSameRoutine = unconfirmedRequest !== null && unconfirmedRequest.name === request.name;
  return {
    request: isSameRoutine ? unconfirmedRequest : request,
    isEditorWanted: event.isEditorWanted,
  };
}

function toUnconfirmedContents({ context }: RoutineCapturePieceInput) {
  return { unconfirmedRequest: context.request, isSaveUnconfirmed: true };
}

function toCapturedRoutine({ context, event }: RoutineCapturePieceInput): CapturedRoutine {
  assertEvent(event, 'saved');
  return { id: event.routine.id, isEditorWanted: context.isEditorWanted };
}

function toSaveRefusalContents({ event }: RoutineCapturePieceInput) {
  assertEvent(event, 'saveRefused');
  return { saveRejection: event.rejection };
}
