import { and, assign, not, or, raise, setup } from 'xstate';

import {
  copyEventSteps,
  isDraftInvalid,
  isEventDraftInvalid,
  isSaved,
  isTypedChange,
  toClearedContents,
  toDraftChangedEvent,
  toDraftContents,
  toLoadedContents,
  toRefusalContents,
  toRetryDelay,
  toSavedContents,
} from './task-editor-autosave.helpers';
import {
  hasRedo,
  hasUndo,
  isEditingOpen,
  isHistoryChange,
  isSameTypedField,
  isUnchangedDraft,
  toRecordedHistory,
  toRedoChangeEvent,
  toRedoneContents,
  toUndoChangeEvent,
  toUndoneContents,
} from './task-editor-history.helpers';
import {
  attemptStepDone,
  attemptTaskComplete,
  attemptStepReopen,
  attemptTaskDelete,
  attemptTaskLoad,
  attemptTaskSave,
  createTaskEditorRequest,
} from './task-editor-requests.helpers';
import { toStepMarkedDoneContents } from './task-editor-step-done.helpers';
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
      markStepDone: createTaskEditorRequest(taskApi, attemptStepDone),
      completeTask: createTaskEditorRequest(taskApi, attemptTaskComplete),
      reopenStep: createTaskEditorRequest(taskApi, attemptStepReopen),
      deleteTask: createTaskEditorRequest(taskApi, attemptTaskDelete),
    },
    delays: { typedChangeSaveDelay: typedChangeSaveDelayMilliseconds, retryDelay: toRetryDelay },
    guards: {
      isDraftInvalid,
      isEventDraftInvalid,
      isSaved,
      isTypedChange,
      isValidTypedChange: and(['isTypedChange', not('isEventDraftInvalid')]),
      isLeaving: ({ context }) => context.isLeaving,
      hasPendingChange: ({ context }) => context.hasPendingChange,
      canUndo: and([hasUndo, isEditingOpen]),
      canRedo: and([hasRedo, isEditingOpen]),
      isIgnoredChange: or([isHistoryChange, isUnchangedDraft]),
      isSameTypedField,
    },
    actions: {
      copySteps: input => copyEventSteps(effects, input),
      raiseChange: raise(toDraftChangedEvent),
      clearErrors: assign(toClearedContents),
      recordDraft: assign(toDraftContents),
      recordLoadedDraft: assign(toLoadedContents),
      recordSaving: assign({ hasPendingChange: false }),
      recordSaved: assign(toSavedContents),
      markPendingChange: assign({ hasPendingChange: true }),
      markLeaving: assign({ isLeaving: true }),
      clearLeaving: assign({ isLeaving: false }),
      countRetry: assign({ retryCount: ({ context }) => context.retryCount + 1 }),
      recordRefusal: assign(toRefusalContents),
      recordDeleteUnconfirmed: assign({ unconfirmedChange: 'delete' }),
      recordStepMarkedDone: assign(toStepMarkedDoneContents),
      recordStepDoneUnconfirmed: assign({ unconfirmedChange: 'stepDone' }),
      recordCompleteUnconfirmed: assign({ unconfirmedChange: 'complete' }),
      recordReopenUnconfirmed: assign({ unconfirmedChange: 'reopen' }),
      recordLastStepKept: assign({ stepsError: 'A task needs at least one step.' }),
      clearSelection: assign({ selectedKeys: [] }),
      toggleSelection: assign(toToggledSelection),
      selectAll: assign(toAllSelected),
      recordHistory: assign(toRecordedHistory),
      raiseUndo: raise(toUndoChangeEvent),
      recordUndo: assign(toUndoneContents),
      raiseRedo: raise(toRedoChangeEvent),
      recordRedo: assign(toRedoneContents),
    },
  });
}
