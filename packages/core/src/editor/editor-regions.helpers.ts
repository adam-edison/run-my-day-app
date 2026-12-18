import { and, or, stateIn } from 'xstate';

import { longestRetryDelayMilliseconds } from '../task-editor/task-editor-delays.domain';
import type { RetryInput } from './editor.domain';

export function toRetryDelay({ context }: RetryInput): number {
  const delay = 1000 * 2 ** context.retryCount;
  return Math.min(delay, longestRetryDelayMilliseconds);
}

export function toAutosaveGuards(machineId: string) {
  const isSaved = stateIn(`#${machineId}.open.autosave.saved`);
  const isUnsaved = or([
    stateIn(`#${machineId}.open.autosave.invalid`),
    stateIn(`#${machineId}.open.autosave.retrying`),
    stateIn(`#${machineId}.open.autosave.refused`),
  ]);
  const leaveDialogStates = {
    closed: {
      always: {
        guard: and(['isLeaving', isUnsaved]),
        target: 'confirmingLeave',
        actions: 'clearLeaving',
      },
      on: { leaveRequested: { guard: isUnsaved, target: 'confirmingLeave' } },
    },
    confirmingLeave: {
      always: { guard: isSaved, target: `#${machineId}.done` },
      on: { leaveCanceled: 'closed', changesDiscarded: `#${machineId}.done` },
    },
  } as const;
  return { isSaved, isUnsaved, leaveDialogStates };
}

export function withDeleteStops<Region extends ReturnType<typeof toAutosaveRegion>>(
  region: Region
) {
  return {
    ...region,
    on: {
      ...region.on,
      deleteConfirmed: '.stopped',
      deleteRefused: '.beforeDelete',
      deleteUnconfirmed: '.beforeDelete',
    },
    states: {
      ...region.states,
      stopped: { on: { draftChanged: {}, leaveRequested: {} } },
      beforeDelete: { type: 'history' },
    },
  } as const;
}

export function toDeleteDialogRegion<Delete extends string, Input>(
  machineId: string,
  deleteSource: Delete,
  input: Input
) {
  const { leaveDialogStates } = toAutosaveGuards(machineId);
  return {
    initial: 'closed',
    states: {
      ...leaveDialogStates,
      closed: {
        ...leaveDialogStates.closed,
        on: { ...leaveDialogStates.closed.on, deleteRequested: 'confirmingDelete' },
      },
      confirmingDelete: {
        on: {
          deleteCanceled: 'closed',
          deleteConfirmed: { target: 'deleting', actions: 'clearErrors' },
        },
      },
      deleting: {
        invoke: { src: deleteSource, input },
        on: {
          deleted: `#${machineId}.done`,
          deleteRefused: { target: 'closed', actions: 'recordRefusal' },
          deleteUnconfirmed: { target: 'closed', actions: 'recordDeleteUnconfirmed' },
        },
      },
    },
  } as const;
}

export function toLoadingStates<Load extends string, Input>(load: Load, input: Input) {
  return {
    loading: {
      invoke: { src: load, input },
      on: {
        loaded: { target: 'open', actions: 'recordLoadedDraft' },
        loadRefused: { target: 'loadFailed', actions: 'recordRefusal' },
        loadFailed: 'loadFailed',
      },
    },
    loadFailed: { on: { retried: { target: 'loading', actions: 'clearErrors' } } },
  } as const;
}

export function toAutosaveRegion<Done extends string, Save extends string, Input>(
  done: Done,
  save: Save,
  input: Input
) {
  return {
    initial: 'saved',
    on: {
      draftChanged: [
        { guard: 'isEventDraftInvalid', target: '.invalid', actions: 'recordDraft' },
        { guard: 'isTypedChange', target: '.waiting', actions: 'recordDraft' },
        { target: '.saving', actions: 'recordDraft' },
      ],
    },
    states: {
      saved: {
        always: { guard: 'isLeaving', target: done },
        on: { leaveRequested: done },
      },
      waiting: {
        after: { typedChangeSaveDelay: 'saving' },
        on: {
          draftChanged: {
            guard: 'isValidTypedChange',
            target: 'waiting',
            reenter: true,
            actions: 'recordDraft',
          },
          leaveRequested: { target: 'saving', actions: 'markLeaving' },
        },
      },
      saving: {
        entry: 'recordSaving',
        invoke: { src: save, input },
        on: {
          draftChanged: { actions: ['recordDraft', 'markPendingChange'] },
          leaveRequested: { actions: 'markLeaving' },
          saved: [
            { guard: 'hasPendingChange', target: 'resuming', actions: 'recordSaved' },
            { target: 'saved', actions: 'recordSaved' },
          ],
          saveRefused: { target: 'refused', actions: 'recordRefusal' },
          saveUnconfirmed: 'retrying',
        },
      },
      resuming: {
        always: [{ guard: 'isDraftInvalid', target: 'invalid' }, { target: 'saving' }],
      },
      invalid: {},
      retrying: { after: { retryDelay: 'resuming' }, exit: 'countRetry' },
      refused: {},
    },
  } as const;
}
