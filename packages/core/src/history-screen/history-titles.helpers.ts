import type { ActivityEvent } from '../activity-log/activity-log.domain';
import type { StepGroupAssignment } from '../activity-log/task-event-schemas.domain';
import type { Routine } from '../routine/routine.domain';
import type { Task } from '../task/task.domain';
import { isRunEvent } from './history-run-records.helpers';
import type { EventTitles, HistoryLabelEvent } from './history-screen.domain';
import { isLabelEvent } from './history-value.helpers';

export function toEventTitles(
  newestFirst: ActivityEvent[],
  tasks: Task[],
  routines: Routine[]
): EventTitles {
  const taskEntries = tasks.map(task => [task.id, task.title] as const);
  const stepEntries = tasks.flatMap(task => task.steps.map(step => [step.id, step.title] as const));
  const groupEntries = tasks.flatMap(task =>
    task.groups.map(group => [group.id, group.name] as const)
  );
  const routineEntries = routines.map(routine => [routine.id, routine.name] as const);
  const currentTitles = new Map([
    ...taskEntries,
    ...stepEntries,
    ...groupEntries,
    ...routineEntries,
  ]);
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
  if (isRunEvent(event)) {
    return 'taskId' in event.changes ? [event.changes.taskId] : [];
  }
  if (event.itemType !== 'task' || event.eventType !== 'edited') {
    return [];
  }
  return toTaskRelatedIds(event);
}

function toTaskRelatedIds(
  event: Extract<ActivityEvent, { itemType: 'task'; eventType: 'edited' }>
): string[] {
  const order = event.changes.stepOrder;
  const orderIds = order === undefined ? [] : [...order.old, ...order.new];
  const groupChange = event.changes.stepGroups;
  const groupStepIds = groupChange === undefined ? [] : toStepGroupStepIds(groupChange);
  const groupIds = groupChange === undefined ? [] : toStepGroupIds(groupChange);
  return [...new Set([...orderIds, ...groupStepIds, ...groupIds])];
}

function toStepGroupStepIds(change: {
  old: { stepId: string }[];
  new: { stepId: string }[];
}): string[] {
  return [...change.old, ...change.new].map(item => item.stepId);
}

function toStepGroupIds(change: {
  old: StepGroupAssignment[];
  new: StepGroupAssignment[];
}): string[] {
  const items = [...change.old, ...change.new];
  const ids = items.flatMap(({ outerGroupId, groupId }) => [outerGroupId, groupId]);
  return ids.filter(id => id != null);
}

function addStepTitles(event: ActivityEvent, titles: Map<string, string>): void {
  if (event.itemType === 'group') {
    addGroupTitle(event, titles);
    return;
  }
  if (event.itemType !== 'task' || !('steps' in event.changes)) {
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

function addGroupTitle(
  event: Extract<ActivityEvent, { itemType: 'group' }>,
  titles: Map<string, string>
): void {
  const type = event.eventType;
  if (type !== 'added' && type !== 'edited' && type !== 'deleted') {
    return;
  }
  const name = toGroupName(event.changes);
  if (name !== '' && !titles.has(event.itemId)) {
    titles.set(event.itemId, name);
  }
}

function toTitleAfter(event: ActivityEvent, laterTitle: string): string {
  if (event.itemType === 'block') {
    return event.changes.blockName;
  }
  if (event.itemType === 'routine') {
    return toRoutineTitleAfter(event, laterTitle);
  }
  if (isProgressEvent(event) || isRunEvent(event)) {
    return laterTitle;
  }
  if (event.itemType === 'comment') {
    return event.changes.text.new ?? event.changes.text.old;
  }
  if (event.itemType === 'group') {
    return toGroupName(event.changes) || laterTitle;
  }
  return toNamedTitleAfter(event, laterTitle);
}

function isProgressEvent(
  event: ActivityEvent
): event is Extract<
  ActivityEvent,
  { eventType: 'statusChanged' | 'extraCompletion' | 'loopEnded' }
> {
  return ['statusChanged', 'extraCompletion', 'loopEnded'].includes(event.eventType);
}

function toNamedTitleAfter(
  event: Extract<ActivityEvent, { itemType: 'task' | 'step' }> | HistoryLabelEvent,
  laterTitle: string
): string {
  if (isLabelEvent(event)) {
    return event.changes.name.new ?? event.changes.name.old;
  }
  if (event.eventType === 'deleted') {
    return event.changes.title.old;
  }
  const { changes } = event;
  return 'title' in changes ? (changes.title?.new ?? laterTitle) : laterTitle;
}

function toRoutineTitleAfter(
  event: Extract<ActivityEvent, { itemType: 'routine' }>,
  laterTitle: string
): string {
  if ('routineName' in event.changes) {
    return event.changes.routineName;
  }
  return laterTitle;
}

function toTitleBefore(event: ActivityEvent, titleAfter: string): string {
  if (event.eventType !== 'edited') {
    return titleAfter;
  }
  if (event.itemType === 'comment') {
    return event.changes.text.old;
  }
  if (event.itemType === 'group') {
    return toGroupOldName(event.changes, titleAfter);
  }
  if (isLabelEvent(event)) {
    return event.changes.name.old;
  }
  return event.changes.title?.old ?? titleAfter;
}

function toGroupName(changes: { name?: { old: string | null; new: string | null } }): string {
  const nameChange = changes.name;
  return nameChange?.new ?? nameChange?.old ?? '';
}

function toGroupOldName(
  changes: { name?: { old: string | null; new: string | null } },
  fallback: string
): string {
  const nameChange = changes.name;
  return nameChange?.old ?? fallback;
}
