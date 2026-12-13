import { and, assign, not, or, raise, setup, stateIn } from 'xstate';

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
  isRedoDraft,
  isUndoDraft,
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
  attemptOccurrenceSkip,
  attemptTaskComplete,
  attemptProgressRestore,
  attemptTaskDelete,
  attemptTaskLoad,
  attemptTaskSave,
  createTaskEditorRequest,
} from './task-editor-requests.helpers';
import {
  isRedoMark,
  isRedoSkip,
  toPendingActionContents,
  toRecordedProgress,
  toReplayedActionContents,
  toStepMarkedDoneContents,
} from './task-editor-step-done.helpers';
import { toAllSelected, toToggledSelection } from './task-editor-selection.helpers';
import {
  type TaskEditorEffects,
  type TaskEditorMachineTypes,
  typedChangeSaveDelayMilliseconds,
} from './task-editor.domain';
import type { TaskEditorApiInterface } from './task-editor-api.domain';

const isProgressSettled = and([isSaved, stateIn('#taskEditor.open.progress.idle')]);

export function setupTaskEditor(taskApi: TaskEditorApiInterface, effects: TaskEditorEffects) {
  return setup({
    types: {} as TaskEditorMachineTypes,
    actors: {
      loadTask: createTaskEditorRequest(taskApi, attemptTaskLoad),
      saveTask: createTaskEditorRequest(taskApi, attemptTaskSave),
      markStepDone: createTaskEditorRequest(taskApi, attemptStepDone),
      completeTask: createTaskEditorRequest(taskApi, attemptTaskComplete),
      skipOccurrence: createTaskEditorRequest(taskApi, attemptOccurrenceSkip),
      restoreProgress: createTaskEditorRequest(taskApi, attemptProgressRestore),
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
      canUndo: and([hasUndo, isEditingOpen, or([isUndoDraft, isProgressSettled])]),
      canRedo: and([hasRedo, isEditingOpen, or([isRedoDraft, isProgressSettled])]),
      isIgnoredChange: or([isHistoryChange, isUnchangedDraft]),
      isSameTypedField,
      isRedoMark,
      isRedoSkip,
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
      recordProgressHistory: assign(toRecordedProgress),
      recordPendingAction: assign(toPendingActionContents),
      recordReplayedAction: assign(toReplayedActionContents),
      recordStepDoneUnconfirmed: assign({ unconfirmedChange: 'stepDone' }),
      recordCompleteUnconfirmed: assign({ unconfirmedChange: 'complete' }),
      recordSkipUnconfirmed: assign({ unconfirmedChange: 'skip' }),
      recordRestoreUnconfirmed: assign({ unconfirmedChange: 'restore' }),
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
