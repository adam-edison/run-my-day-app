import type { NewActivityEvent } from './activity-log.domain';

export type CommentChangeEvent = Extract<NewActivityEvent, { itemType: 'comment' }>;

export type CommentState = { type: 'missing' } | { type: 'present'; text: string };

export interface CommentChange {
  commentId: string;
  taskId: string;
  before: CommentState;
  after: CommentState;
}
