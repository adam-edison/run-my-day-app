import type { Step, Task } from '../task/task.domain';
import type { NewActivityEvent } from './activity-log.domain';

export function toTaskAddedEvent(task: Task, occurredAt: string): NewActivityEvent {
  return {
    occurredAt,
    itemType: 'task',
    itemId: task.id,
    eventType: 'added',
    changes: {
      title: { old: null, new: task.title },
      steps: { old: null, new: toStepDefinitions(task.steps) },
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
    },
  };
}

export function toTaskEditedEvents(
  before: Task,
  after: Task,
  occurredAt: string
): NewActivityEvent[] {
  const oldSteps = toStepDefinitions(before.steps);
  const newSteps = toStepDefinitions(after.steps);
  const changes = {
    ...toFieldChange('title', before.title, after.title),
    ...toFieldChange('priority', before.priority, after.priority),
    ...toFieldChange('notes', before.notes, after.notes),
    ...toFieldChange('steps', oldSteps, newSteps),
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

function toStepDefinitions(steps: Step[]) {
  return steps.map(({ id, title, estimateSeconds }) => ({ id, title, estimateSeconds }));
}

function toFieldChange<Field extends string, Value>(field: Field, old: Value, value: Value) {
  const isChanged = JSON.stringify(old) !== JSON.stringify(value);
  return isChanged
    ? ({ [field]: { old, new: value } } as Record<Field, { old: Value; new: Value }>)
    : {};
}
