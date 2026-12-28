import type { Label } from '../label/label.domain';
import type { NewActivityEvent } from './activity-log.domain';

export function toLabelEvents(
  before: Label | undefined,
  after: Label | undefined,
  occurredAt: string
): NewActivityEvent[] {
  if (before === undefined) {
    return after === undefined ? [] : [toAddedEvent(after, occurredAt)];
  }

  const fields = { occurredAt, itemType: before.kind, itemId: before.id };

  if (after === undefined) {
    const changes = { name: { old: before.name, new: null } };
    return [{ ...fields, eventType: 'deleted', changes }];
  }

  const changes = { name: { old: before.name, new: after.name } };
  return before.name === after.name ? [] : [{ ...fields, eventType: 'edited', changes }];
}

function toAddedEvent({ id, kind, name }: Label, occurredAt: string): NewActivityEvent {
  const changes = { name: { old: null, new: name } };
  return { occurredAt, itemType: kind, itemId: id, eventType: 'added', changes };
}
