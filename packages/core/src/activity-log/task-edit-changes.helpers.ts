import { toSortedJson } from '../task/sorted-json.helpers';
import type { FieldChange, TaskEditedChanges } from './activity-log.domain';

export function mergeTaskEditedChanges(
  earlier: TaskEditedChanges,
  later: TaskEditedChanges
): TaskEditedChanges {
  const [title] = mergeFieldChange(earlier.title, later.title);
  const [priority] = mergeFieldChange(earlier.priority, later.priority);
  const [notes] = mergeFieldChange(earlier.notes, later.notes);
  const [steps] = mergeFieldChange(earlier.steps, later.steps);
  const [stepOrder] = mergeFieldChange(earlier.stepOrder, later.stepOrder);
  const [stepGroups] = mergeFieldChange(earlier.stepGroups, later.stepGroups);
  const [due] = mergeFieldChange(earlier.due, later.due);
  const [repeat] = mergeFieldChange(earlier.repeat, later.repeat);

  return {
    ...(title === undefined ? {} : { title }),
    ...(priority === undefined ? {} : { priority }),
    ...mergeLabelChanges(earlier, later),
    ...(notes === undefined ? {} : { notes }),
    ...mergeSettingChanges(earlier, later),
    ...(steps === undefined ? {} : { steps }),
    ...(stepOrder === undefined ? {} : { stepOrder }),
    ...(stepGroups === undefined ? {} : { stepGroups }),
    ...(due === undefined ? {} : { due }),
    ...(repeat === undefined ? {} : { repeat }),
  };
}

function mergeLabelChanges(
  earlier: TaskEditedChanges,
  later: TaskEditedChanges
): Pick<TaskEditedChanges, 'category' | 'tags'> {
  const [category] = mergeFieldChange(earlier.category, later.category);
  const [tags] = mergeFieldChange(earlier.tags, later.tags);
  return {
    ...(category === undefined ? {} : { category }),
    ...(tags === undefined ? {} : { tags }),
  };
}

function mergeSettingChanges(
  earlier: TaskEditedChanges,
  later: TaskEditedChanges
): Pick<TaskEditedChanges, 'announcesResuming' | 'extraCompletions'> {
  const [announcesResuming] = mergeFieldChange(earlier.announcesResuming, later.announcesResuming);
  const [extraCompletions] = mergeFieldChange(earlier.extraCompletions, later.extraCompletions);
  return {
    ...(announcesResuming === undefined ? {} : { announcesResuming }),
    ...(extraCompletions === undefined ? {} : { extraCompletions }),
  };
}

function mergeFieldChange<Value>(
  earlier: FieldChange<Value> | undefined,
  later: FieldChange<Value> | undefined
): FieldChange<Value>[] {
  const first = earlier ?? later;
  const last = later ?? earlier;

  if (first === undefined || last === undefined) {
    return [];
  }

  const change = { old: first.old, new: last.new };
  const oldText = toSortedJson(change.old);
  const newText = toSortedJson(change.new);
  return oldText === newText ? [] : [change];
}
