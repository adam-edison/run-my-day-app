import type { TaskComment } from '../task-comment/task-comment.domain';
import type { ActivityEvent, EditEventAction } from './activity-log.domain';
import type { CommentChange, CommentChangeEvent, CommentState } from './comment-events.domain';
import { toMergedEditAction } from './edit-merging.helpers';

export function toCommentEditAction(
  openEvents: ActivityEvent[],
  change: CommentChange,
  occurredAt: string
): EditEventAction {
  const [open] = openEvents;
  const visitStart = open === undefined ? change.before : toVisitStart(open);
  const [event] = toCommentChangeEvents({ ...change, before: visitStart }, occurredAt);
  return toMergedEditAction(open, event);
}

export function toCommentDeletedEvents(
  comments: TaskComment[],
  taskId: string,
  occurredAt: string
): CommentChangeEvent[] {
  return comments.flatMap(comment => {
    const before = { type: 'present' as const, text: comment.text };
    const change = { commentId: comment.id, taskId, before, after: { type: 'missing' as const } };
    return toCommentChangeEvents(change, occurredAt);
  });
}

function toCommentChangeEvents(
  { commentId, taskId, before, after }: CommentChange,
  occurredAt: string
): CommentChangeEvent[] {
  const fields = { occurredAt, itemType: 'comment' as const, itemId: commentId, taskId };

  if (before.type === 'missing') {
    return after.type === 'missing'
      ? []
      : [{ ...fields, eventType: 'added', changes: { text: { old: null, new: after.text } } }];
  }

  if (after.type === 'missing') {
    return [
      { ...fields, eventType: 'deleted', changes: { text: { old: before.text, new: null } } },
    ];
  }

  const changes = { text: { old: before.text, new: after.text } };
  return before.text === after.text ? [] : [{ ...fields, eventType: 'edited', changes }];
}

function toVisitStart(open: ActivityEvent): CommentState {
  if (open.itemType !== 'comment' || open.eventType === 'added') {
    return { type: 'missing' };
  }

  return { type: 'present', text: open.changes.text.old };
}
