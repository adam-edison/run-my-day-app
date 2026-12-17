import { and, assign, not, or, raise, setup, stateIn } from 'xstate';

import { toRetryDelay } from '../editor/editor-regions.helpers';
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
  toRefreshedProgressContents,
  toSavedContents,
} from './task-editor-autosave.helpers';
import {
  hasRedo,
  hasUndo,
  isEditingOpen,
  isRedoDraft,
  isUndoDraft,
  isHistoryChange,
  isMovingBackChange,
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
  attemptProgressRestore,
  attemptTaskDelete,
  attemptTaskSave,
  createTaskEditorRequest,
  createTaskLoadRequest,
} from './task-editor-requests.helpers';
import {
  isRedoMark,
  toPendingActionContents,
  toRecordedProgress,
  toReplayedActionContents,
  toStepFoundDoneContents,
  toStepMarkedDoneContents,
} from './task-editor-step-done.helpers';
import { toAllSelected, toToggledSelection } from './task-editor-selection.helpers';
import { isRecurringCompletion, toCompletionContents } from './task-editor-completion.helpers';
import {
  completionMoveDelayMilliseconds,
  type TaskEditorApis,
  type TaskEditorEffects,
  type TaskEditorMachineTypes,
  typedChangeSaveDelayMilliseconds,
} from './task-editor.domain';

const isProgressSettled = and([isSaved, stateIn('#taskEditor.open.progress.idle')]);

export function setupTaskEditor(apis: TaskEditorApis, effects: TaskEditorEffects) {
  const { taskApi } = apis;
  return setup({
    types: {} as TaskEditorMachineTypes,
    actors: {
      loadTask: createTaskLoadRequest(apis),
      saveTask: createTaskEditorRequest(taskApi, attemptTaskSave),
      markStepDone: createTaskEditorRequest(taskApi, attemptStepDone),
      completeTask: createTaskEditorRequest(taskApi, attemptTaskComplete),
      restoreProgress: createTaskEditorRequest(taskApi, attemptProgressRestore),
      deleteTask: createTaskEditorRequest(taskApi, attemptTaskDelete),
    },
    delays: {
      typedChangeSaveDelay: typedChangeSaveDelayMilliseconds,
      retryDelay: toRetryDelay,
      completionMoveDelay: completionMoveDelayMilliseconds,
    },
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
      isMovingBackChange,
      isRedoMark,
      isRecurringCompletion,
    },
    actions: {
      copySteps: input => copyEventSteps(effects, input),
      raiseChange: raise(toDraftChangedEvent),
      clearErrors: assign(toClearedContents),
      recordDraft: assign(toDraftContents),
      recordLoadedDraft: assign(toLoadedContents),
      recordSaving: assign({ hasPendingChange: false }),
      recordSaved: assign(toSavedContents),
      recordRefreshedProgress: assign(toRefreshedProgressContents),
      markPendingChange: assign({ hasPendingChange: true }),
      markLeaving: assign({ isLeaving: true }),
      clearLeaving: assign({ isLeaving: false }),
      countRetry: assign({ retryCount: ({ context }) => context.retryCount + 1 }),
      recordRefusal: assign(toRefusalContents),
      recordDeleteUnconfirmed: assign({ unconfirmedChange: 'delete' }),
      recordStepMarkedDone: assign(toStepMarkedDoneContents),
      recordStepFoundDone: assign(toStepFoundDoneContents),
      recordCompletion: assign(toCompletionContents),
      recordProgressHistory: assign(toRecordedProgress),
      recordPendingAction: assign(toPendingActionContents),
      recordReplayedAction: assign(toReplayedActionContents),
      recordStepDoneUnconfirmed: assign({ unconfirmedChange: 'stepDone' }),
      recordCompleteUnconfirmed: assign({ unconfirmedChange: 'complete' }),
      recordRestoreUnconfirmed: assign({ unconfirmedChange: 'restore' }),
      recordLastStepKept: assign({ stepsError: 'A task needs at least one step.' }),
      clearSelection: assign({ selectedKeys: [] }),
      toggleSelection: assign(toToggledSelection),
      selectAll: assign(toAllSelected),
      recordHistory: assign(toRecordedHistory),
      clearHistory: assign({ undoEntries: [], redoEntries: [], typingField: null }),
      raiseUndo: raise(toUndoChangeEvent),
      recordUndo: assign(toUndoneContents),
      raiseRedo: raise(toRedoChangeEvent),
      recordRedo: assign(toRedoneContents),
    },
  });
}
