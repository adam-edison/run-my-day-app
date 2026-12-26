import { toFinishedLoopTotal, toRoundCount } from '../task/step-loops.helpers';
import type { Step, Task } from '../task/task.domain';
import type { ActivityEvent, UndoneCompletion } from './activity-log.domain';

export function toLastProgressEventIds(
  events: ActivityEvent[],
  restored: Pick<Task, 'steps' | 'groups'>
): string[] {
  const stepStatusEvents = events.filter(
    event =>
      event.itemType === 'step' &&
      (event.eventType === 'statusChanged' || event.eventType === 'loopEnded')
  );
  const statusTimes = stepStatusEvents.map(event => event.occurredAt);
  const lastTime = [...statusTimes].sort().at(-1);
  const lastStepEvents = stepStatusEvents.filter(event => event.occurredAt === lastTime);
  const isRestoredProgress = lastStepEvents.every(event => {
    const restoredStep = restored.steps.find(step => step.id === event.itemId);
    const stepEvents = lastStepEvents.filter(candidate => candidate.itemId === event.itemId);
    return stepEvents.some(candidate => isEventBefore(candidate, restoredStep, restored.groups));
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

export function toUndoneEventIds(
  events: ActivityEvent[],
  { occurredAt, changedStepIds, isTaskCompletion, isReopened }: UndoneCompletion
): string[] {
  if (isTaskCompletion && hasLaterDueMove(events, occurredAt)) {
    return [];
  }

  const completing = events.filter(isTaskDoneEvent).at(-1);
  const taskTimes = [
    ...(isTaskCompletion ? [occurredAt] : []),
    ...(isReopened && completing !== undefined ? [completing.occurredAt] : []),
  ];
  const undone = events.filter(event => {
    const isProgress = event.eventType !== 'added' && event.eventType !== 'deleted';
    const isTaskEvent = event.itemType === 'task' && taskTimes.includes(event.occurredAt);
    const isStepOfTask = isTaskCompletion || changedStepIds.includes(event.itemId);
    const isStepEvent =
      event.itemType === 'step' && event.occurredAt === occurredAt && isStepOfTask;
    return isProgress && (isTaskEvent || isStepEvent);
  });
  return undone.map(event => event.id);
}

function isTaskDoneEvent(event: ActivityEvent): boolean {
  return (
    event.itemType === 'task' &&
    event.eventType === 'statusChanged' &&
    event.changes.status.new === 'done'
  );
}

function isEventBefore(
  event: ActivityEvent,
  step: Step | undefined,
  groups: Task['groups']
): boolean {
  if (event.eventType !== 'loopEnded') {
    return 'status' in event.changes && event.changes.status?.old === step?.status;
  }

  const roundCount = toRoundCount(step?.groupId, groups);
  return (
    step !== undefined && toFinishedLoopTotal(step, roundCount) === event.changes.finishedLoops.old
  );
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
