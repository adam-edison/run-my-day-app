import { commentTextSchema, type TaskComment } from '../task-comment/task-comment.domain';
import type { CommentContents, CommentDraft, CommentRow } from './task-comment-list.domain';

export function toCommentRows({ comments, drafts }: CommentContents): CommentRow[] {
  const newRows = drafts
    .filter(draft => draft.commentId === null)
    .map(({ key, text }) => ({ key, commentId: null, createdAt: null, text }));
  const savedRows = comments.map(({ id, createdAt, text }) => {
    const draft = drafts.find(candidate => candidate.commentId === id);
    return { key: draft?.key ?? id, commentId: id, createdAt, text: draft?.text ?? text };
  });
  return [...newRows, ...savedRows];
}

export function changeCommentText(
  { comments, drafts }: CommentContents,
  { key, text }: { key: string; text: string }
): CommentDraft[] {
  if (drafts.some(draft => draft.key === key)) {
    return drafts.map(draft => (draft.key === key ? { ...draft, text } : draft));
  }

  const isSavedComment = comments.some(comment => comment.id === key);
  return isSavedComment ? [...drafts, { key, commentId: key, text, isOpen: true }] : drafts;
}

export function leaveComment({ comments, drafts }: CommentContents, key: string): CommentDraft[] {
  const left = drafts.map(draft => (draft.key === key ? { ...draft, isOpen: false } : draft));
  return keepNeededDrafts(comments, left);
}

export function closeComments({ comments, drafts }: CommentContents): CommentDraft[] {
  const closed = drafts.map(draft => ({ ...draft, isOpen: false }));
  return keepNeededDrafts(comments, closed);
}

export function recordSavedComment(
  { comments, drafts }: CommentContents,
  saved: TaskComment,
  sentDraft: CommentDraft
): CommentContents {
  const savedComments =
    sentDraft.commentId === null
      ? [saved, ...comments]
      : comments.map(comment => (comment.id === saved.id ? saved : comment));
  const savedDrafts = drafts.map(draft =>
    draft.key === sentDraft.key ? { ...draft, commentId: saved.id } : draft
  );
  return { comments: savedComments, drafts: keepNeededDrafts(savedComments, savedDrafts) };
}

export function findUnsavedDrafts({ comments, drafts }: CommentContents): CommentDraft[] {
  return drafts.filter(draft => isUnsavedDraft(comments, draft));
}

function keepNeededDrafts(comments: TaskComment[], drafts: CommentDraft[]): CommentDraft[] {
  return drafts.filter(draft => draft.isOpen || isUnsavedDraft(comments, draft));
}

function isUnsavedDraft(comments: TaskComment[], { commentId, text }: CommentDraft): boolean {
  const parsed = commentTextSchema.safeParse(text);
  const savedText = comments.find(comment => comment.id === commentId)?.text;
  return parsed.success && parsed.data !== savedText;
}
