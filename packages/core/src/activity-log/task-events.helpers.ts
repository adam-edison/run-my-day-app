import type { Label } from '../label/label.domain';
import { toTaskLabelNames } from '../label/label-tree.helpers';
import { isAnnouncementOn } from '../task/announcement-setting.helpers';
import { toRoundCounts } from '../task/step-loops.helpers';
import { toGroupPath } from '../task/step-tree.helpers';
import type { Step, Task } from '../task/task.domain';
import type { NewActivityEvent, TaskSave } from './activity-log.domain';
import { toLoopEndedEvents } from './loop-events.helpers';
import { toFieldChange } from './field-change.helpers';

export function toTaskAddedEvent(
  task: Task,
  occurredAt: string,
  labels: Label[] = []
): NewActivityEvent {
  const { category, tags } = toTaskLabelNames(labels, task);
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
      ...(category === null ? {} : { category: { old: null, new: category } }),
      ...(tags.length === 0 ? {} : { tags: { old: null, new: tags } }),
      ...(task.due === null ? {} : { due: { old: null, new: task.due } }),
      ...(task.repeat === null ? {} : { repeat: { old: null, new: task.repeat } }),
    },
  };
}

export function toTaskEditedEvents(
  before: Task,
  after: Task,
  occurredAt: string
): NewActivityEvent[] {
  return toTaskSavedEvents({ before, after, labels: [], occurredAt });
}

export function toTaskSavedEvents({
  before,
  after,
  labels,
  occurredAt,
}: TaskSave): NewActivityEvent[] {
  const oldNames = toTaskLabelNames(labels, before);
  const newNames = toTaskLabelNames(labels, after);
  const oldOrder = toSharedStepOrder(before.steps, after.steps);
  const newOrder = toSharedStepOrder(after.steps, before.steps);
  const oldGroups = toSharedStepGroups(before, after);
  const newGroups = toSharedStepGroups(after, before);
  const announcedBefore = isAnnouncementOn(before.announcesResuming);
  const announcedAfter = isAnnouncementOn(after.announcesResuming);
  const changes = {
    ...toFieldChange('title', before.title, after.title),
    ...toFieldChange('priority', before.priority, after.priority),
    ...toFieldChange('category', oldNames.category, newNames.category),
    ...toFieldChange('tags', oldNames.tags, newNames.tags),
    ...toFieldChange('notes', before.notes, after.notes),
    ...toFieldChange('announcesResuming', announcedBefore, announcedAfter),
    ...toFieldChange(
      'extraCompletions',
      before.extraCompletions ?? false,
      after.extraCompletions ?? false
    ),
    ...toFieldChange('stepOrder', oldOrder, newOrder),
    ...toFieldChange('stepGroups', oldGroups, newGroups),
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
  return toProgressEvents({ before, after, occurredAt }, toStepStatusChangedEvents);
}

export function toStepsFinishedEvents(
  before: Task,
  after: Task,
  occurredAt: string
): NewActivityEvent[] {
  return toProgressEvents({ before, after, occurredAt }, (savedStep, step) => {
    const counts = toRoundCounts(savedStep.groupId, before.groups);
    const loopEvents = toLoopEndedEvents(savedStep, step, { counts, occurredAt });
    return loopEvents.length === 0
      ? toStepStatusChangedEvents(savedStep, step, occurredAt)
      : loopEvents;
  });
}

export function toExtraCompletionEvents(
  completionEvents: NewActivityEvent[],
  { completed, restarted }: { completed: Task; restarted: Task },
  occurredAt: string
): NewActivityEvent[] {
  const restartEvents = toStatusChangedEvents(completed, restarted, occurredAt);
  const events = [...completionEvents, ...restartEvents];
  const taskEvent = {
    occurredAt,
    itemType: 'task' as const,
    itemId: restarted.id,
    eventType: 'extraCompletion' as const,
    changes: { due: restarted.due },
  };
  return [...events.filter(event => event.itemType === 'step'), taskEvent];
}

function toProgressEvents(
  { before, after, occurredAt }: { before: Task; after: Task; occurredAt: string },
  toStepEvents: (before: Step, after: Step, occurredAt: string) => NewActivityEvent[]
): NewActivityEvent[] {
  const stepEvents = after.steps.flatMap(step => {
    const savedStep = before.steps.find(candidate => candidate.id === step.id);
    return savedStep === undefined ? [] : toStepEvents(savedStep, step, occurredAt);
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
  return steps.map(({ id, title, estimateSeconds, loopCount, waitForDone, runsInBackground }) => ({
    id,
    title,
    estimateSeconds,
    loopCount,
    waitForDone,
    ...(runsInBackground ? { runsInBackground } : {}),
  }));
}

function toSharedStepOrder(steps: Step[], otherSteps: Step[]): string[] {
  const otherStepIds = otherSteps.map(step => step.id);
  const otherIds = new Set(otherStepIds);
  const shared = steps.filter(step => otherIds.has(step.id));
  return shared.map(step => step.id);
}

function toSharedStepGroups({ steps, groups }: Task, other: Task) {
  const otherStepIds = other.steps.map(step => step.id);
  const otherIds = new Set(otherStepIds);
  return steps
    .filter(step => otherIds.has(step.id))
    .map(({ id: stepId, groupId }) => {
      const [outerGroup] = toGroupPath(groupId, groups).slice(0, -1);
      const assignment = { stepId, groupId };
      return outerGroup === undefined ? assignment : { ...assignment, outerGroupId: outerGroup.id };
    });
}
