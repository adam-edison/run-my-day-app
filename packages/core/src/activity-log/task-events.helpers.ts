import type { Step, StepGroup, Task } from '../task/task.domain';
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
      groups: { old: toGroupDefinitions(task.groups), new: null },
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
  const isPriorityChanged = before.priority !== after.priority;
  const isStepsChanged = JSON.stringify(oldSteps) !== JSON.stringify(newSteps);
  const oldGroups = toGroupDefinitions(before.groups);
  const newGroups = toGroupDefinitions(after.groups);
  const isGroupsChanged = JSON.stringify(oldGroups) !== JSON.stringify(newGroups);

  if (!isTitleChanged && !isPriorityChanged && !isStepsChanged && !isGroupsChanged) {
    return [];
  }

  const title = isTitleChanged ? { title: { old: before.title, new: after.title } } : {};
  const priority = isPriorityChanged
    ? { priority: { old: before.priority, new: after.priority } }
    : {};
  const steps = isStepsChanged ? { steps: { old: oldSteps, new: newSteps } } : {};
  const groups = isGroupsChanged ? { groups: { old: oldGroups, new: newGroups } } : {};
  const event = {
    occurredAt,
    itemType: 'task' as const,
    itemId: after.id,
    eventType: 'edited' as const,
    changes: { ...title, ...priority, ...steps, ...groups },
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
  return steps.map(({ id, title, estimateSeconds, loopCount, groupId }) => ({
    id,
    title,
    estimateSeconds,
    loopCount,
    groupId,
  }));
}

function toGroupDefinitions(groups: StepGroup[]) {
  return groups.map(({ id, title, loopCount, parentGroupId }) => ({
    id,
    title,
    loopCount,
    parentGroupId,
  }));
}
