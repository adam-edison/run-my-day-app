import { and, assign, enqueueActions, not, or, raise, setup, stateIn } from 'xstate';

import { toRetryDelay } from '../editor/editor-regions.helpers';
import { typedChangeSaveDelayMilliseconds } from '../task-editor/task-editor-delays.domain';
import {
  isDraftInvalid,
  isEventDraftInvalid,
  isTypedChange,
  toDraftContents,
  toLoadedContents,
  toArchiveSavedContents,
  toArchiveUnconfirmedContents,
  toRefusalContents,
} from './routine-editor-autosave.helpers';
import {
  isNewTaskTitleInvalid,
  toAddedEntryChange,
  toAllSelected,
  toAnnouncementsChange,
  toCreatedTaskContents,
  toInvalidTaskTitleContents,
  toMoveChange,
  toNameChange,
  toRefreshedContents,
  toResaveAfterMissingTask,
  toRemovalChange,
  toRestoredChange,
  toSettledUnconfirmedTask,
  toTaskAddProblemContents,
  toToggledSelection,
  toUnconfirmedTaskContents,
} from './routine-editor-changes.helpers';
import {
  hasRedo,
  hasUndo,
  isRecordedChange,
  toCreatedTaskProblemContents,
  toCreatedTaskSavedContents,
  toJoinedHistory,
  toRecordedHistory,
  toRedoStep,
  toUndoStep,
} from './routine-editor-history.helpers';
import {
  entryRefusals,
  hasHeldRefresh,
  isHolding,
  isNothingUnsent,
  isRefusedEntryLost,
  toHeldContents,
  toHeldRefreshEvent,
  toMergedContents,
  toRefreshEvents,
  toSavedContents,
  toSendingContents,
} from './routine-editor-merge.helpers';
import { createRoutineEditorRequests } from './routine-editor-requests.helpers';
import type {
  RoutineEditorApis,
  RoutineEditorEffects,
  RoutineEditorMachineTypes,
  RoutineEditorRejection,
} from './routine-editor.domain';

const isCreatedTaskIdle = stateIn('#routineEditor.open.createdTask.idle');

const isEditable = and([
  not('isArchived'),
  stateIn('#routineEditor.open.adding.idle'),
  isCreatedTaskIdle,
  stateIn('#routineEditor.open.dialog.closed'),
]);

const isCreatedTaskSending = not(isCreatedTaskIdle);

const staleEntryRejections: RoutineEditorRejection[] = ['entryMissing', ...entryRefusals];

export function setupRoutineEditor(apis: RoutineEditorApis, effects: RoutineEditorEffects) {
  return setup({
    types: {} as RoutineEditorMachineTypes,
    actors: createRoutineEditorRequests(apis),
    delays: { typedChangeSaveDelay: typedChangeSaveDelayMilliseconds, retryDelay: toRetryDelay },
    guards: {
      isDraftInvalid,
      isEventDraftInvalid,
      isTypedChange,
      isValidTypedChange: and(['isTypedChange', not('isEventDraftInvalid')]),
      isNewTaskTitleInvalid,
      isLeaving: ({ context }) => context.isLeaving,
      isNothingUnsent,
      isHolding,
      hasHeldRefresh,
      isRefusedEntryLost,
      isTaskPending: ({ context }) => context.isTaskPending,
      isArchived: ({ context }) => context.isArchived,
      isUnlocked: ({ context }) => !context.isArchived,
      isRecordedChange,
      canUndo: and([hasUndo, isEditable]),
      canRedo: and([hasRedo, isEditable]),
      isTaskWaiting: or(['isTaskPending', isCreatedTaskSending]),
    },
    actions: {
      raiseNameChange: raise(toNameChange),
      raiseAnnouncementsChange: raise(toAnnouncementsChange),
      raiseMove: raise(toMoveChange),
      raiseRestored: raise(toRestoredChange),
      raiseRemoval: raise(toRemovalChange),
      raiseAddedEntry: raise(input => toAddedEntryChange(effects, input)),
      clearTaskTitle: () => effects.clearTaskTitle(),
      recordCreatedTask: assign(toCreatedTaskContents),
      recordRefreshedTasks: assign(toRefreshedContents),
      refreshOnStaleEntries: enqueueActions(({ context, enqueue }) => {
        if (context.rejection !== null && staleEntryRejections.includes(context.rejection)) {
          enqueue.raise({ type: 'refreshed' });
        }
      }),
      resaveAfterMissingTask: enqueueActions(({ context, event, enqueue }) => {
        const resaves = toResaveAfterMissingTask({ context, event });
        resaves.forEach(resave => enqueue.raise(resave));
      }),
      recordTaskAddProblem: assign(toTaskAddProblemContents),
      recordUnconfirmedTask: assign(toUnconfirmedTaskContents),
      settleUnconfirmedTask: assign(toSettledUnconfirmedTask),
      recordInvalidTaskTitle: assign(toInvalidTaskTitleContents),
      markTaskPending: assign({ isTaskPending: true }),
      clearTaskAddProblem: assign({ taskTitleError: null, taskAddProblem: null }),
      clearErrors: assign({ rejection: null, unconfirmedChange: null }),
      recordArchiveSaved: assign(toArchiveSavedContents),
      recordArchiveUnconfirmed: assign(toArchiveUnconfirmedContents),
      recordDraft: assign(toDraftContents),
      recordLoadedDraft: assign(toLoadedContents),
      markLeaving: assign({ isLeaving: true }),
      clearLeaving: assign({ isLeaving: false }),
      recordSaving: assign(toSendingContents),
      recordSaved: assign(toSavedContents),
      recordRefreshed: assign(toMergedContents),
      holdRefresh: assign(toHeldContents),
      raiseHeldRefresh: raise(toHeldRefreshEvent),
      raiseRefreshedRoutine: enqueueActions(({ context, event, enqueue }) => {
        const refreshes = toRefreshEvents({ context, event });
        refreshes.forEach(refresh => enqueue.raise(refresh));
      }),
      countRetry: assign({ retryCount: ({ context }) => context.retryCount + 1 }),
      recordRefusal: assign(toRefusalContents),
      clearSelection: assign({ selectedKeys: [] }),
      recordHistory: assign(toRecordedHistory),
      joinHistory: assign(toJoinedHistory),
      clearHistory: assign({ undoEntries: [], redoEntries: [] }),
      raiseUndo: enqueueActions(({ context, event, enqueue }) => {
        const step = toUndoStep({ context, event });
        enqueue.assign(step.contents);
        step.events.forEach(stepEvent => enqueue.raise(stepEvent));
      }),
      raiseRedo: enqueueActions(({ context, event, enqueue }) => {
        const step = toRedoStep({ context, event });
        enqueue.assign(step.contents);
        step.events.forEach(stepEvent => enqueue.raise(stepEvent));
      }),
      recordCreatedTaskSaved: assign(toCreatedTaskSavedContents),
      recordCreatedTaskProblem: assign(toCreatedTaskProblemContents),
      toggleSelection: assign(toToggledSelection),
      selectAll: assign(toAllSelected),
    },
  });
}
