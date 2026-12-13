import type { Step, Task } from '../task/task.domain';
import type {
  ActivityEvent,
  FieldChange,
  NewActivityEvent,
  TaskEditedChanges,
} from './activity-log.domain';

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
  const oldOrder = toSharedStepOrder(before.steps, after.steps);
  const newOrder = toSharedStepOrder(after.steps, before.steps);
  const isTitleChanged = before.title !== after.title;
  const isOrderChanged = oldOrder.join() !== newOrder.join();
  const isDueChanged = JSON.stringify(before.due) !== JSON.stringify(after.due);
  const isRepeatChanged = JSON.stringify(before.repeat) !== JSON.stringify(after.repeat);

  if (!isTitleChanged && !isOrderChanged && !isDueChanged && !isRepeatChanged) {
    return [];
  }

  const title = isTitleChanged ? { title: { old: before.title, new: after.title } } : {};
  const stepOrder = isOrderChanged ? { stepOrder: { old: oldOrder, new: newOrder } } : {};
  const due = isDueChanged ? { due: { old: before.due, new: after.due } } : {};
  const repeat = isRepeatChanged ? { repeat: { old: before.repeat, new: after.repeat } } : {};
  const event = {
    occurredAt,
    itemType: 'task' as const,
    itemId: after.id,
    eventType: 'edited' as const,
    changes: { ...title, ...stepOrder, ...due, ...repeat },
  };
  return [event];
}

export function mergeTaskEditedChanges(
  earlier: TaskEditedChanges,
  later: TaskEditedChanges
): TaskEditedChanges {
  const [title] = mergeFieldChange(earlier.title, later.title);
  const [steps] = mergeFieldChange(earlier.steps, later.steps);
  const [stepOrder] = mergeFieldChange(earlier.stepOrder, later.stepOrder);
  const [due] = mergeFieldChange(earlier.due, later.due);
  const [repeat] = mergeFieldChange(earlier.repeat, later.repeat);

  return {
    ...(title === undefined ? {} : { title }),
    ...(steps === undefined ? {} : { steps }),
    ...(stepOrder === undefined ? {} : { stepOrder }),
    ...(due === undefined ? {} : { due }),
    ...(repeat === undefined ? {} : { repeat }),
  };
}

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

  if (!isRestoredProgress) {
    return [];
  }

  const lastEvents = events.filter(
    event =>
      event.occurredAt === lastTime && event.eventType !== 'added' && event.eventType !== 'deleted'
  );
  return lastEvents.map(event => event.id);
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

function toSortedJson(value: unknown): string {
  return JSON.stringify(value, (_key, part: unknown) => sortObjectKeys(part));
}

function sortObjectKeys(part: unknown): unknown {
  if (part === null || typeof part !== 'object' || Array.isArray(part)) {
    return part;
  }

  const entries = Object.entries(part);
  const sorted = entries.sort(([first], [second]) => first.localeCompare(second));
  return Object.fromEntries(sorted);
}

function toSharedStepOrder(steps: Step[], otherSteps: Step[]): string[] {
  const otherStepIds = otherSteps.map(step => step.id);
  const otherIds = new Set(otherStepIds);
  const shared = steps.filter(step => otherIds.has(step.id));
  return shared.map(step => step.id);
}
