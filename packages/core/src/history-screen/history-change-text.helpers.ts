import { stepStatusLabels, taskStatusLabels } from '../task/task.domain';
import { toLoopEndedSearchText, toLoopEndedText } from './history-run-text.helpers';
import type { HistoryEntryEvent, HistoryTaskEvent } from './history-screen.domain';

const eventTypeTexts = {
  added: 'Added',
  edited: 'Edited',
  deleted: 'Deleted',
  archived: 'Archived',
  restored: 'Restored',
  statusChanged: 'Status changed',
  extraCompletion: 'Extra completion',
} as const;

const stepListChanges = ['stepOrder', 'stepGroups'];

export function toChangeText(event: HistoryEntryEvent): string {
  if (event.eventType === 'loopEnded') {
    return toLoopEndedText(event);
  }

  if (event.eventType === 'statusChanged') {
    return event.itemType === 'task'
      ? taskStatusLabels[event.changes.status.new]
      : stepStatusLabels[event.changes.status.new];
  }

  if (event.itemType === 'task' && isStepListEdit(event)) {
    return 'Steps changed';
  }

  return eventTypeTexts[event.eventType];
}

export function toChangeSearchTexts(event: HistoryEntryEvent): string[] {
  const text =
    event.eventType === 'loopEnded'
      ? toLoopEndedSearchText(event)
      : eventTypeTexts[event.eventType];
  return [toChangeText(event), text];
}

function isStepListEdit(event: HistoryTaskEvent): boolean {
  const changedFields = Object.keys(event.changes);
  return (
    event.eventType === 'edited' && changedFields.every(field => stepListChanges.includes(field))
  );
}
