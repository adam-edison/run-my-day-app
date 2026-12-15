import { assertEvent } from 'xstate';

import type { TaskCommentListEffects, TaskCommentListPieceInput } from './task-comment-list.domain';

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

export function isRequestedCommentShown({ context, event }: TaskCommentListPieceInput) {
  return toRequestedText(context, event) !== null;
}

export function toEditTextSetter(effects: TaskCommentListEffects) {
  return ({ context, event }: TaskCommentListPieceInput) => {
    const text = toRequestedText(context, event) ?? '';
    effects.setEditText(text);
  };
}

export function toOpenEditContents({ event }: TaskCommentListPieceInput) {
  assertEvent(event, 'editRequested');
  return {
    rejection: null,
    unconfirmedChange: null,
    editingCommentId: event.commentId,
    editTextError: null,
  };
}

function toRequestedText(
  context: TaskCommentListPieceInput['context'],
  event: TaskCommentListPieceInput['event']
) {
  assertEvent(event, 'editRequested');
  const comment = context.comments.find(saved => saved.id === event.commentId);
  return comment?.text ?? null;
}
