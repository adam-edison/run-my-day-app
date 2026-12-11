import type { TaskCommentRejection } from '@run-my-day/core/task-comment';
import type { UnconfirmedCommentChange } from '@run-my-day/core/task-comment-list';

export const COMMENT_REJECTION_MESSAGES: Record<TaskCommentRejection, string> = {
  invalidText: 'The server rejected this comment. Edit it and try again.',
  notFound: 'This comment or its task could not be found.',
  unauthorized: 'Your session has expired. Sign out and sign in again to change comments.',
  forbidden: 'You do not have permission to change these comments.',
};

export const UNCONFIRMED_COMMENT_MESSAGES: Record<UnconfirmedCommentChange, string> = {
  add:
    'The server did not confirm the new comment. ' +
    'Open the task again to see whether it was added.',
  edit: 'The server did not confirm your edit. Save again to make sure it is kept.',
  delete: 'The server did not confirm the deletion. Open the task again to see whether it is gone.',
};
