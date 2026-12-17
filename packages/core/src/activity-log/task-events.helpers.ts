import { toSortedJson } from '../task/sorted-json.helpers';
import type { Step, Task } from '../task/task.domain';
import type { FieldChange, NewActivityEvent, TaskEditedChanges } from './activity-log.domain';

export function toTaskAddedEvent(task: Task, occurredAt: string): NewActivityEvent {
  return {
    occurredAt,
    itemType: 'task',
    itemId: task.id,
    eventType: 'added',
    changes: {
      title: { old: null, new: task.title },
      steps: { old: null, new: toStepDefinitions(task.steps) },
      ...(task.status === 'ready' ? {} : { status: { old: null, new: task.status } }),
      ...(task.priority === 'none' ? {} : { priority: { old: null, new: task.priority } }),
      ...(task.due === null ? {} : { due: { old: null, new: task.due } }),
      ...(task.repeat === null ? {} : { repeat: { old: null, new: task.repeat } }),
    },
  };
}

export function toTaskDeletedEvent(task: Task, occurredAt: string): NewActivityEvent {
  return {
    occurredAt,
    itemType: 'task',
    itemId: task.id,
    eventType: 'deleted',
    changes: {
      title: { old: task.title, new: null },
      steps: { old: toStepDefinitions(task.steps), new: null },
      status: { old: task.status, new: null },
      priority: { old: task.priority, new: null },
      notes: { old: task.notes, new: null },
      due: { old: task.due, new: null },
      repeat: { old: task.repeat, new: null },
    },
  };
}

export function toTaskEditedEvents(
  before: Task,
  after: Task,
  occurredAt: string
): NewActivityEvent[] {
  const oldOrder = toSharedStepOrder(before.steps, after.steps);
  const newOrder = toSharedStepOrder(after.steps, before.steps);
  const changes = {
    ...toFieldChange('title', before.title, after.title),
    ...toFieldChange('priority', before.priority, after.priority),
    ...toFieldChange('notes', before.notes, after.notes),
    ...toFieldChange('stepOrder', oldOrder, newOrder),
    ...toFieldChange('due', before.due, after.due),
    ...toFieldChange('repeat', before.repeat, after.repeat),
  };

  if (Object.keys(changes).length === 0) {
    return [];
  }

  const event = {
    occurredAt,
    itemType: 'task' as const,
    itemId: after.id,
    eventType: 'edited' as const,
    changes,
  };
  return [event];
}

export function mergeTaskEditedChanges(
  earlier: TaskEditedChanges,
  later: TaskEditedChanges
): TaskEditedChanges {
  const [title] = mergeFieldChange(earlier.title, later.title);
  const [priority] = mergeFieldChange(earlier.priority, later.priority);
  const [notes] = mergeFieldChange(earlier.notes, later.notes);
  const [steps] = mergeFieldChange(earlier.steps, later.steps);
  const [stepOrder] = mergeFieldChange(earlier.stepOrder, later.stepOrder);
  const [due] = mergeFieldChange(earlier.due, later.due);
  const [repeat] = mergeFieldChange(earlier.repeat, later.repeat);

  return {
    ...(title === undefined ? {} : { title }),
    ...(priority === undefined ? {} : { priority }),
    ...(notes === undefined ? {} : { notes }),
    ...(steps === undefined ? {} : { steps }),
    ...(stepOrder === undefined ? {} : { stepOrder }),
    ...(due === undefined ? {} : { due }),
    ...(repeat === undefined ? {} : { repeat }),
  };
}

export function toStatusChangedEvents(
  before: Task,
  after: Task,
  occurredAt: string
): NewActivityEvent[] {
  const stepEvents = after.steps.flatMap(step => {
    const savedStep = before.steps.find(candidate => candidate.id === step.id);
    return savedStep === undefined ? [] : toStepStatusChangedEvents(savedStep, step, occurredAt);
  });

  if (before.status === after.status) {
    return stepEvents;
  }

  const taskEvent = {
    occurredAt,
    itemType: 'task' as const,
    itemId: after.id,
    eventType: 'statusChanged' as const,
    changes: { status: { old: before.status, new: after.status } },
  };
  return [...stepEvents, taskEvent];
}

function toStepStatusChangedEvents(
  before: Step,
  after: Step,
  occurredAt: string
): NewActivityEvent[] {
  if (before.status === after.status) {
    return [];
  }

  const isTimeSpentChanged = before.timeSpentSeconds !== after.timeSpentSeconds;
  const timeSpentSeconds = isTimeSpentChanged
    ? { timeSpentSeconds: { old: before.timeSpentSeconds, new: after.timeSpentSeconds } }
    : {};
  const event = {
    occurredAt,
    itemType: 'step' as const,
    itemId: after.id,
    eventType: 'statusChanged' as const,
    changes: { status: { old: before.status, new: after.status }, ...timeSpentSeconds },
  };
  return [event];
}

function toFieldChange<Field extends string, Value>(field: Field, old: Value, value: Value) {
  const isChanged = JSON.stringify(old) !== JSON.stringify(value);
  return isChanged ? ({ [field]: { old, new: value } } as Record<Field, FieldChange<Value>>) : {};
}

function toStepDefinitions(steps: Step[]) {
  return steps.map(({ id, title, estimateSeconds, loopCount }) => ({
    id,
    title,
    estimateSeconds,
    loopCount,
  }));
}

function mergeFieldChange<Value>(
  earlier: FieldChange<Value> | undefined,
  later: FieldChange<Value> | undefined
): FieldChange<Value>[] {
  const first = earlier ?? later;
  const last = later ?? earlier;

  if (first === undefined || last === undefined) {
    return [];
  }

  const change = { old: first.old, new: last.new };
  const oldText = toSortedJson(change.old);
  const newText = toSortedJson(change.new);
  return oldText === newText ? [] : [change];
}

function toSharedStepOrder(steps: Step[], otherSteps: Step[]): string[] {
  const otherStepIds = otherSteps.map(step => step.id);
  const otherIds = new Set(otherStepIds);
  const shared = steps.filter(step => otherIds.has(step.id));
  return shared.map(step => step.id);
}
