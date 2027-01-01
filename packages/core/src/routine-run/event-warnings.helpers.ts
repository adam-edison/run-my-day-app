import type { BlockSchedule } from '../block-run/block-schedule.domain';
import type { CalendarMoment } from './calendar-following.domain';
import type { EventMemory } from './event-memory.domain';
import type { BlockMessage } from './run-list.domain';
import { isAsleep } from './sleep-following.helpers';

export function toEventWarnings(
  schedule: BlockSchedule,
  { toldEventIds }: EventMemory,
  { openedAt }: CalendarMoment
): { toldEventIds: string[]; messages: BlockMessage[] } {
  const { unmatchedOnNow } = schedule;
  const told = unmatchedOnNow.filter(({ eventId }) => toldEventIds.includes(eventId));
  const unmatched = isAsleep(schedule) ? told : unmatchedOnNow;
  const overlapping = schedule.overlapsWithNextSleep.map(({ eventId, title }) => ({
    type: 'overlapping' as const,
    eventId: `sleep:${eventId}`,
    title,
  }));
  return {
    toldEventIds: [...unmatched, ...overlapping].map(({ eventId }) => eventId),
    messages: [
      ...unmatched
        .filter(event => event.startsAt >= openedAt && !told.includes(event))
        .map(({ eventId, title }) => ({ type: 'unmatched' as const, eventId, title })),
      ...overlapping.filter(({ eventId }) => !toldEventIds.includes(eventId)),
    ],
  };
}
