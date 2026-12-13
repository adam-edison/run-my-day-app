import type { Step } from '../task/task.domain';
import type { ActivityEvent } from './activity-log.domain';

export function toLastProgressEventIds(events: ActivityEvent[], restored: Step[]): string[] {
  const stepStatusEvents = events.filter(
    event => event.itemType === 'step' && event.eventType === 'statusChanged'
  );
  const statusTimes = stepStatusEvents.map(event => event.occurredAt);
  const lastTime = [...statusTimes].sort().at(-1);
  const lastStepEvents = stepStatusEvents.filter(event => event.occurredAt === lastTime);
  const isRestoredProgress = lastStepEvents.every(event => {
    const restoredStep = restored.find(step => step.id === event.itemId);
    const stepEvents = lastStepEvents.filter(candidate => candidate.itemId === event.itemId);
    return stepEvents.some(
      candidate =>
        'status' in candidate.changes && candidate.changes.status?.old === restoredStep?.status
    );
  });

  if (!isRestoredProgress || hasLaterDueMove(events, lastTime)) {
    return [];
  }

  const lastEvents = events.filter(
    event =>
      event.occurredAt === lastTime && event.eventType !== 'added' && event.eventType !== 'deleted'
  );
  return lastEvents.map(event => event.id);
}

function hasLaterDueMove(events: ActivityEvent[], lastTime: string | undefined): boolean {
  return events.some(
    event =>
      event.eventType === 'edited' &&
      'due' in event.changes &&
      lastTime !== undefined &&
      event.occurredAt > lastTime
  );
}
