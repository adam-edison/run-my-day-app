import { assertEvent, assign, setup } from 'xstate';

import {
  type CapturedItem,
  type CreateNamedItem,
  initialNameCaptureContents,
  type NameCaptureEffects,
  type NameCaptureMachineTypes,
  type NameCapturePieceInput,
} from './name-capture.domain';
import {
  createNameCaptureRequest,
  isNameInvalid,
  readNameError,
  toNameCaptureRequest,
} from './name-capture.helpers';

export function createNameCaptureMachine(createItem: CreateNamedItem, effects: NameCaptureEffects) {
  return setup({
    types: {} as NameCaptureMachineTypes,
    actors: { createItem: createNameCaptureRequest(createItem) },
    guards: { nameInvalid: isSubmittedNameInvalid },
    actions: {
      clearErrors: assign({ nameError: null, saveRejection: null, isSaveUnconfirmed: false }),
      recordNameError: assign(toNameErrorContents),
      recordNameRefusal: assign(toNameRefusalContents),
      recordRequest: assign(toRequestContents),
      recordSaveRefusal: assign(toSaveRefusalContents),
      recordUnconfirmedSave: assign(toUnconfirmedContents),
      forgetUnconfirmedSave: assign({ unconfirmedRequest: null }),
      finishCapture: input => {
        const item = toCapturedItem(input);
        effects.finishCapture(item);
      },
      refreshItems: () => effects.refreshItems(),
    },
  }).createMachine({
    context: initialNameCaptureContents,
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
        invoke: { src: 'createItem', input: ({ context }) => context.request },
        on: {
          saved: { target: 'ready', actions: ['forgetUnconfirmedSave', 'finishCapture'] },
          nameRefused: { target: 'ready', actions: 'recordNameRefusal' },
          saveRefused: { target: 'ready', actions: 'recordSaveRefusal' },
          saveUnconfirmed: {
            target: 'ready',
            actions: ['recordUnconfirmedSave', 'refreshItems'],
          },
        },
      },
    },
  });
}

function isSubmittedNameInvalid({ event }: NameCapturePieceInput): boolean {
  assertEvent(event, 'submitted');
  return isNameInvalid(event.name);
}

function toNameErrorContents({ event }: NameCapturePieceInput) {
  assertEvent(event, 'submitted');
  return { nameError: readNameError(event.name) };
}

function toNameRefusalContents({ event }: NameCapturePieceInput) {
  assertEvent(event, 'nameRefused');
  return { nameError: event.message };
}

function toRequestContents({ context, event }: NameCapturePieceInput) {
  assertEvent(event, 'submitted');
  const { unconfirmedRequest } = context;
  const request = toNameCaptureRequest(event.name, event.operationId);
  const isSameItem = unconfirmedRequest !== null && unconfirmedRequest.name === request.name;
  return {
    request: isSameItem ? unconfirmedRequest : request,
    afterAdd: event.afterAdd,
  };
}

function toUnconfirmedContents({ context }: NameCapturePieceInput) {
  return { unconfirmedRequest: context.request, isSaveUnconfirmed: true };
}

function toCapturedItem({ context, event }: NameCapturePieceInput): CapturedItem {
  assertEvent(event, 'saved');
  return { id: event.id, name: context.request.name, afterAdd: context.afterAdd };
}

function toSaveRefusalContents({ event }: NameCapturePieceInput) {
  assertEvent(event, 'saveRefused');
  return { saveRejection: event.rejection };
}
