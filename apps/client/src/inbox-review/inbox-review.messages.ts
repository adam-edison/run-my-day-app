import type { InboxReviewProblem, SnoozeChoiceName } from '@run-my-day/core/inbox-review';

export const SNOOZE_CHOICE_NAMES: Record<SnoozeChoiceName, string> = {
  laterToday: 'Later today',
  tomorrow: 'Tomorrow',
  nextWeek: 'Next week',
};

export const INBOX_REVIEW_PROBLEMS: Record<InboxReviewProblem, string> = {
  notFound: 'This task was deleted on another device.',
  duplicateTargetGone:
    'The task you chose was deleted. ' + 'Mark this task as a duplicate of another task.',
  duplicateTargetClosed:
    'The task you chose is Done or Canceled. ' + 'Mark this task as a duplicate of an open task.',
  unauthorized: 'Your session expired, so this review was not saved. Sign in and review it again.',
  unconfirmed: 'The server did not confirm the review. Refresh to check whether it was saved.',
  pastSnoozeTime: 'Choose a snooze time after now.',
};

export const EMPTY_INBOX_TEXT = 'Your inbox is empty.';
