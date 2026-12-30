import {
  type Routine,
  routineContainsItselfMessage,
  routineDepthLimitMessage,
  type RoutineRejection,
  toRoutineEstimateSeconds,
  toRoutineSummaryText,
} from '@run-my-day/core/routine';
import type {
  CreatedTaskProblem,
  EntryDraft,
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

import { listTooLongSteps, toTasksWithinLimit } from '@run-my-day/core/task-view';

import type { StartedRunPhase } from '../routine-run/routine-run.domain';
import { toTaskSaveError } from '../task/task.messages';
import { toEntryKind } from './entry-kind.helpers';
import type { AddOption, AddOptionText, EntryKind } from './routine.domain';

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
  if ('task' in entry) {
    return entry.task.title;
  }

  return 'view' in entry ? entry.view.name : entry.routine.name;
}

export function toEntryNote(entry: EntryDraft): string | null {
  if ('view' in entry) {
    return null;
  }

  if ('routine' in entry) {
    return entry.routine.isArchived ? taskStatusLabels.archived : null;
  }

  return isLockedStatus(entry.task.status) ? taskStatusLabels[entry.task.status] : null;
}

export function toEntryWarning(entry: EntryDraft): string | null {
  if (!('view' in entry)) {
    return null;
  }

  const { tasks, limit } = entry.view;
  const { length } = tasks.flatMap(task => listTooLongSteps(task, limit));
  return length === 0 ? null : `${toCountText(length, 'step')} won't fit`;
}

export function toEntryLength(entry: EntryDraft): string {
  if ('task' in entry) {
    return toTaskEstimateText(entry.task.steps, entry.task.groups);
  }

  const seconds = toRoutineEstimateSeconds([entry]);
  return formatEstimate(seconds);
}

export function toEntriesLength(entries: EntryDraft[]): string {
  const seconds = toRoutineEstimateSeconds(entries);
  return entries.length === 0 ? '' : formatEstimate(seconds);
}

const ENTRY_KIND_LABELS: Record<EntryKind, string | null> = {
  task: null,
  routine: 'Included routine',
  view: 'Task view',
};

export function toEntryLabel(entry: EntryDraft): string {
  const note = toEntryNote(entry);
  const kind = ENTRY_KIND_LABELS[toEntryKind(entry)];
  const parts = [toEntryName(entry), kind, note, toEntryWarning(entry), toEntryLength(entry)];
  return parts.filter(part => part !== null).join(', ');
}

export const ADD_ENTRY_TEXTS = {
  formLabel: 'Add a task, routine, or view',
  fieldLabel: 'Task, routine, or view',
  placeholder: 'Search tasks, routines, and views',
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
  entryMissing: 'Something in this routine was deleted. Open the routine again.',
  containsItself: routineContainsItselfMessage,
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

const TASK_ADD_UNCONFIRMED = `${UNCONFIRMED_NEW_TASK} Press "${ADD_ENTRY_TEXTS.formLabel}", and then press Enter to try again.`;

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

  if ('view' in option) {
    const { id, name, tasks, limit } = option.view;
    const taskCount = toTasksWithinLimit(tasks, limit).length;
    const seconds = toRoutineEstimateSeconds([option]);
    const caption = `Task view, ${toCountText(taskCount, 'task')}, ${formatEstimate(seconds)}`;
    return { kind: 'view', id: `matching-view-${id}`, name, caption };
  }

  const { id, name, entries } = option.routine;
  const summary = entries.length === 0 ? 'no tasks yet' : toRoutineSummaryText(entries);
  const caption = `Routine, ${summary}`;
  return { kind: 'routine', id: `matching-routine-${id}`, name, caption };
}

function toCreateTaskText(title: string): string {
  return `Create "${title}"`;
}
