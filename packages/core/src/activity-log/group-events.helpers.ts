import type { Task } from '../task/task.domain';
import type { ActivityEvent, EditEventAction } from './activity-log.domain';
import { toMergedEditAction } from './edit-merging.helpers';
import { toFieldChange } from './field-change.helpers';
import type {
  GroupChange,
  GroupChangeEvent,
  GroupEventFields,
  GroupState,
  PresentGroupState,
} from './group-events.domain';

export function toGroupChanges(before: Task, after: Task): GroupChange[] {
  const ids = toGroupIds(before, after);
  return ids
    .map(groupId => ({
      groupId,
      before: toGroupState(before, groupId),
      after: toGroupState(after, groupId),
    }))
    .filter(change => JSON.stringify(change.before) !== JSON.stringify(change.after));
}

export function toGroupEditAction(
  openEvents: ActivityEvent[],
  change: GroupChange,
  occurredAt: string
): EditEventAction {
  const [open] = openEvents;
  const visitStart = open === undefined ? change.before : toVisitStart(open, change.before);
  const fields = { itemId: change.groupId, occurredAt };
  const [event] = toGroupChangeEvents(visitStart, change.after, fields);
  return toMergedEditAction(open, event);
}

function toGroupChangeEvents(
  oldState: GroupState,
  newState: GroupState,
  { itemId, occurredAt }: GroupEventFields
): GroupChangeEvent[] {
  const fields = { occurredAt, itemType: 'group' as const, itemId };

  if (newState.type === 'missing') {
    return oldState.type === 'missing' ? [] : [{ ...fields, ...toDeletedChanges(oldState) }];
  }

  if (oldState.type === 'missing') {
    return [{ ...fields, ...toAddedChanges(newState) }];
  }

  const name = toFieldChange('name', oldState.name, newState.name);
  const loopCount = toFieldChange('loopCount', oldState.loopCount, newState.loopCount);
  const changes = { ...name, ...loopCount };
  return Object.keys(changes).length === 0 ? [] : [{ ...fields, eventType: 'edited', changes }];
}

function toAddedChanges({ name, loopCount }: PresentGroupState) {
  return {
    eventType: 'added' as const,
    changes: { name: { old: null, new: name }, loopCount: { old: null, new: loopCount } },
  };
}

function toDeletedChanges({ name, loopCount }: PresentGroupState) {
  return {
    eventType: 'deleted' as const,
    changes: { name: { old: name, new: null }, loopCount: { old: loopCount, new: null } },
  };
}

function toVisitStart(open: ActivityEvent, beforeSave: GroupState): GroupState {
  if (open.itemType !== 'group' || open.eventType === 'added') {
    return { type: 'missing' };
  }
  if (open.eventType === 'deleted') {
    const { name, loopCount } = open.changes;
    return { type: 'present', name: name.old, loopCount: loopCount.old };
  }
  if (open.eventType !== 'edited' || beforeSave.type === 'missing') {
    return beforeSave;
  }
  return {
    type: 'present',
    name: open.changes.name?.old ?? beforeSave.name,
    loopCount: open.changes.loopCount?.old ?? beforeSave.loopCount,
  };
}

function toGroupState(task: Task, groupId: string): GroupState {
  const group = task.groups.find(candidate => candidate.id === groupId);
  if (group === undefined) {
    return { type: 'missing' };
  }
  return { type: 'present', name: group.name, loopCount: group.loopCount };
}

function toGroupIds(before: Task, after: Task): string[] {
  const values = [...after.groups, ...before.groups].map(group => group.id);
  return [...new Set(values)];
}
