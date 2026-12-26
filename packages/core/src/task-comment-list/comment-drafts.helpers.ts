import { commentTextSchema, type TaskComment } from '../task-comment/task-comment.domain';
import type {
  CommentContents,
  CommentDraft,
  CommentRow,
  RowKeys,
} from './task-comment-list.domain';

export function toCommentRows({ comments, drafts, rowKeys }: CommentContents): CommentRow[] {
  const newRows = drafts
    .filter(draft => draft.commentId === null)
    .map(({ key, text }) => ({ key, commentId: null, createdAt: null, text }));
  const savedRows = comments.map(({ id, createdAt, text }) => {
    const draft = drafts.find(candidate => candidate.commentId === id);
    return { key: toRowKey(rowKeys, id), commentId: id, createdAt, text: draft?.text ?? text };
  });
  return [...newRows, ...savedRows];
}

export function changeCommentText(
  { comments, drafts, rowKeys }: CommentContents,
  { key, text }: { key: string; text: string }
): CommentDraft[] {
  if (drafts.some(draft => draft.key === key)) {
    return drafts.map(draft => (draft.key === key ? { ...draft, text } : draft));
  }

  const saved = comments.find(({ id }) => toRowKey(rowKeys, id) === key);
  return saved === undefined
    ? drafts
    : [...drafts, { key, commentId: saved.id, text, isOpen: true }];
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
  { comments, drafts, rowKeys }: CommentContents,
  saved: TaskComment,
  sentDraft: CommentDraft
): CommentContents {
  const isNew = sentDraft.commentId === null && !comments.some(({ id }) => id === saved.id);
  const savedComments = isNew
    ? [saved, ...comments]
    : comments.map(comment => (comment.id === saved.id ? saved : comment));
  const savedDrafts = drafts.map(draft =>
    draft.key === sentDraft.key ? { ...draft, commentId: saved.id } : draft
  );
  return {
    comments: savedComments,
    drafts: keepNeededDrafts(savedComments, savedDrafts),
    rowKeys: { ...rowKeys, [saved.id]: sentDraft.key },
  };
}

export function refreshComments(
  { comments: before, drafts, rowKeys }: CommentContents,
  comments: TaskComment[]
): CommentContents {
  const kept = drafts.filter(
    ({ commentId }) => commentId === null || comments.some(({ id }) => id === commentId)
  );
  const current = kept.map(draft => toCurrentDraft(before, comments, draft));
  return { comments, drafts: keepNeededDrafts(comments, current), rowKeys };
}

export function restoreDrafts(
  { comments, drafts, rowKeys }: CommentContents,
  kept: CommentDraft[]
): CommentContents {
  const closed = kept.map(draft => ({ ...draft, isOpen: false }));
  const keptKeys = closed.flatMap(({ commentId, key }) =>
    commentId === null ? [] : [[commentId, key]]
  );
  return {
    comments,
    drafts: [...keepNeededDrafts(comments, closed), ...drafts],
    rowKeys: { ...rowKeys, ...Object.fromEntries(keptKeys) },
  };
}

export function findUnsavedDrafts({ comments, drafts }: CommentContents): CommentDraft[] {
  return drafts.filter(draft => isUnsavedDraft(comments, draft));
}

function toRowKey(rowKeys: RowKeys, commentId: string): string {
  return rowKeys[commentId] ?? commentId;
}

function keepNeededDrafts(comments: TaskComment[], drafts: CommentDraft[]): CommentDraft[] {
  return drafts.filter(draft => draft.isOpen || isUnsavedDraft(comments, draft));
}

function toCurrentDraft(
  before: TaskComment[],
  after: TaskComment[],
  draft: CommentDraft
): CommentDraft {
  const previous = before.find(({ id }) => id === draft.commentId);
  const latest = after.find(({ id }) => id === draft.commentId);
  const typed = commentTextSchema.safeParse(draft.text);
  const isUntouched = previous !== undefined && typed.data === previous.text;
  const isEdited = latest !== undefined && latest.text !== previous?.text;
  return isUntouched && isEdited ? { ...draft, text: latest.text } : draft;
}

function isUnsavedDraft(comments: TaskComment[], { commentId, text }: CommentDraft): boolean {
  const parsed = commentTextSchema.safeParse(text);
  const savedText = comments.find(comment => comment.id === commentId)?.text;
  return parsed.success && parsed.data !== savedText;
}
