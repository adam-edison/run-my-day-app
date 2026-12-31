import type { Task } from '../task/task.domain';
import type { NewActivityEvent } from './activity-log.domain';
import { toStatusChangedEvents } from './task-events.helpers';

export function toExtraCompletionEvents(
  completionEvents: NewActivityEvent[],
  { completed, restarted }: { completed: Task; restarted: Task },
  occurredAt: string
): NewActivityEvent[] {
  const restartEvents = toStatusChangedEvents(completed, restarted, occurredAt);
  const events = [...completionEvents, ...restartEvents];
  const taskEvent = {
    occurredAt,
    itemType: 'task' as const,
    itemId: restarted.id,
    eventType: 'extraCompletion' as const,
    changes: { due: restarted.due },
  };
  return [...events.filter(event => event.itemType === 'step'), taskEvent];
}
