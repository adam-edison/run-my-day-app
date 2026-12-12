import type { TaskStatus } from '../task/task.domain';
import type { ActivityEvent, TaskCompletion } from './activity-log.domain';

export function toLastCompletion(events: ActivityEvent[], taskId: string): TaskCompletion {
  const doneEvents = events.filter(event => isTaskDoneEvent(event, taskId));
  const lastDone = doneEvents.at(-1);

  if (
    lastDone === undefined ||
    lastDone.itemType !== 'task' ||
    lastDone.eventType !== 'statusChanged'
  ) {
    return { statusBeforeDone: 'ready', stepIds: [] };
  }

  const stepEvents = events.filter(
    event => isStepDoneEvent(event) && event.occurredAt === lastDone.occurredAt
  );
  const stepIds = stepEvents.map(event => event.itemId);
  const statusBeforeDone: TaskStatus = lastDone.changes.status.old;
  return { statusBeforeDone, stepIds };
}

function isTaskDoneEvent(event: ActivityEvent, taskId: string): boolean {
  return (
    event.itemType === 'task' &&
    event.itemId === taskId &&
    event.eventType === 'statusChanged' &&
    event.changes.status.new === 'done'
  );
}

function isStepDoneEvent(event: ActivityEvent): boolean {
  return (
    event.itemType === 'step' &&
    event.eventType === 'statusChanged' &&
    event.changes.status.new === 'done'
  );
}
