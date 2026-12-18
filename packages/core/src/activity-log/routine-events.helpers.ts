import type { NewActivityEvent } from './activity-log.domain';

export function toRoutineArchiveEvent(
  itemId: string,
  isArchived: boolean,
  occurredAt: string
): NewActivityEvent {
  const fields = { occurredAt, itemType: 'routine' as const, itemId };
  return isArchived
    ? { ...fields, eventType: 'archived', changes: { isArchived: { old: false, new: true } } }
    : { ...fields, eventType: 'restored', changes: { isArchived: { old: true, new: false } } };
}
