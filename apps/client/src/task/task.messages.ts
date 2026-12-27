import { routineTooLongMessage, toContainerTooLongMessage } from '@run-my-day/core/routine';
import { type TaskPriority, type TaskRejection, toNextDueText } from '@run-my-day/core/task';
import type {
  TaskEditorRejection,
  TaskEditorState,
  UnconfirmedTaskChange,
} from '@run-my-day/core/task-editor';
import type { TaskMenuNotice } from '@run-my-day/core/task-menu';
import type { TaskListItem } from '@run-my-day/core/task-screen';

import { SAVE_STATUS_TEXTS } from '../form/autosave.messages';
import type { PriorityMark } from './priority.domain';
import type { TaskListMessageProps } from './task.domain';

const TASK_SAVE_ERRORS: Record<TaskRejection, string> = {
  invalidTitle: 'The server rejected this title. Edit it and try again.',
  unauthorized: 'Your session expired, so this task was not added. Add it again.',
  forbidden: 'You do not have permission to add tasks.',
};

export function toTaskSaveError(rejection: TaskRejection | null): string | null {
  return rejection === null ? null : TASK_SAVE_ERRORS[rejection];
}

export const TASK_UNCONFIRMED_MESSAGE = 'The task was not added. Try again.';

export const TASK_LIST_MESSAGES: Record<TaskListMessageProps['view'], string> = {
  loading: 'Loading your tasks…',
  loadFailed: 'Your tasks could not be loaded.',
  empty: 'No tasks yet.',
  allHidden: 'Every task is Done, Canceled, or Archived.',
  noMatch: 'No tasks match.',
};

export function toTaskRowLabel({
  title,
  dueText,
  dueStatus,
}: Pick<TaskListItem, 'title' | 'dueText' | 'dueStatus'>): string {
  const overdue = dueStatus === 'overdue' ? 'overdue' : null;
  return [title, dueText, overdue].filter(part => part !== null).join(', ');
}

export const PRIORITY_MARKS: Record<TaskPriority, PriorityMark> = {
  urgent: { text: 'P1', spoken: 'Priority 1, Urgent' },
  high: { text: 'P2', spoken: 'Priority 2, High' },
  medium: { text: 'P3', spoken: 'Priority 3, Medium' },
  low: { text: 'P4', spoken: 'Priority 4, Low' },
  none: { text: '', spoken: 'No priority' },
};

export const PRIORITY_MENU_LABELS: Record<TaskPriority, string> = {
  urgent: 'P1 - Urgent',
  high: 'P2 - High',
  medium: 'P3 - Medium',
  low: 'P4 - Low',
  none: 'No priority',
};

const SHORTEN_TASK_MESSAGE = 'Shorten the task to save again.';

const repeatedStepMessage =
  'The server rejected these steps because one appears twice. ' + 'Your changes are not saved.';

const TASK_EDITOR_ERRORS: Record<Exclude<TaskEditorRejection, 'routineTooLong'>, string> = {
  invalidTitle: 'This title cannot be saved. Edit it to save again.',
  unauthorized: 'Your session expired, so this change is not saved yet. Sign in again to save it.',
  forbidden: 'You do not have permission to edit this task.',
  notFound: 'This task could not be found.',
  doneStepLocked: 'A done step cannot be changed. Set it back to Ready first.',
  endCountBelowCompletions:
    'This task was completed elsewhere, so the number of times is now too low. ' +
    'Choose a higher number to save.',
  taskLocked:
    'This task was made Done, Canceled, or Archived elsewhere, so it cannot be edited. ' +
    'Your changes are not saved.',
  alreadyDone: 'This step is already done, so it was not marked done again.',
  lastStepDeleted:
    'The other steps were deleted elsewhere, and a task needs at least one step. ' +
    'Your changes are not saved.',
  repeatDoesNotFit:
    'The due date or the repeat changed elsewhere, and they no longer fit together. ' +
    'Change one of them to save.',
  undoOutdated: 'This task changed elsewhere after your change, so it cannot be undone.',
  repeatedStep: repeatedStepMessage,
  stepTooLong: 'A step can be at most 24 hours. Shorten the step to save again.',
  groupTooLong: 'A group can be at most 24 hours. Shorten the group to save again.',
  timeSpentTooLong: 'The server rejected this time spent. Enter a shorter time.',
  taskTooLong: `A task can be at most 24 hours. ${SHORTEN_TASK_MESSAGE}`,
};

export function isTaskEditorRejection(refusal: string): refusal is TaskEditorRejection {
  return refusal === 'routineTooLong' || Object.hasOwn(TASK_EDITOR_ERRORS, refusal);
}

const TASK_MENU_ERRORS = {
  ...TASK_EDITOR_ERRORS,
  routineTooLong: `${routineTooLongMessage} ${SHORTEN_TASK_MESSAGE}`,
  repeatDoesNotFit: 'The repeat of this task does not allow this date. Your change is not saved.',
};

const taskMenuNoticeTexts = {
  dateRemoved: 'The date is removed.',
  archived: 'Archived.',
  failed: 'Your change is not saved. Try again.',
};

export function toTaskMenuNoticeText(notice: TaskMenuNotice, today: string): string {
  if (notice.type === 'dueMoved') {
    return `Due ${toNextDueText({ due: notice.due, today })}.`;
  }

  return notice.type === 'refused'
    ? TASK_MENU_ERRORS[notice.rejection]
    : taskMenuNoticeTexts[notice.type];
}

const unconfirmedMessages: Record<UnconfirmedTaskChange, string> = {
  stepDone: 'The server did not confirm that the step is done. Open the task again to check.',
  stepReady: 'The server did not confirm that the step is Ready. Open the task again to check.',
  complete: 'The server did not confirm that the task is done. Open the task again to check.',
  restore: 'The server did not confirm the undo. Open the task again to check.',
};

export function toTaskLoadErrorMessage(state: TaskEditorState): string {
  return toRejectionMessage(state) ?? 'Your task could not be loaded.';
}

export function toTaskErrorMessage(state: TaskEditorState): string | null {
  const { rejection, unconfirmedChange } = state;

  if (rejection === 'notFound') {
    return 'This task or step could not be found.';
  }

  const unconfirmedMessage =
    unconfirmedChange === null ? null : unconfirmedMessages[unconfirmedChange];
  return toRejectionMessage(state) ?? unconfirmedMessage;
}

export function toTaskSaveProblem(state: TaskEditorState, isErrorShown: boolean): string | null {
  if (state.saveStatus === 'refused') {
    return toTaskErrorMessage(state) ?? SAVE_STATUS_TEXTS.refused;
  }

  if (state.saveStatus === 'retrying') {
    return SAVE_STATUS_TEXTS.retrying;
  }

  if (state.saveStatus !== 'invalid') {
    return null;
  }

  return isErrorShown
    ? SAVE_STATUS_TEXTS.invalid
    : 'Not saved. Fix the errors on the task page to save.';
}

export function toStepPageProblem(state: TaskEditorState, isErrorShown: boolean): string | null {
  return toTaskSaveProblem(state, isErrorShown) ?? toTaskErrorMessage(state);
}

function toRejectionMessage({ rejection, tooLongRoutineNames }: TaskEditorState): string | null {
  if (rejection === 'routineTooLong') {
    const routineMessage =
      tooLongRoutineNames.length === 0
        ? routineTooLongMessage
        : toContainerTooLongMessage(tooLongRoutineNames);
    return `${routineMessage} ${SHORTEN_TASK_MESSAGE}`;
  }

  return rejection === null ? null : TASK_EDITOR_ERRORS[rejection];
}
