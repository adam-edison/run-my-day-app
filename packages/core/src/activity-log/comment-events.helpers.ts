import type { TaskComment } from '../task-comment/task-comment.domain';
import type { NewActivityEvent } from './activity-log.domain';

export function toCommentEditedEvents(
  before: TaskComment,
  after: TaskComment,
  occurredAt: string
): NewActivityEvent[] {
  if (before.text === after.text) {
    return [];
  }

  const event = {
    occurredAt,
    itemType: 'comment' as const,
    itemId: after.id,
    eventType: 'edited' as const,
    changes: { text: { old: before.text, new: after.text } },
  };
  return [event];
}

export function toCommentDeletedEvent(comment: TaskComment, occurredAt: string): NewActivityEvent {
  return {
    occurredAt,
    itemType: 'comment',
    itemId: comment.id,
    eventType: 'deleted',
    changes: { text: { old: comment.text, new: null } },
  };
}
