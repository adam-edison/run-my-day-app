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
  EntryDraft,
  RoutineEditorRejection,
  RoutineEditorState,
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

import { SAVE_STATUS_TEXTS } from '../form/autosave.messages';
import type { StartedRunPhase } from '../routine-run/routine-run.domain';
import { toTaskSaveError } from '../task/task.messages';
import type { AddOption, AddOptionText } from './routine.domain';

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

export function toEntryName(entry: EntryDraft): string {
  return 'task' in entry ? entry.task.title : entry.routine.name;
}

export function toEntryNote(entry: EntryDraft): string | null {
  if ('routine' in entry) {
    return entry.routine.isArchived ? taskStatusLabels.archived : null;
  }

  return isLockedStatus(entry.task.status) ? taskStatusLabels[entry.task.status] : null;
}

export function toEntryLength(entry: EntryDraft): string {
  if ('task' in entry) {
    return toTaskEstimateText(entry.task.steps, entry.task.groups);
  }

  const seconds = toRoutineEstimateSeconds(entry.routine.entries);
  return formatEstimate(seconds);
}

export function toEntriesLength(entries: EntryDraft[]): string {
  const seconds = toRoutineEstimateSeconds(entries);
  return entries.length === 0 ? '' : formatEstimate(seconds);
}

export function toEntryLabel(entry: EntryDraft): string {
  const kind = 'task' in entry ? null : 'Included routine';
  const note = toEntryNote(entry);
  const parts = [toEntryName(entry), kind, note, toEntryLength(entry)];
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

export function toRoutineSaveProblem(state: RoutineEditorState): string | null {
  const reason = toRoutineEditorError(state.rejection, state.unconfirmedChange);

  if (state.saveStatus === 'invalid') {
    return 'Not saved. Fix the errors on the routine page to save.';
  }

  return state.saveStatus === 'retrying' || state.saveStatus === 'refused'
    ? (reason ?? SAVE_STATUS_TEXTS[state.saveStatus])
    : reason;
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

const TASK_ADD_UNCONFIRMED = {
  page: `${UNCONFIRMED_NEW_TASK} Press "Add a task or routine", and then press Enter to try again.`,
  picker: `${UNCONFIRMED_NEW_TASK} Press Enter to try again.`,
};

export function toTaskAddError(
  problem: TaskAddProblem | null,
  isPickerOpen: boolean
): string | null {
  if (problem === null) {
    return null;
  }

  if (problem.type === 'refused') {
    return toTaskSaveError(problem.rejection);
  }

  return isPickerOpen ? TASK_ADD_UNCONFIRMED.picker : TASK_ADD_UNCONFIRMED.page;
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
  const summary = entries.length === 0 ? 'no tasks yet' : toRoutineSummaryText(entries);
  const caption = `Routine, ${summary}`;
  return { kind: 'routine', id: `matching-routine-${id}`, name, caption };
}

function toCreateTaskText(title: string): string {
  return `Create "${title}"`;
}
