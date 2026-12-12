import { assign, raise, setup } from 'xstate';

import {
  copyEventSteps,
  isDraftInvalid,
  isEventDraftInvalid,
  isTypedChange,
  toClearedContents,
  toDraftChangedEvent,
  toDraftContents,
  toLoadedContents,
  toRefusalContents,
  toRetryDelay,
  toSavedContents,
  toSavingContents,
} from './task-editor-autosave.helpers';
import {
  attemptTaskDelete,
  attemptTaskLoad,
  attemptTaskSave,
  createTaskEditorRequest,
} from './task-editor-requests.helpers';
import { toAllSelected, toToggledSelection } from './task-editor-selection.helpers';
import {
  type TaskEditorApiInterface,
  type TaskEditorEffects,
  type TaskEditorMachineTypes,
  typedChangeSaveDelayMilliseconds,
} from './task-editor.domain';

export function setupTaskEditor(taskApi: TaskEditorApiInterface, effects: TaskEditorEffects) {
  return setup({
    types: {} as TaskEditorMachineTypes,
    actors: {
      loadTask: createTaskEditorRequest(taskApi, attemptTaskLoad),
      saveTask: createTaskEditorRequest(taskApi, attemptTaskSave),
      deleteTask: createTaskEditorRequest(taskApi, attemptTaskDelete),
    },
    delays: { typedChangeSaveDelay: typedChangeSaveDelayMilliseconds, retryDelay: toRetryDelay },
    guards: {
      isDraftInvalid,
      isEventDraftInvalid,
      isTypedChange,
      isLeaving: ({ context }) => context.isLeaving,
      hasPendingChange: ({ context }) => context.hasPendingChange,
    },
    actions: {
      copySteps: input => copyEventSteps(effects, input),
      raiseChange: raise(toDraftChangedEvent),
      clearErrors: assign(toClearedContents),
      recordDraft: assign(toDraftContents),
      recordLoadedDraft: assign(toLoadedContents),
      recordSaving: assign(toSavingContents),
      recordSaved: assign(toSavedContents),
      markPendingChange: assign({ hasPendingChange: true }),
      markLeaving: assign({ isLeaving: true }),
      clearLeaving: assign({ isLeaving: false }),
      countRetry: assign({ retryCount: ({ context }) => context.retryCount + 1 }),
      recordRefusal: assign(toRefusalContents),
      recordDeleteUnconfirmed: assign({ unconfirmedChange: 'delete' }),
      recordLastStepKept: assign({ stepsError: 'A task needs at least one step.' }),
      clearSelection: assign({ selectedKeys: [] }),
      toggleSelection: assign(toToggledSelection),
      selectAll: assign(toAllSelected),
    },
  });
}
