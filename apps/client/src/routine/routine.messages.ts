import {
  routineContainsItselfMessage,
  routineDepthLimitMessage,
  type RoutineRejection,
  routineTooLongMessage,
} from '@run-my-day/core/routine';
import type {
  CreatedTaskProblem,
  RoutineEditorRejection,
  TaskAddProblem,
  UnconfirmedRoutineChange,
} from '@run-my-day/core/routine-editor';

import type { AddFormTexts } from '../form/form.domain';
import type { QuickAddTexts } from '../form/quick-add-box.domain';
import { toTaskSaveError } from '../task/task.messages';

const ROUTINE_SAVE_ERRORS: Record<RoutineRejection, string> = {
  invalidName: 'The server rejected this name. Edit it and try again.',
  unauthorized: 'Your session has expired. Sign out and sign in again to add this routine.',
  forbidden: 'You do not have permission to add routines.',
};

export function toRoutineSaveError(rejection: RoutineRejection | null): string | null {
  return rejection === null ? null : ROUTINE_SAVE_ERRORS[rejection];
}

const UNCONFIRMED_ROUTINE = 'The server did not confirm the routine.';

export const ROUTINES_REFRESH_UNCONFIRMED_MESSAGE = `${UNCONFIRMED_ROUTINE} Refresh to check whether it was added.`;

export const ADD_ROUTINE_TEXTS: QuickAddTexts = {
  formLabel: 'Add a routine',
  fieldLabel: 'Routine name',
  placeholder: 'Type here to create a routine',
  savingMessage: 'Adding routine…',
  addLabel: 'Add routine',
};

export const ADD_ENTRY_TEXTS: AddFormTexts = {
  formLabel: 'Add a task or routine',
  fieldLabel: 'Task or routine',
  placeholder: 'Add a task or routine, press Enter',
  savingMessage: 'Adding task…',
};

const ARCHIVED_ELSEWHERE = 'This routine was archived elsewhere, so it cannot be edited.';

const ROUTINE_EDITOR_ERRORS: Record<RoutineEditorRejection, string> = {
  invalidName: 'The server rejected this name. Edit it to save again.',
  unauthorized: 'Your session has expired. Sign out and sign in again to change this routine.',
  forbidden: 'You do not have permission to change this routine.',
  notFound: 'This routine could not be found.',
  entryMissing: 'A task or routine in this routine was deleted. Open the routine again.',
  containsItself: routineContainsItselfMessage,
  tooLong: routineTooLongMessage,
  tooDeep: routineDepthLimitMessage,
  routineLocked: `${ARCHIVED_ELSEWHERE} Your changes are not saved.`,
};

const UNCONFIRMED_CHANGES: Record<UnconfirmedRoutineChange, string> = {
  archive: 'The server did not confirm the archive. Open the routine again to check.',
  restore: 'The server did not confirm the restore. Open the routine again to check.',
};

export function toRoutineEditorError(
  rejection: RoutineEditorRejection | null,
  unconfirmedChange: UnconfirmedRoutineChange | null
): string | null {
  if (rejection !== null) {
    return ROUTINE_EDITOR_ERRORS[rejection];
  }

  return unconfirmedChange === null ? null : UNCONFIRMED_CHANGES[unconfirmedChange];
}

const CREATED_TASK_RESULTS: Record<CreatedTaskProblem['change'], string> = {
  archive: 'archived',
  restore: 'restored',
};

const CREATED_TASK_VERBS: Record<CreatedTaskProblem['change'], string> = {
  archive: 'archive',
  restore: 'restore',
};

export function toCreatedTaskError(problem: CreatedTaskProblem | null): string | null {
  if (problem === null) {
    return null;
  }

  const remedy = 'Check it on the Tasks page.';
  return problem.type === 'refused'
    ? `The server refused to ${CREATED_TASK_VERBS[problem.change]} "${problem.title}". ${remedy}`
    : `The server did not confirm that "${problem.title}" is ${CREATED_TASK_RESULTS[problem.change]}. ${remedy}`;
}

const UNCONFIRMED_NEW_TASK = 'The server did not confirm the new task.';

const TASK_ADD_UNCONFIRMED = `${UNCONFIRMED_NEW_TASK} Type its title and pick it from the list if it shows.`;

export function toTaskAddError(problem: TaskAddProblem | null): string | null {
  if (problem === null) {
    return null;
  }

  return problem.type === 'refused' ? toTaskSaveError(problem.rejection) : TASK_ADD_UNCONFIRMED;
}
