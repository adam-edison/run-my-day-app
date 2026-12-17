import { and, assign, enqueueActions, not, raise, setup } from 'xstate';

import { toRetryDelay } from '../editor/editor-regions.helpers';
import { typedChangeSaveDelayMilliseconds } from '../task-editor/task-editor.domain';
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
  toCreatedTaskContents,
  toInvalidTaskTitleContents,
  toMoveChange,
  toNameChange,
  toRefreshedContents,
  toResaveAfterMissingTask,
  toRemovalChange,
  toRestoredChange,
  toTaskAddProblemContents,
  toToggledSelection,
} from './routine-editor-changes.helpers';
import { createRoutineEditorRequests } from './routine-editor-requests.helpers';
import type {
  RoutineEditorApis,
  RoutineEditorEffects,
  RoutineEditorMachineTypes,
  RoutineEditorRejection,
} from './routine-editor.domain';

const staleEntryRejections: RoutineEditorRejection[] = [
  'entryMissing',
  'containsItself',
  'tooDeep',
  'tooLong',
];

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
      hasPendingChange: ({ context }) => context.hasPendingChange,
      isTaskPending: ({ context }) => context.isTaskPending,
      isArchived: ({ context }) => context.isArchived,
    },
    actions: {
      raiseNameChange: raise(toNameChange),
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
      recordSaving: assign({ hasPendingChange: false }),
      markPendingChange: assign({ hasPendingChange: true }),
      recordSaved: assign({ retryCount: 0, rejection: null }),
      countRetry: assign({ retryCount: ({ context }) => context.retryCount + 1 }),
      recordRefusal: assign(toRefusalContents),
      clearSelection: assign({ selectedKeys: [] }),
      toggleSelection: assign(toToggledSelection),
      selectAll: assign(toAllSelected),
    },
  });
}
