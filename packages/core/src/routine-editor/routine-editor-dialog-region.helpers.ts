import { or, stateIn } from 'xstate';

import { toArchiveDialogStates, toAutosaveGuards } from '../editor/editor-regions.helpers';
import { readRoutineIdRequest } from './routine-editor-autosave.helpers';

const archiveDialogStates = toArchiveDialogStates('routineEditor');

const { isSaved } = toAutosaveGuards('routineEditor');

const isUnsavable = or([
  stateIn('#routineEditor.open.autosave.invalid'),
  stateIn('#routineEditor.open.autosave.refused'),
]);

const archiveAnswers = {
  archiveSaved: { target: 'closed', actions: 'recordArchiveSaved' },
  archiveRefused: { target: 'closed', actions: 'recordRefusal' },
  archiveUnconfirmed: { target: 'closed', actions: 'recordArchiveUnconfirmed' },
} as const;

export const dialogRegion = {
  initial: 'closed',
  states: {
    ...archiveDialogStates,
    closed: {
      ...archiveDialogStates.closed,
      on: {
        ...archiveDialogStates.closed.on,
        restoreRequested: { target: 'restoring', actions: 'clearErrors' },
      },
    },
    confirmingArchive: {
      on: {
        archiveCanceled: 'closed',
        archiveConfirmed: { target: 'archiving', actions: 'clearErrors' },
      },
    },
    archiving: {
      initial: 'awaitingSave',
      states: {
        awaitingSave: { always: { guard: or([isSaved, isUnsavable]), target: 'sending' } },
        sending: { invoke: { src: 'archiveRoutine', input: readRoutineIdRequest } },
      },
      on: archiveAnswers,
    },
    restoring: {
      invoke: { src: 'restoreRoutine', input: readRoutineIdRequest },
      on: archiveAnswers,
    },
  },
} as const;
