import type { TaskCommentRejection } from '@run-my-day/core/task-comment-list';

export const COMMENT_SAVE_ERRORS: Record<TaskCommentRejection | 'retrying', string> = {
  retrying: 'Your comment is not saved yet. Trying again…',
  invalidText: 'The server rejected this comment. Edit it and try again.',
  notFound: 'This task or comment could not be found, so your comment is not saved.',
  unauthorized: 'Your session expired, so your comment is not saved.',
  forbidden: 'You do not have permission to change these comments.',
  taskLocked: 'This task is now Done, Canceled, or Archived, so its comments cannot change.',
};

export const COMMENT_DELETE_PROBLEMS: Record<
  TaskCommentRejection | 'unconfirmed' | 'deletedElsewhere',
  string
> = {
  deletedElsewhere: 'This comment was deleted elsewhere, so your change to it is not saved.',
  unconfirmed: 'The server did not confirm the deletion. Open the task again to check.',
  invalidText: 'The comment was not deleted.',
  notFound: 'This task or comment could not be found.',
  unauthorized: 'Your session expired, so the comment was not deleted.',
  forbidden: 'You do not have permission to change these comments.',
  taskLocked: 'This task is now Done, Canceled, or Archived, so its comments cannot change.',
};

export const COMMENT_LOAD_ERRORS: Record<TaskCommentRejection | 'failed', string> = {
  failed: 'The comments could not be loaded.',
  invalidText: 'The comments could not be loaded.',
  notFound: 'This task could not be found.',
  unauthorized: 'Your session expired, so the comments could not be loaded.',
  forbidden: 'You do not have permission to see these comments.',
  taskLocked: 'The comments could not be loaded.',
};

export const UNSAVED_COMMENT_LEAVE_REASON = 'A comment is not saved yet.';
