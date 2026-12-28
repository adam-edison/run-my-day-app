import { or, stateIn } from 'xstate';

import { toArchiveDialogStates, toAutosaveGuards } from '../editor/editor-regions.helpers';
import { readBlockIdRequest } from './block-editor-contents.helpers';

const archiveDialogStates = toArchiveDialogStates('blockEditor');

const { isSaved } = toAutosaveGuards('blockEditor');

const isUnsavable = or([
  stateIn('#blockEditor.open.autosave.invalid'),
  stateIn('#blockEditor.open.autosave.refused'),
]);

const archiveAnswers = {
  archiveSaved: { target: '#blockEditor.done', actions: 'recordFinished' },
  archiveRefused: { target: 'closed', actions: 'recordRefusal' },
  archiveUnconfirmed: { target: 'closed', actions: 'recordUnconfirmed' },
} as const;

export const entriesRegion = {
  initial: 'editing',
  states: {
    editing: {
      on: {
        entryMoved: { guard: 'isUnlocked', actions: 'raiseMove' },
        dragStarted: { guard: 'isUnlocked', target: 'dragging' },
      },
    },
    dragging: {
      on: {
        entryMoved: { actions: 'raiseMove' },
        dragEnded: [
          { guard: 'hasHeldRefresh', target: 'editing', actions: 'raiseHeldRefresh' },
          { target: 'editing' },
        ],
      },
    },
  },
} as const;

export const refreshingRegion = {
  initial: 'idle',
  states: {
    idle: { on: { refreshed: 'loading' } },
    loading: {
      invoke: { src: 'refreshBlock', input: readBlockIdRequest },
      on: {
        refreshed: { target: 'loading', reenter: true },
        itemRefreshed: 'idle',
        refreshFailed: 'idle',
      },
    },
  },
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
        sending: { invoke: { src: 'archiveBlock', input: readBlockIdRequest } },
      },
      on: archiveAnswers,
    },
    restoring: {
      invoke: { src: 'restoreBlock', input: readBlockIdRequest },
      on: archiveAnswers,
    },
  },
} as const;
