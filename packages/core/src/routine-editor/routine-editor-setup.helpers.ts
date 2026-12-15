import { and, assign, not, raise, setup } from 'xstate';

import { typedChangeSaveDelayMilliseconds } from '../task-editor/task-editor.domain';
import {
  isDraftInvalid,
  isEventDraftInvalid,
  isTypedChange,
  toDraftContents,
  toLoadedContents,
  toRefusalContents,
  toRetryDelay,
} from './routine-editor-autosave.helpers';
import {
  isNewTaskTitleInvalid,
  toAddedTaskChange,
  toAllSelected,
  toCreatedTaskContents,
  toEntriesChange,
  toInvalidTaskTitleContents,
  toNameChange,
  toRemovalChange,
  toTaskAddProblemContents,
  toToggledSelection,
} from './routine-editor-changes.helpers';
import { createRoutineEditorRequests } from './routine-editor-requests.helpers';
import type {
  RoutineEditorApis,
  RoutineEditorEffects,
  RoutineEditorMachineTypes,
} from './routine-editor.domain';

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
    },
    actions: {
      raiseNameChange: raise(toNameChange),
      raiseEntriesChange: raise(toEntriesChange),
      raiseRemoval: raise(toRemovalChange),
      raiseAddedTask: raise(input => toAddedTaskChange(effects, input)),
      clearTaskTitle: () => effects.clearTaskTitle(),
      recordCreatedTask: assign(toCreatedTaskContents),
      recordTaskAddProblem: assign(toTaskAddProblemContents),
      recordInvalidTaskTitle: assign(toInvalidTaskTitleContents),
      clearTaskAddProblem: assign({ taskTitleError: null, taskAddProblem: null }),
      clearErrors: assign({ rejection: null }),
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
