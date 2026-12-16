import type { Task } from '../task/task.domain';
import {
  type ActivityEvent,
  editEventWindowMilliseconds,
  type EditEventAction,
  type PresentStepState,
  type StepChange,
  type StepChangeEvent,
  type StepEditedChanges,
  type StepEventFields,
  type StepState,
} from './activity-log.domain';

export function toStepChanges(before: Task, after: Task): StepChange[] {
  const stepIds = [...after.steps, ...before.steps].map(step => step.id);
  const uniqueIds = [...new Set(stepIds)];
  const changes = uniqueIds.map(stepId => ({
    stepId,
    before: toStepState(before, stepId),
    after: toStepState(after, stepId),
  }));
  return changes.filter(change => !isSameState(change.before, change.after));
}

export function toOpenStepEvents(
  latestEvents: ActivityEvent[],
  eventId: string,
  now: string
): ActivityEvent[] {
  const since = Date.parse(now) - editEventWindowMilliseconds;
  return latestEvents.filter(
    event => event.id === eventId && Date.parse(event.occurredAt) >= since
  );
}

export function toStepEditAction(
  openEvents: ActivityEvent[],
  change: StepChange,
  occurredAt: string
): EditEventAction {
  const [open] = openEvents;
  const visitStart = open === undefined ? change.before : toVisitStart(open, change.before);
  const fields = { itemId: change.stepId, occurredAt };
  const [event] = toStepChangeEvents(visitStart, change.after, fields);

  if (open === undefined) {
    return event === undefined ? { type: 'none' } : { type: 'add', event };
  }

  return event === undefined
    ? { type: 'delete', id: open.id }
    : { type: 'replace', event: { ...event, id: open.id } };
}

function toStepChangeEvents(
  oldState: StepState,
  newState: StepState,
  { itemId, occurredAt }: StepEventFields
): StepChangeEvent[] {
  const fields = { occurredAt, itemType: 'step' as const, itemId };

  if (oldState.type === 'missing') {
    return newState.type === 'missing' ? [] : [{ ...fields, ...toAddedChanges(newState) }];
  }

  if (newState.type === 'missing') {
    return [{ ...fields, ...toDeletedChanges(oldState) }];
  }

  const changes = toFieldChanges(oldState, newState);
  return Object.keys(changes).length === 0 ? [] : [{ ...fields, eventType: 'edited', changes }];
}

function toVisitStart(open: ActivityEvent, beforeSave: StepState): StepState {
  if (open.itemType !== 'step' || open.eventType === 'added') {
    return { type: 'missing' };
  }

  if (open.eventType === 'deleted') {
    const { title, estimateSeconds, loopCount } = open.changes;
    return {
      type: 'present',
      title: title.old,
      estimateSeconds: estimateSeconds.old,
      loopCount: loopCount.old,
    };
  }

  if (open.eventType !== 'edited' || beforeSave.type === 'missing') {
    return beforeSave;
  }

  return toEditStart(open.changes, beforeSave);
}

function toEditStart(
  { title, estimateSeconds, loopCount }: StepEditedChanges,
  beforeSave: PresentStepState
): StepState {
  return {
    type: 'present',
    title: title?.old ?? beforeSave.title,
    estimateSeconds: estimateSeconds?.old ?? beforeSave.estimateSeconds,
    loopCount: loopCount?.old ?? beforeSave.loopCount,
  };
}

function toAddedChanges({ title, estimateSeconds, loopCount }: PresentStepState) {
  return {
    eventType: 'added' as const,
    changes: {
      title: { old: null, new: title },
      estimateSeconds: { old: null, new: estimateSeconds },
      loopCount: { old: null, new: loopCount },
    },
  };
}

function toDeletedChanges({ title, estimateSeconds, loopCount }: PresentStepState) {
  return {
    eventType: 'deleted' as const,
    changes: {
      title: { old: title, new: null },
      estimateSeconds: { old: estimateSeconds, new: null },
      loopCount: { old: loopCount, new: null },
    },
  };
}

function toFieldChanges(before: PresentStepState, after: PresentStepState) {
  const isTitleChanged = before.title !== after.title;
  const isEstimateChanged = before.estimateSeconds !== after.estimateSeconds;
  const title = isTitleChanged ? { title: { old: before.title, new: after.title } } : {};
  const estimate = { old: before.estimateSeconds, new: after.estimateSeconds };
  const estimateSeconds = isEstimateChanged ? { estimateSeconds: estimate } : {};
  const isLoopCountChanged = before.loopCount !== after.loopCount;
  const loops = { old: before.loopCount, new: after.loopCount };
  const loopCount = isLoopCountChanged ? { loopCount: loops } : {};
  return { ...title, ...estimateSeconds, ...loopCount };
}

function toStepState(task: Task, stepId: string): StepState {
  const step = task.steps.find(candidate => candidate.id === stepId);

  if (step === undefined) {
    return { type: 'missing' };
  }

  const { title, estimateSeconds, loopCount } = step;
  return { type: 'present', title, estimateSeconds, loopCount };
}

function isSameState(first: StepState, second: StepState): boolean {
  return JSON.stringify(first) === JSON.stringify(second);
}
