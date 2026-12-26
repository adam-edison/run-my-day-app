import { assertEvent } from 'xstate';

import type {
  TaskCommentIdRequest,
  TaskCommentsRequest,
} from '../task-comment/task-comment.domain';

import {
  changeCommentText,
  closeComments,
  findUnsavedDrafts,
  leaveComment,
  recordSavedComment,
} from './comment-drafts.helpers';
import type { SaveCommentRequest, TaskCommentListPieceInput } from './task-comment-list.domain';

export function hasUnsavedDraft({ context }: TaskCommentListPieceInput): boolean {
  return findUnsavedDrafts(context).length > 0;
}

export function isTypedText({ event }: TaskCommentListPieceInput): boolean {
  return event.type === 'textChanged' && event.timing === 'typed';
}

export function isShownComment({ context, event }: TaskCommentListPieceInput): boolean {
  assertEvent(event, 'deleteRequested');
  return context.comments.some(comment => comment.id === event.commentId);
}

export function toStartedContents({ context, event }: TaskCommentListPieceInput) {
  assertEvent(event, 'commentStarted');
  const { key, text } = event;
  const draft = { key, commentId: null, text, isOpen: text === '' };
  return { drafts: [draft, ...context.drafts] };
}

export function toChangedTextContents({ context, event }: TaskCommentListPieceInput) {
  assertEvent(event, 'textChanged');
  return { drafts: changeCommentText(context, event) };
}

export function toLeftContents({ context, event }: TaskCommentListPieceInput) {
  assertEvent(event, 'commentLeft');
  return { drafts: leaveComment(context, event.key) };
}

export function toClosedContents({ context }: TaskCommentListPieceInput) {
  return { drafts: closeComments(context) };
}

export function toRestoredContents({ context, event }: TaskCommentListPieceInput) {
  assertEvent(event, 'draftsRestored');
  const restored = event.drafts.map(draft => ({ ...draft, isOpen: false }));
  return { drafts: [...restored, ...context.drafts] };
}

export function toSentContents({ context }: TaskCommentListPieceInput) {
  return { sentDraft: findUnsavedDrafts(context)[0] ?? null };
}

export function readSaveRequest({ context }: TaskCommentListPieceInput): SaveCommentRequest {
  const { taskId, editEventId, sentDraft } = context;

  if (sentDraft === null) {
    throw new Error('No comment is waiting to be saved.');
  }

  return { taskId, editEventId, draft: sentDraft };
}

export function toSavedContents({ context, event }: TaskCommentListPieceInput) {
  assertEvent(event, 'saved');
  const { sentDraft } = context;
  const contents =
    sentDraft === null ? context : recordSavedComment(context, event.comment, sentDraft);
  const { comments, drafts } = contents;
  return { comments, drafts, sentDraft: null, rejection: null, retryCount: 0 };
}

export function toDeleteStartedContents({ context }: TaskCommentListPieceInput) {
  const { drafts, deletingCommentId } = context;
  return { drafts: drafts.filter(draft => draft.commentId !== deletingCommentId) };
}

export function toDeletedContents({ context }: TaskCommentListPieceInput) {
  const { comments, deletingCommentId } = context;
  return { comments: comments.filter(comment => comment.id !== deletingCommentId) };
}

export function toLoadedContents({ event }: TaskCommentListPieceInput) {
  assertEvent(event, 'loaded');
  return { comments: event.comments };
}

export function toRefusalContents({ event }: TaskCommentListPieceInput) {
  assertEvent(event, ['loadRefused', 'saveRefused']);
  return { rejection: event.rejection };
}

export function toOpenDeleteContents({ event }: TaskCommentListPieceInput) {
  assertEvent(event, 'deleteRequested');
  return { deletingCommentId: event.commentId, deleteProblem: null };
}

export function toDeleteProblemContents({ event }: TaskCommentListPieceInput) {
  assertEvent(event, ['deleteRefused', 'deleteUnconfirmed']);
  const deleteProblem = event.type === 'deleteRefused' ? event.rejection : 'unconfirmed';
  return { deleteProblem } as const;
}

export function readListRequest({ context }: TaskCommentListPieceInput): TaskCommentsRequest {
  return { taskId: context.taskId };
}

export function readDeleteRequest({ context }: TaskCommentListPieceInput): TaskCommentIdRequest {
  const { taskId, editEventId, deletingCommentId } = context;
  return { taskId, editEventId, id: deletingCommentId ?? '' };
}
