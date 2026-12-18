import type { ActivityEvent } from '../activity-log/activity-log.domain';
import type { Routine } from '../routine/routine.domain';
import type { Task } from '../task/task.domain';
import type { EventTitles } from './history-screen.domain';

export function toEventTitles(
  newestFirst: ActivityEvent[],
  tasks: Task[],
  routines: Routine[]
): EventTitles {
  const taskEntries = tasks.map(task => [task.id, task.title] as const);
  const stepEntries = tasks.flatMap(task => task.steps.map(step => [step.id, step.title] as const));
  const routineEntries = routines.map(routine => [routine.id, routine.name] as const);
  const currentTitles = new Map([...taskEntries, ...stepEntries, ...routineEntries]);
  const titles = new Map<string, string>();
  const relatedTitles = new Map<string, Map<string, string>>();

  for (const event of newestFirst) {
    addStepTitles(event, currentTitles);
    const relatedIds = toRelatedIds(event);
    const related = relatedIds.map(id => [id, currentTitles.get(id) ?? ''] as const);
    relatedTitles.set(event.id, new Map(related));

    const laterTitle = currentTitles.get(event.itemId) ?? '';
    const titleAfter = toTitleAfter(event, laterTitle);
    titles.set(event.id, titleAfter);
    const titleBefore = toTitleBefore(event, titleAfter);
    currentTitles.set(event.itemId, titleBefore);
  }

  return { titles, relatedTitles };
}

function toRelatedIds(event: ActivityEvent): string[] {
  if (event.itemType === 'comment') {
    return [event.taskId];
  }

  if (event.itemType !== 'task' || event.eventType !== 'edited') {
    return [];
  }

  const order = event.changes.stepOrder;
  return order === undefined ? [] : [...new Set([...order.old, ...order.new])];
}

function addStepTitles(event: ActivityEvent, titles: Map<string, string>): void {
  if (event.itemType !== 'task' || event.eventType === 'statusChanged') {
    return;
  }

  const { steps: stepChange } = event.changes;
  const steps = [...(stepChange?.old ?? []), ...(stepChange?.new ?? [])];

  for (const step of steps) {
    if (!titles.has(step.id)) {
      titles.set(step.id, step.title);
    }
  }
}

function toTitleAfter(event: ActivityEvent, laterTitle: string): string {
  if (event.itemType === 'routine') {
    return 'routineName' in event.changes ? event.changes.routineName : laterTitle;
  }

  if (event.eventType === 'statusChanged' || event.eventType === 'run') {
    return laterTitle;
  }

  if (event.itemType === 'comment') {
    return event.changes.text.new ?? event.changes.text.old;
  }

  if (event.eventType === 'deleted') {
    return event.changes.title.old;
  }

  return event.changes.title?.new ?? laterTitle;
}

function toTitleBefore(event: ActivityEvent, titleAfter: string): string {
  if (event.eventType !== 'edited') {
    return titleAfter;
  }

  if (event.itemType === 'comment') {
    return event.changes.text.old;
  }

  return event.changes.title?.old ?? titleAfter;
}
