import { and, assign, not, or, raise, setup, stateIn } from 'xstate';

import { toRetryDelay } from '../editor/editor-regions.helpers';
import { stepNeededMessage } from '../task/step-limits.domain';
import {
  copyEventSteps,
  isDraftInvalid,
  isEventDraftInvalid,
  isSaved,
  isTypedChange,
  toClearedContents,
  toArchiveChangeEvent,
  toDraftChangedEvent,
  toDraftContents,
  toLoadedContents,
  toRestoredChangeEvent,
  toRefusalContents,
} from './task-editor-autosave.helpers';
import {
  hasHeldRefresh,
  isHolding,
  isNothingUnsent,
  toHeldContents,
  toHeldRefreshEvent,
  toRefreshedContents,
  toSavedContents,
  toSendingContents,
} from './task-editor-merge.helpers';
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
  toJoinedHistory,
  toRecordedHistory,
  toRedoChangeEvent,
  toRedoneContents,
  toUndoChangeEvent,
  toUndoneContents,
} from './task-editor-history.helpers';
import {
  attemptCompletionUndo,
  attemptStepDone,
  attemptStepReady,
  attemptTaskComplete,
  attemptProgressRestore,
  attemptTaskSave,
  createTaskEditorRequest,
  createTaskLoadRequest,
} from './task-editor-requests.helpers';
import {
  isRedoMark,
  isRedoReady,
  toPendingActionContents,
  toRecordedProgress,
  toRefusedUndoContents,
  toReplayedActionContents,
  toStepFoundDoneContents,
  toStepMarkedDoneContents,
} from './task-editor-step-done.helpers';
import { toAllSelected, toToggledSelection } from './task-editor-selection.helpers';
import {
  isDueKeptCompletion,
  isRecurringCompletion,
  toCompletionContents,
} from './task-editor-completion.helpers';
import {
  completionMoveDelayMilliseconds,
  typedChangeSaveDelayMilliseconds,
} from './task-editor-delays.domain';
import type {
  TaskEditorApis,
  TaskEditorEffects,
  TaskEditorMachineTypes,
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
      setStepReady: createTaskEditorRequest(taskApi, attemptStepReady),
      completeTask: createTaskEditorRequest(taskApi, attemptTaskComplete),
      restoreProgress: createTaskEditorRequest(taskApi, attemptProgressRestore),
      undoCompletion: createTaskEditorRequest(taskApi, attemptCompletionUndo),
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
      isNothingUnsent,
      isHolding,
      hasHeldRefresh,
      canUndo: and([hasUndo, isEditingOpen, or([isUndoDraft, isProgressSettled])]),
      canRedo: and([hasRedo, isEditingOpen, or([isRedoDraft, isProgressSettled])]),
      isIgnoredChange: or([isHistoryChange, isUnchangedDraft]),
      isSameTypedField,
      isMovingBackChange,
      isRedoMark,
      isRedoReady,
      isDueKeptCompletion,
      isRecurringCompletion,
    },
    actions: {
      copySteps: input => copyEventSteps(effects, input),
      raiseChange: raise(toDraftChangedEvent),
      raiseRestored: raise(toRestoredChangeEvent),
      raiseArchive: raise(toArchiveChangeEvent),
      clearErrors: assign(toClearedContents),
      recordDraft: assign(toDraftContents),
      recordLoadedDraft: assign(toLoadedContents),
      recordSaving: assign(toSendingContents),
      recordSaved: assign(toSavedContents),
      recordRefreshed: assign(toRefreshedContents),
      holdRefresh: assign(toHeldContents),
      raiseHeldRefresh: raise(toHeldRefreshEvent),
      markLeaving: assign({ isLeaving: true }),
      clearLeaving: assign({ isLeaving: false }),
      countRetry: assign({ retryCount: ({ context }) => context.retryCount + 1 }),
      recordRefusal: assign(toRefusalContents),
      recordStepMarkedDone: assign(toStepMarkedDoneContents),
      recordStepFoundDone: assign(toStepFoundDoneContents),
      recordCompletion: assign(toCompletionContents),
      recordProgressHistory: assign(toRecordedProgress),
      recordPendingAction: assign(input => toPendingActionContents(effects, input)),
      recordReplayedAction: assign(input => toReplayedActionContents(effects, input)),
      recordStepDoneUnconfirmed: assign({ unconfirmedChange: 'stepDone' }),
      recordReadyUnconfirmed: assign({ unconfirmedChange: 'stepReady' }),
      recordCompleteUnconfirmed: assign({ unconfirmedChange: 'complete' }),
      recordRestoreUnconfirmed: assign({ unconfirmedChange: 'restore' }),
      recordLastStepKept: assign({ stepsError: stepNeededMessage }),
      clearSelection: assign({ selectedKeys: [] }),
      toggleSelection: assign(toToggledSelection),
      selectAll: assign(toAllSelected),
      recordHistory: assign(toRecordedHistory),
      joinHistory: assign(toJoinedHistory),
      clearHistory: assign({ undoEntries: [], redoEntries: [], typingField: null }),
      raiseUndo: raise(toUndoChangeEvent),
      recordUndo: assign(toUndoneContents),
      raiseRedo: raise(toRedoChangeEvent),
      recordRedo: assign(toRedoneContents),
      recordUndoDropped: assign({ rejection: 'undoOutdated' }),
      dropRefusedUndo: assign(toRefusedUndoContents),
    },
  });
}
