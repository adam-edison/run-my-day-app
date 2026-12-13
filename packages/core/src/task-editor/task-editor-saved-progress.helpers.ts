import type { StepStatus, Task } from '../task/task.domain';
import { isSameValue, parseDraftRepeat, toRepeatDraft } from '../task/repeat-draft.helpers';
import { toDueDraft } from './task-changes.helpers';
import type { TaskDraft, TaskEditorContext } from './task-editor.domain';

export function toDraftWithSavedProgress(context: TaskEditorContext, task: Task): TaskDraft {
  const { draft, savedStatus } = context;
  const status = draft.status === savedStatus ? task.status : draft.status;
  const savedDue = toDueDraft(context.savedProgress.due);
  const isDueUnchanged = JSON.stringify(draft.due) === JSON.stringify(savedDue);
  const due = isDueUnchanged ? toDueDraft(task.due) : draft.due;
  const savedEntries = task.steps.map(step => [step.id, step.status] as const);
  const savedStatuses = new Map(savedEntries);
  const repeat = toDraftRepeatWithSaved(context, task);
  return { ...withStepStatuses(draft, savedStatuses), status, due, repeat };
}

export function keepCurrentProgress(restored: TaskDraft, current: TaskDraft): TaskDraft {
  const status = current.status === 'done' ? current.status : restored.status;
  const currentEntries = current.steps.map(step => [step.key, step.status] as const);
  const currentStatuses = new Map(currentEntries);
  return { ...withStepStatuses(restored, currentStatuses), status };
}

function withStepStatuses(draft: TaskDraft, statuses: Map<string, StepStatus>): TaskDraft {
  const steps = draft.steps.map(step => ({
    ...step,
    status: statuses.get(step.key) ?? step.status,
  }));
  return { ...draft, steps };
}

function toDraftRepeatWithSaved({ draft, savedProgress }: TaskEditorContext, task: Task) {
  const current = parseDraftRepeat(draft.repeat, draft.due.date);
  const currentRepeat = current.success ? current.data : null;

  if (!isSameValue(currentRepeat, savedProgress.repeat)) {
    return draft.repeat;
  }

  return toRepeatDraft(task.repeat, task.due?.date ?? null);
}
