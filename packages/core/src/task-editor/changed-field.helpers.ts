import { isSameValue } from '../change/item-changes.helpers';
import { isAnnouncementOn } from '../task/announcement-setting.helpers';
import type { TaskDraft } from './task-editor.domain';

export function toChangedField(previous: TaskDraft, draft: TaskDraft): string {
  const previousFields = toComparedFields(previous);
  const fields = toComparedFields(draft);
  const changed = fields.find(({ value }, index) => {
    const previousField = previousFields[index];
    return !isSameValue(previousField?.value, value);
  });

  if (changed !== undefined) {
    return changed.name;
  }

  const titleEntries = previous.steps.map(step => [step.key, step.title] as const);
  const previousTitles = new Map(titleEntries);
  const renamed = draft.steps.find(step => previousTitles.get(step.key) !== step.title);
  return renamed === undefined ? 'steps' : `step:${renamed.key}`;
}

function toComparedFields({ due, ...draft }: TaskDraft): { name: string; value: unknown }[] {
  return [
    { name: 'title', value: draft.title },
    { name: 'notes', value: draft.notes },
    { name: 'status', value: draft.status },
    { name: 'priority', value: draft.priority },
    { name: 'announcesResuming', value: isAnnouncementOn(draft.announcesResuming) },
    { name: 'extraCompletions', value: draft.extraCompletions ?? false },
    { name: 'category', value: draft.categoryId },
    { name: 'tags', value: draft.tagIds },
    { name: 'dueDate', value: due.date },
    { name: 'dueTime', value: due.time },
    { name: 'dueTimeZone', value: due.timeZone },
    { name: 'repeat', value: draft.repeat },
  ];
}
