import { assertEvent } from 'xstate';

import { commentTextSchema } from '../task-comment/task-comment.domain';

import type { TaskCommentListEffects, TaskCommentListPieceInput } from './task-comment-list.domain';

const clearedMessages = { rejection: null, unconfirmedChange: null };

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

export function toAddRequestContents({ context, event }: TaskCommentListPieceInput) {
  assertEvent(event, 'submitted');
  const text = commentTextSchema.parse(event.text);
  const { taskId, editEventId, addRequest } = context;
  const isResent = context.unconfirmedChange === 'add' && addRequest.text === text;
  const operationId = isResent ? addRequest.operationId : event.operationId;
  const request = { taskId, editEventId, text, operationId };
  return { ...clearedMessages, addRequest: request, textError: null };
}

export function toEditRequestContents({ context, event }: TaskCommentListPieceInput) {
  assertEvent(event, 'editSubmitted');
  const text = commentTextSchema.parse(event.text);
  const id = context.editingCommentId ?? '';
  const editRequest = { taskId: context.taskId, editEventId: context.editEventId, id, text };
  return { ...clearedMessages, editRequest, editTextError: null };
}

function toRequestedText(
  context: TaskCommentListPieceInput['context'],
  event: TaskCommentListPieceInput['event']
) {
  assertEvent(event, 'editRequested');
  const comment = context.comments.find(saved => saved.id === event.commentId);
  return comment?.text ?? null;
}
