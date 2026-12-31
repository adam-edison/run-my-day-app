import { isSameValue } from '../change/item-changes.helpers';
import { toFinishedLoopTotal, toRoundCounts } from '../task/step-loops.helpers';
import type { Step, Task } from '../task/task.domain';
import type { ActivityEvent, UndoneCompletion } from './activity-log.domain';

const progressEventTypes = ['statusChanged', 'loopEnded', 'edited', 'extraCompletion'];

export function toRestoredEventIds(events: ActivityEvent[], before: Task, after: Task): string[] {
  const progressBefore = [before.steps, before.lastCompletedAt];
  const progressAfter = [after.steps, after.lastCompletedAt];
  return isSameValue(progressBefore, progressAfter) ? [] : toLastProgressEventIds(events, after);
}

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
    event => event.occurredAt === lastTime && progressEventTypes.includes(event.eventType)
  );
  return lastEvents.map(event => event.id);
}

export function toUndoneEventIds(
  events: ActivityEvent[],
  { occurredAt, changedStepIds, isTaskChange, isReopened }: UndoneCompletion
): string[] {
  if (isTaskChange && hasLaterDueMove(events, occurredAt)) {
    return [];
  }

  const completing = events.filter(isTaskDoneEvent).at(-1);
  const taskTimes = [
    ...(isTaskChange ? [occurredAt] : []),
    ...(isReopened && completing !== undefined ? [completing.occurredAt] : []),
  ];
  const undone = events.filter(event => {
    const isProgress = progressEventTypes.includes(event.eventType);
    const isTaskEvent = event.itemType === 'task' && taskTimes.includes(event.occurredAt);
    const isStepOfTask = isTaskChange || changedStepIds.includes(event.itemId);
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

  const counts = toRoundCounts(step?.groupId, groups);
  return (
    step !== undefined && toFinishedLoopTotal(step, counts) === event.changes.finishedLoops.old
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
