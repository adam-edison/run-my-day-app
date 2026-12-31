import { assertEvent, assign, setup } from 'xstate';

import {
  createLabelChangeRequest,
  toChangedDraft,
  toDeleteChange,
  toMoveChange,
  toNextColor,
  toNextDraft,
  toOpenedDelete,
  toOpenedDraft,
  toRequestedDraft,
  toSaveChange,
} from './label-manage.helpers';
import type {
  LabelChangeApiInterface,
  LabelManageEffects,
  LabelManageMachineTypes,
} from './label-screen.domain';

export function createLabelManageMachine(
  labelApi: LabelChangeApiInterface,
  effects: LabelManageEffects
) {
  return setup({
    types: {} as LabelManageMachineTypes,
    actors: { changeLabels: createLabelChangeRequest(labelApi) },
    guards: {
      isDraftOpen: ({ context }) => context.draft !== null,
      isDeleteOpen: ({ context }) => context.deletedLabel !== null,
      isNextWanted: ({ context }) => context.nextColor !== null,
    },
    actions: {
      openDraft: assign(toOpenedDraft),
      changeDraft: assign(toChangedDraft),
      closeDraft: assign({ draft: null, draftProblem: null }),
      openDelete: assign(toOpenedDelete),
      closeDelete: assign({ deletedLabel: null, deleteProblem: null }),
      recordRequestedDraft: assign(toRequestedDraft),
      recordNextColor: assign(toNextColor),
      openNextDraft: assign(toNextDraft),
      recordSave: assign(toSaveChange),
      recordMove: assign(toMoveChange),
      recordDelete: assign(toDeleteChange),
      recordDraftProblem: assign(({ event }) => {
        assertEvent(event, 'changeRefused');
        return { draftProblem: event.problem };
      }),
      recordDeleteProblem: assign(({ event }) => {
        assertEvent(event, 'changeRefused');
        return { deleteProblem: event.problem };
      }),
      finishSave: ({ event }) => {
        assertEvent(event, 'labelSaved');
        effects.finishSave(event.label);
      },
      finishRefusedMove: ({ context: { change }, event }) => {
        assertEvent(event, 'changeRefused');

        if (change?.type === 'move') {
          effects.finishRefusedMove(event.problem, change.kind);
        }
      },
    },
  }).createMachine({
    context: {
      draft: null,
      draftProblem: null,
      deletedLabel: null,
      deleteProblem: null,
      nextColor: null,
      change: null,
    },
    initial: 'ready',
    states: {
      ready: {
        on: {
          draftOpened: { actions: 'openDraft' },
          draftChanged: { actions: 'changeDraft' },
          draftClosed: { actions: 'closeDraft' },
          deleteOpened: { actions: 'openDelete' },
          deleteClosed: { actions: 'closeDelete' },
          createRequested: { target: 'saving', actions: ['recordRequestedDraft', 'recordSave'] },
          saveRequested: {
            guard: 'isDraftOpen',
            target: 'saving',
            actions: ['recordNextColor', 'recordSave'],
          },
          moveRequested: { target: 'moving', actions: 'recordMove' },
          deleteConfirmed: { guard: 'isDeleteOpen', target: 'deleting', actions: 'recordDelete' },
        },
      },
      saving: {
        invoke: { src: 'changeLabels', input: ({ context }) => context.change },
        on: {
          labelSaved: { target: 'ready', actions: ['openNextDraft', 'finishSave'] },
          draftChanged: { guard: 'isNextWanted', actions: 'changeDraft' },
          changeRefused: { target: 'ready', actions: 'recordDraftProblem' },
        },
      },
      moving: {
        invoke: { src: 'changeLabels', input: ({ context }) => context.change },
        on: {
          labelMoved: 'ready',
          changeRefused: { target: 'ready', actions: 'finishRefusedMove' },
        },
      },
      deleting: {
        invoke: { src: 'changeLabels', input: ({ context }) => context.change },
        on: {
          labelDeleted: { target: 'ready', actions: 'closeDelete' },
          changeRefused: { target: 'ready', actions: 'recordDeleteProblem' },
        },
      },
    },
  });
}
