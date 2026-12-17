import type { Repeat } from '../task/repeat.domain';
import type { ActivityEvent, TaskEditedEvent } from './activity-log.domain';

export function toRepeatBeforeRemoval(events: ActivityEvent[], current: Repeat | null) {
  const repeatEdits = events.filter(
    (event): event is TaskEditedEvent =>
      event.itemType === 'task' &&
      event.eventType === 'edited' &&
      event.changes.repeat !== undefined
  );
  const change = repeatEdits.at(-1)?.changes.repeat;
  return change?.new === null ? change.old : current;
}
