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
  refreshComments,
  restoreDrafts,
} from './comment-drafts.helpers';
import type {
  CommentDraft,
  SaveCommentRequest,
  TaskCommentListContext,
  TaskCommentListPieceInput,
} from './task-comment-list.domain';

export function hasUnsavedDraft({ context }: TaskCommentListPieceInput): boolean {
  return findUnsavedDrafts(context).length > 0;
}

export function hasSendableDraft({ context }: TaskCommentListPieceInput): boolean {
  return findSendableDrafts(context).length > 0;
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
  return {
    drafts: changeCommentText(context, event),
    refusals: context.refusals.filter(({ key }) => key !== event.key),
  };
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
  return restoreDrafts(context, event.drafts);
}

export function toSentContents({ context }: TaskCommentListPieceInput) {
  return { sentDraft: findSendableDrafts(context)[0] ?? null };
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
  const { comments, drafts, rowKeys } = contents;
  return { comments, drafts, rowKeys, sentDraft: null, retryCount: 0 };
}

export function toDeleteStartedContents({ context }: TaskCommentListPieceInput) {
  const { drafts, deletingCommentId } = context;
  return {
    drafts: drafts.filter(draft => draft.commentId !== deletingCommentId),
    deletingDraft: drafts.find(draft => draft.commentId === deletingCommentId) ?? null,
  };
}

export function toDeletedContents({ context }: TaskCommentListPieceInput) {
  const { comments, deletingCommentId } = context;
  return {
    comments: comments.filter(comment => comment.id !== deletingCommentId),
    deletingDraft: null,
  };
}

export function toLoadedContents({ event }: TaskCommentListPieceInput) {
  assertEvent(event, 'loaded');
  return { comments: event.comments };
}

export function toRefreshedContents({ context, event }: TaskCommentListPieceInput) {
  assertEvent(event, 'loaded');
  const { comments } = event;
  const isTypedCommentGone = findUnsavedDrafts(context).some(
    ({ commentId }) => commentId !== null && !comments.some(({ id }) => id === commentId)
  );
  const deleteProblem = isTypedCommentGone ? 'deletedElsewhere' : context.deleteProblem;
  return { ...refreshComments(context, comments), deleteProblem } as const;
}

export function toLoadRefusalContents({ event }: TaskCommentListPieceInput) {
  assertEvent(event, 'loadRefused');
  return { rejection: event.rejection };
}

export function toSaveRefusalContents({ context, event }: TaskCommentListPieceInput) {
  assertEvent(event, 'saveRefused');
  const { drafts, refusals, sentDraft } = context;
  const current = drafts.find(({ key }) => key === sentDraft?.key);
  const isSameText = current !== undefined && current.text === sentDraft?.text;
  return {
    refusals: isSameText
      ? [...refusals, { key: current.key, rejection: event.rejection }]
      : refusals,
  };
}

export function toShownRefusalContents({ context }: TaskCommentListPieceInput) {
  const unsavedKeys = findUnsavedDrafts(context).map(({ key }) => key);
  const shown = context.refusals.find(({ key }) => unsavedKeys.includes(key));
  return { rejection: shown?.rejection ?? null };
}

export function toOpenDeleteContents({ event }: TaskCommentListPieceInput) {
  assertEvent(event, 'deleteRequested');
  return { deletingCommentId: event.commentId, deleteProblem: null };
}

export function toDeleteProblemContents({ context, event }: TaskCommentListPieceInput) {
  assertEvent(event, ['deleteRefused', 'deleteUnconfirmed']);
  const deleteProblem = event.type === 'deleteRefused' ? event.rejection : 'unconfirmed';
  const { deletingDraft } = context;
  const contents = deletingDraft === null ? context : restoreDrafts(context, [deletingDraft]);
  return { deleteProblem, drafts: contents.drafts, deletingDraft: null } as const;
}

export function readListRequest({ context }: TaskCommentListPieceInput): TaskCommentsRequest {
  return { taskId: context.taskId };
}

export function readDeleteRequest({ context }: TaskCommentListPieceInput): TaskCommentIdRequest {
  const { taskId, editEventId, deletingCommentId } = context;
  return { taskId, editEventId, id: deletingCommentId ?? '' };
}

function findSendableDrafts(context: TaskCommentListContext): CommentDraft[] {
  const refusedKeys = context.refusals.map(({ key }) => key);
  return findUnsavedDrafts(context).filter(({ key }) => !refusedKeys.includes(key));
}
