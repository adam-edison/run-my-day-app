import type { ActivityEvent } from '../activity-log/activity-log.domain';
import type { HistoryEntryEvent } from './history-screen.domain';

export function toExtraCompletionTimes(events: ActivityEvent[]): Set<string> {
  const extraCompletions = events.filter(event => event.eventType === 'extraCompletion');
  const times = extraCompletions.map(event => event.occurredAt);
  return new Set(times);
}

export function isStepOfExtraCompletion(
  { itemType, eventType, occurredAt }: HistoryEntryEvent,
  extraCompletionTimes: Set<string>
): boolean {
  const isStepProgress =
    itemType === 'step' && (eventType === 'statusChanged' || eventType === 'loopEnded');
  return isStepProgress && extraCompletionTimes.has(occurredAt);
}
