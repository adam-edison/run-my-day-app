import {
  type Routine,
  routineContainsItselfMessage,
  routineDepthLimitMessage,
  type RoutineRejection,
  toRoutineEstimateSeconds,
} from '@run-my-day/core/routine';
import type {
  CreatedTaskProblem,
  EntryDraft,
  RoutineEditorRejection,
  RoutineEditorState,
  UnconfirmedRoutineChange,
} from '@run-my-day/core/routine-editor';
import {
  formatEstimate,
  isLockedStatus,
  taskStatusLabels,
  toCountText,
  toTaskEstimateText,
} from '@run-my-day/core/task';

import { listTooLongSteps } from '@run-my-day/core/task-view';

import { SAVE_STATUS_TEXTS } from '../form/autosave.messages';
import type { StartedRunPhase } from '../routine-run/routine-run.domain';
import { toEntryKind } from './entry-kind.helpers';
import type { EntryKind } from './routine.domain';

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

export function isRoutineEditorRejection(refusal: string): refusal is RoutineEditorRejection {
  return Object.hasOwn(ROUTINE_EDITOR_ERRORS, refusal);
}
