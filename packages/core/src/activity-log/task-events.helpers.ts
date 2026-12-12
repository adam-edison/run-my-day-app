import type { Task } from '../task/task.domain';
import type { NewActivityEvent } from './activity-log.domain';

export function toTaskAddedEvent(task: Task, occurredAt: string): NewActivityEvent {
  return {
    occurredAt,
    itemType: 'task',
    itemId: task.id,
    eventType: 'added',
    changes: {
      title: { old: null, new: task.title },
      steps: { old: null, new: task.steps },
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
      steps: { old: task.steps, new: null },
    },
  };
}

export function toTaskEditedEvents(
  before: Task,
  after: Task,
  occurredAt: string
): NewActivityEvent[] {
  const isTitleChanged = before.title !== after.title;
  const isStepsChanged = JSON.stringify(before.steps) !== JSON.stringify(after.steps);
  const isDueChanged = JSON.stringify(before.due) !== JSON.stringify(after.due);

  if (!isTitleChanged && !isStepsChanged && !isDueChanged) {
    return [];
  }

  const title = isTitleChanged ? { title: { old: before.title, new: after.title } } : {};
  const steps = isStepsChanged ? { steps: { old: before.steps, new: after.steps } } : {};
  const due = isDueChanged ? { due: { old: before.due, new: after.due } } : {};
  const event = {
    occurredAt,
    itemType: 'task' as const,
    itemId: after.id,
    eventType: 'edited' as const,
    changes: { ...title, ...steps, ...due },
  };
  return [event];
}
