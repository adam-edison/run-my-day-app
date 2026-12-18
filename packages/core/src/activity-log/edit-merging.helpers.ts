import {
  type ActivityEvent,
  editEventWindowMilliseconds,
  type EditEventAction,
  type NewActivityEvent,
  type OpenEditEventInput,
  type TaskEditedEvent,
} from './activity-log.domain';
import { mergeTaskEditedChanges } from './task-events.helpers';

export function toOpenItemEvents(
  latestEvents: ActivityEvent[],
  eventId: string,
  now: string
): ActivityEvent[] {
  const since = Date.parse(now) - editEventWindowMilliseconds;
  return latestEvents.filter(
    event => event.id === eventId && Date.parse(event.occurredAt) >= since
  );
}

export function toOpenEditEvents({
  latestEvents,
  editEventId,
  now,
}: OpenEditEventInput): TaskEditedEvent[] {
  const since = Date.parse(now) - editEventWindowMilliseconds;
  return latestEvents.filter(
    (event): event is TaskEditedEvent =>
      event.id === editEventId &&
      event.eventType === 'edited' &&
      Date.parse(event.occurredAt) >= since
  );
}

export function toEditEventAction(
  openEvents: TaskEditedEvent[],
  edits: NewActivityEvent[]
): EditEventAction {
  const [openEvent] = openEvents;
  const [edit] = edits.filter(isEditedEvent);

  if (openEvent === undefined) {
    return edit === undefined ? { type: 'none' } : { type: 'add', event: edit };
  }

  if (edit === undefined) {
    return { type: 'keep', id: openEvent.id };
  }

  const changes = mergeTaskEditedChanges(openEvent.changes, edit.changes);

  if (Object.keys(changes).length === 0) {
    return { type: 'delete', id: openEvent.id };
  }

  return { type: 'replace', event: { ...openEvent, occurredAt: edit.occurredAt, changes } };
}

export function toMergedEditAction(
  open: ActivityEvent | undefined,
  event: NewActivityEvent | undefined
): EditEventAction {
  if (open === undefined) {
    return event === undefined ? { type: 'none' } : { type: 'add', event };
  }

  return event === undefined
    ? { type: 'delete', id: open.id }
    : { type: 'replace', event: { ...event, id: open.id } as ActivityEvent };
}

function isEditedEvent(
  event: NewActivityEvent | ActivityEvent
): event is Extract<NewActivityEvent, { itemType: 'task'; eventType: 'edited' }> {
  return event.itemType === 'task' && event.eventType === 'edited';
}
