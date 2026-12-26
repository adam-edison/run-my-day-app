import {
  type Routine,
  routineContainsItselfMessage,
  routineDepthLimitMessage,
  type RoutineRejection,
  routineTooLongMessage,
  toRoutineEstimateSeconds,
  toRoutineSummaryText,
} from '@run-my-day/core/routine';
import type {
  CreatedTaskProblem,
  RoutineEditorRejection,
  TaskAddProblem,
  UnconfirmedRoutineChange,
} from '@run-my-day/core/routine-editor';
import {
  formatEstimate,
  isLockedStatus,
  taskStatusLabels,
  toCountText,
  toTaskEstimateText,
} from '@run-my-day/core/task';

import type { StartedRunPhase } from '../routine-run/routine-run.domain';
import { toTaskSaveError } from '../task/task.messages';
import type { AddOption, AddOptionText, EntryItem } from './routine.domain';

const ROUTINE_SAVE_ERRORS: Record<RoutineRejection, string> = {
  invalidName: 'The server rejected this name. Edit it and try again.',
  unauthorized: 'Your session has expired. Sign out and sign in again to add this routine.',
  forbidden: 'You do not have permission to add routines.',
};

export function toRoutineSaveError(rejection: RoutineRejection | null): string | null {
  return rejection === null ? null : ROUTINE_SAVE_ERRORS[rejection];
}

export const ROUTINE_UNCONFIRMED_MESSAGE = 'The routine was not added. Try again.';

export function toRoutineCountLabel(count: number): string {
  return count === 1 ? 'All routines, 1 routine' : `All routines, ${count} routines`;
}

export function toRoutineRowText({ entries }: Routine, runPhase: StartedRunPhase): string {
  if (runPhase !== 'none') {
    return runPhase === 'running' ? 'Running' : 'Paused';
  }

  const seconds = toRoutineEstimateSeconds(entries);
  return seconds === 0 ? '' : formatEstimate(seconds);
}

export function toRoutineRowLabel(name: string, text: string): string {
  return text === '' ? name : `${name}, ${text}`;
}

export function toEntryName(item: EntryItem): string {
  return 'task' in item ? item.task.title : item.routine.name;
}

export function toEntryNote(item: EntryItem): string | null {
  if ('routine' in item) {
    return item.routine.isArchived ? taskStatusLabels.archived : null;
  }

  return isLockedStatus(item.task.status) ? taskStatusLabels[item.task.status] : null;
}

export function toEntryLength(item: EntryItem): string {
  if ('task' in item) {
    return toTaskEstimateText(item.task.steps, item.task.groups);
  }

  const seconds = toRoutineEstimateSeconds(item.routine.entries);
  return formatEstimate(seconds);
}

export function toEntriesLength(entries: EntryItem[]): string {
  const seconds = toRoutineEstimateSeconds(entries);
  return entries.length === 0 ? '' : formatEstimate(seconds);
}

export function toEntryLabel(item: EntryItem): string {
  const kind = 'task' in item ? null : 'Included routine';
  const note = toEntryNote(item);
  const parts = [toEntryName(item), kind, note, toEntryLength(item)];
  return parts.filter(part => part !== null).join(', ');
}

export const ADD_ENTRY_TEXTS = {
  formLabel: 'Add a task or routine',
  fieldLabel: 'Task or routine',
  placeholder: 'Search tasks and routines',
  savingMessage: 'Adding task…',
};

export function toAddOpenerLabel(title: string): string {
  const typed = title.trim();
  return typed === '' ? ADD_ENTRY_TEXTS.formLabel : `${ADD_ENTRY_TEXTS.formLabel}, ${typed}`;
}

export function toAddPickerTitle(routineName: string): string {
  const name = routineName.trim();
  return name === '' ? 'Add to this routine' : `Add to ${name}`;
}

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

const TASK_ADD_UNCONFIRMED = `${UNCONFIRMED_NEW_TASK} Open the field above and press Enter to try again.`;

export function toTaskAddError(problem: TaskAddProblem | null): string | null {
  if (problem === null) {
    return null;
  }

  return problem.type === 'refused' ? toTaskSaveError(problem.rejection) : TASK_ADD_UNCONFIRMED;
}

export function isRoutineEditorRejection(refusal: string): refusal is RoutineEditorRejection {
  return Object.hasOwn(ROUTINE_EDITOR_ERRORS, refusal);
}

export function toAddOptionId(option: AddOption): string {
  return toAddOptionText(option).id;
}

export function toAddOptionText(option: AddOption): AddOptionText {
  if ('create' in option) {
    return {
      kind: 'create',
      id: 'create-task',
      name: toCreateTaskText(option.create),
      caption: 'New task',
    };
  }

  if ('task' in option) {
    const { id, title, steps, groups } = option.task;
    return {
      kind: 'task',
      id: `matching-task-${id}`,
      name: title,
      caption: `${toCountText(steps.length, 'step')}, ${toTaskEstimateText(steps, groups)}`,
    };
  }

  const { id, name, entries } = option.routine;
  const summary = entries.length === 0 ? 'No tasks yet' : toRoutineSummaryText(entries);
  const caption = `Routine, ${summary}`;
  return { kind: 'routine', id: `matching-routine-${id}`, name, caption };
}

function toCreateTaskText(title: string): string {
  return `Create "${title}"`;
}
