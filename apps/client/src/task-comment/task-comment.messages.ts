import type {
  TaskCommentRejection,
  UnconfirmedCommentChange,
} from '@run-my-day/core/task-comment-list';

import type { AddFormTexts } from '../form/form.domain';

export const ADD_COMMENT_TEXTS: AddFormTexts = {
  formLabel: 'Add a comment',
  fieldLabel: 'New comment',
  placeholder: 'Add a comment, press Enter',
  savingMessage: 'Adding comment…',
};

export const COMMENT_SAVE_ERRORS: Record<TaskCommentRejection, string> = {
  invalidText: 'The server rejected this comment. Edit it and try again.',
  notFound: 'This task or comment could not be found.',
  unauthorized: 'Your session expired, so this comment change was not saved.',
  forbidden: 'You do not have permission to change these comments.',
  taskLocked: 'This task was made Done or Canceled elsewhere, so its comments cannot change.',
};

export const COMMENT_LOAD_ERRORS: Record<TaskCommentRejection | 'failed', string> = {
  failed: 'The comments could not be loaded.',
  invalidText: 'The comments could not be loaded.',
  notFound: 'This task could not be found.',
  unauthorized: 'Your session expired, so the comments could not be loaded.',
  forbidden: 'You do not have permission to see these comments.',
  taskLocked: 'The comments could not be loaded.',
};

export const UNCONFIRMED_COMMENT_MESSAGE = 'The server did not confirm this comment.';

export const UNCONFIRMED_COMMENT_CHANGES: Record<
  Exclude<UnconfirmedCommentChange, 'add'>,
  string
> = {
  edit: 'The server did not confirm your edit. Save again to make sure it is kept.',
  delete: 'The server did not confirm the deletion. Open the task again to check.',
};
