import type { ActivityEvent } from '../activity-log/activity-log.domain';
import { stepStatusLabels, taskStatusLabels } from '../task/task.domain';
import {
  toLoopEndedSearchText,
  toLoopEndedText,
  toRunEndedSearchText,
  toRunNames,
  toStepRunSearchText,
  toStepRunText,
} from './history-run-text.helpers';

const eventTypeTexts = {
  added: 'Added',
  edited: 'Edited',
  deleted: 'Deleted',
  archived: 'Archived',
  restored: 'Restored',
  statusChanged: 'Status changed',
  extraCompletion: 'Extra completion',
  runStarted: 'Run started',
  runEnded: 'Run ended',
  runRestarted: 'Restarted',
  paused: 'Paused',
  resumed: 'Resumed',
  extended: 'Extended',
} as const;

const blockRunTexts = {
  runStarted: 'Started',
  runRestarted: 'Restarted',
  runEnded: 'Ended',
} as const;

const stepListChanges = ['stepOrder', 'stepGroups'];

export function toChangeText(event: ActivityEvent): string {
  if (event.eventType === 'run') {
    return toStepRunText(event);
  }

  if (event.eventType === 'loopEnded') {
    return toLoopEndedText(event);
  }

  if (event.eventType === 'statusChanged') {
    return event.itemType === 'task'
      ? taskStatusLabels[event.changes.status.new]
      : stepStatusLabels[event.changes.status.new];
  }

  if (event.itemType === 'block') {
    return blockRunTexts[event.eventType];
  }

  if (event.itemType === 'task' && isStepListEdit(event)) {
    return 'Steps changed';
  }

  return eventTypeTexts[event.eventType];
}

export function toChangeSearchTexts(
  event: ActivityEvent,
  doneStepCounts: Map<string, number>
): string[] {
  return [toChangeText(event), ...toEventSearchTexts(event, doneStepCounts)];
}

function toEventSearchTexts(event: ActivityEvent, doneStepCounts: Map<string, number>): string[] {
  if (event.eventType === 'run') {
    return [...toRunNames(event), toStepRunSearchText(event)];
  }

  if (
    event.eventType === 'paused' ||
    event.eventType === 'resumed' ||
    event.eventType === 'extended'
  ) {
    return toRunNames(event);
  }

  if (event.itemType === 'routine' && event.eventType === 'runEnded') {
    const { runId, outcome } = event.changes;
    return [toRunEndedSearchText(doneStepCounts.get(runId) ?? 0, outcome)];
  }

  return event.eventType === 'loopEnded'
    ? [toLoopEndedSearchText(event)]
    : [eventTypeTexts[event.eventType]];
}

function isStepListEdit(event: Extract<ActivityEvent, { itemType: 'task' }>): boolean {
  const changedFields = Object.keys(event.changes);
  return (
    event.eventType === 'edited' && changedFields.every(field => stepListChanges.includes(field))
  );
}
