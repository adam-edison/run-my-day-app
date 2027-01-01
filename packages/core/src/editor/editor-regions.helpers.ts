import { and, not, or, stateIn } from 'xstate';

import { longestRetryDelayMilliseconds } from '../task-editor/task-editor-delays.domain';
import type { RetryInput } from './editor.domain';

export function toRetryDelay({ context }: RetryInput): number {
  const delay = 1000 * 2 ** context.retryCount;
  return Math.min(delay, longestRetryDelayMilliseconds);
}

export function toAutosaveGuards(machineId: string) {
  const isSaved = stateIn(`#${machineId}.open.autosave.saved`);
  const isInvalid = stateIn(`#${machineId}.open.autosave.invalid`);
  const isUnsent = or([
    stateIn(`#${machineId}.open.autosave.retrying`),
    stateIn(`#${machineId}.open.autosave.refused`),
  ]);
  const leaveDialogStates = {
    closed: {
      always: [
        {
          guard: and(['isLeaving', isInvalid]),
          target: 'confirmingLeave',
          actions: 'clearLeaving',
        },
        { guard: and(['isLeaving', isUnsent]), target: `#${machineId}.done` },
      ],
      on: {
        leaveRequested: [
          { guard: isInvalid, target: 'confirmingLeave' },
          { guard: isUnsent, target: `#${machineId}.done` },
        ],
      },
    },
    confirmingLeave: {
      always: { guard: not(isInvalid), target: `#${machineId}.done` },
      on: { leaveCanceled: 'closed', changesDiscarded: `#${machineId}.done` },
    },
  } as const;
  return { isSaved, leaveDialogStates };
}

export function toArchiveDialogStates(machineId: string) {
  const { leaveDialogStates } = toAutosaveGuards(machineId);
  return {
    ...leaveDialogStates,
    closed: {
      ...leaveDialogStates.closed,
      on: { ...leaveDialogStates.closed.on, archiveRequested: 'confirmingArchive' },
    },
  } as const;
}

export function toLoadingStates<Load extends string, Input>(load: Load, input: Input) {
  const loadAgain = { target: 'loading', actions: 'clearErrors' } as const;
  return {
    loading: {
      invoke: { src: load, input },
      on: {
        loaded: { target: 'open', actions: 'recordLoadedDraft' },
        loadRefused: { target: 'loadFailed', actions: 'recordRefusal' },
        loadFailed: 'loadFailed',
        refreshed: { target: 'loading', reenter: true },
      },
    },
    loadFailed: { on: { retried: loadAgain, refreshed: loadAgain } },
  } as const;
}

export function toEntriesRegion() {
  return {
    initial: 'editing',
    states: {
      editing: {
        on: {
          entryMoved: { guard: 'isUnlocked', actions: 'raiseMove' },
          dragStarted: { guard: 'isUnlocked', target: 'dragging' },
          selectStarted: { guard: 'isUnlocked', target: 'selecting', actions: 'clearSelection' },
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
      selecting: {
        on: {
          entryToggled: { actions: 'toggleSelection' },
          allSelected: { actions: 'selectAll' },
          noneSelected: { actions: 'clearSelection' },
          selectedRemoved: { actions: ['raiseRemoval', 'clearSelection'] },
          selectEnded: [
            {
              guard: 'hasHeldRefresh',
              target: 'editing',
              actions: ['clearSelection', 'raiseHeldRefresh'],
            },
            { target: 'editing', actions: 'clearSelection' },
          ],
        },
      },
    },
  } as const;
}

const heldRefresh = { guard: 'isHolding', actions: 'holdRefresh' } as const;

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
        { target: '.resuming', actions: 'recordDraft' },
      ],
      itemRefreshed: [heldRefresh, { actions: 'recordRefreshed' }],
      saveRefused: { target: '.refused', actions: 'recordRefusal' },
    },
    states: {
      saved: {
        always: { guard: 'isLeaving', target: done },
        on: { leaveRequested: done },
      },
      waiting: {
        after: { typedChangeSaveDelay: 'resuming' },
        on: {
          draftChanged: {
            guard: 'isValidTypedChange',
            target: 'waiting',
            reenter: true,
            actions: 'recordDraft',
          },
          leaveRequested: { target: 'resuming', actions: 'markLeaving' },
        },
      },
      saving: {
        entry: 'recordSaving',
        invoke: { src: save, input },
        on: {
          draftChanged: { actions: 'recordDraft' },
          leaveRequested: { actions: 'markLeaving' },
          saved: { target: 'resuming', actions: 'recordSaved' },
          saveRefused: { target: 'refused', actions: 'recordRefusal' },
          saveUnconfirmed: 'retrying',
        },
      },
      resuming: {
        always: [
          { guard: 'isNothingUnsent', target: 'saved' },
          { guard: 'isDraftInvalid', target: 'invalid' },
          { target: 'saving' },
        ],
      },
      invalid: {
        on: {
          itemRefreshed: [heldRefresh, { target: 'resuming', actions: 'recordRefreshed' }],
        },
      },
      retrying: { after: { retryDelay: 'resuming' }, exit: 'countRetry' },
      refused: {},
    },
  } as const;
}
