import { assertEvent } from 'xstate';

import type { TaskCommentListPieceInput } from './task-comment-list.domain';

export function toAddedContents({ context, event }: TaskCommentListPieceInput) {
  assertEvent(event, 'added');
  return { comments: [event.comment, ...context.comments] };
}

export function toEditedContents({ context, event }: TaskCommentListPieceInput) {
  assertEvent(event, 'edited');
  const edited = event.comment;
  const comments = context.comments.map(comment => (comment.id === edited.id ? edited : comment));
  return { comments };
}

export function toDeletedContents({ context }: TaskCommentListPieceInput) {
  const comments = context.comments.filter(comment => comment.id !== context.deletingCommentId);
  return { comments };
}
