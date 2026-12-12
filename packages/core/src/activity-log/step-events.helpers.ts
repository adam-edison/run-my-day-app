import type { Task } from '../task/task.domain';
import {
  type ActivityEvent,
  editEventWindowMilliseconds,
  type EditEventAction,
  type StepChange,
  type StepChangeEvent,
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
    const { title, estimateSeconds } = open.changes;
    return { type: 'present', title: title.old, estimateSeconds: estimateSeconds.old };
  }

  if (open.eventType !== 'edited' || beforeSave.type === 'missing') {
    return beforeSave;
  }

  const { title, estimateSeconds } = open.changes;
  return {
    type: 'present',
    title: title?.old ?? beforeSave.title,
    estimateSeconds: estimateSeconds?.old ?? beforeSave.estimateSeconds,
  };
}

function toAddedChanges({ title, estimateSeconds }: Extract<StepState, { type: 'present' }>) {
  return {
    eventType: 'added' as const,
    changes: {
      title: { old: null, new: title },
      estimateSeconds: { old: null, new: estimateSeconds },
    },
  };
}

function toDeletedChanges({ title, estimateSeconds }: Extract<StepState, { type: 'present' }>) {
  return {
    eventType: 'deleted' as const,
    changes: {
      title: { old: title, new: null },
      estimateSeconds: { old: estimateSeconds, new: null },
    },
  };
}

function toFieldChanges(
  before: Extract<StepState, { type: 'present' }>,
  after: Extract<StepState, { type: 'present' }>
) {
  const isTitleChanged = before.title !== after.title;
  const isEstimateChanged = before.estimateSeconds !== after.estimateSeconds;
  const title = isTitleChanged ? { title: { old: before.title, new: after.title } } : {};
  const estimate = { old: before.estimateSeconds, new: after.estimateSeconds };
  const estimateSeconds = isEstimateChanged ? { estimateSeconds: estimate } : {};
  return { ...title, ...estimateSeconds };
}

function toStepState(task: Task, stepId: string): StepState {
  const step = task.steps.find(candidate => candidate.id === stepId);

  if (step === undefined) {
    return { type: 'missing' };
  }

  return { type: 'present', title: step.title, estimateSeconds: step.estimateSeconds };
}

function isSameState(first: StepState, second: StepState): boolean {
  return JSON.stringify(first) === JSON.stringify(second);
}
