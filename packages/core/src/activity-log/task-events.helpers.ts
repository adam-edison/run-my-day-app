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
  const isTitleChanged = before.title !== after.title;
  const isStepsChanged = JSON.stringify(oldSteps) !== JSON.stringify(newSteps);
  const isDueChanged = JSON.stringify(before.due) !== JSON.stringify(after.due);
  const isRepeatChanged = JSON.stringify(before.repeat) !== JSON.stringify(after.repeat);

  if (!isTitleChanged && !isStepsChanged && !isDueChanged && !isRepeatChanged) {
    return [];
  }

  const title = isTitleChanged ? { title: { old: before.title, new: after.title } } : {};
  const steps = isStepsChanged ? { steps: { old: oldSteps, new: newSteps } } : {};
  const due = isDueChanged ? { due: { old: before.due, new: after.due } } : {};
  const repeat = isRepeatChanged ? { repeat: { old: before.repeat, new: after.repeat } } : {};
  const event = {
    occurredAt,
    itemType: 'task' as const,
    itemId: after.id,
    eventType: 'edited' as const,
    changes: { ...title, ...steps, ...due, ...repeat },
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
