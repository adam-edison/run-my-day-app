import type { TaskDraft } from './task-editor.domain';

export function toChangedField(previous: TaskDraft, draft: TaskDraft): string {
  if (previous.title !== draft.title) {
    return 'title';
  }

  if (previous.notes !== draft.notes) {
    return 'notes';
  }

  if (previous.status !== draft.status) {
    return 'status';
  }

  if (previous.priority !== draft.priority) {
    return 'priority';
  }

  if (previous.due.date !== draft.due.date) {
    return 'dueDate';
  }

  if (previous.due.time !== draft.due.time) {
    return 'dueTime';
  }

  if (JSON.stringify(previous.repeat) !== JSON.stringify(draft.repeat)) {
    return 'repeat';
  }

  const titleEntries = previous.steps.map(step => [step.key, step.title] as const);
  const previousTitles = new Map(titleEntries);
  const renamed = draft.steps.find(step => previousTitles.get(step.key) !== step.title);
  return renamed === undefined ? 'steps' : `step:${renamed.key}`;
}
