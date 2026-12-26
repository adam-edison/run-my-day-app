import type { ActivityEvent } from '@run-my-day/core/activity-log';

export function toTaskAdded(title: string, occurredAt: string): ActivityEvent {
  return {
    id: `${title}-added`,
    occurredAt,
    itemType: 'task',
    itemId: title,
    eventType: 'added',
    changes: { title: { old: null, new: title }, steps: { old: null, new: [] } },
  };
}

export function toTaskRenamed(
  { from, to }: { from: string; to: string },
  occurredAt: string
): ActivityEvent {
  return {
    id: `${from}-renamed`,
    occurredAt,
    itemType: 'task',
    itemId: from,
    eventType: 'edited',
    changes: { title: { old: from, new: to } },
  };
}
