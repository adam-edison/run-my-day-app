import { keepCompletions } from '../task/repeat-completions.helpers';
import type { StepStatus, Task } from '../task/task.domain';
import { toDueDraft } from './task-changes.helpers';
import type { TaskDraft, TaskEditorContext } from './task-editor.domain';

export function toDraftWithSavedProgress(context: TaskEditorContext, task: Task): TaskDraft {
  const { draft, savedStatus, savedProgress } = context;
  const status = draft.status === savedStatus ? task.status : draft.status;
  const savedDue = toDueDraft(savedProgress.due);
  const isDueUnchanged = isSameValue(draft.due, savedDue);
  const isRepeatUnchanged = isSameValue(draft.repeat, savedProgress.repeat);
  const isUndoPending = context.undoRepeatRemoval && task.repeat === null;
  const isDueKept = isDueUnchanged && !isUndoPending;
  const due = isDueKept ? toDueDraft(task.due) : draft.due;
  const savedRepeat = isUndoPending ? draft.repeat : task.repeat;
  const repeat =
    isDueKept && isRepeatUnchanged ? task.repeat : keepCompletions(savedRepeat, draft.repeat);
  const savedEntries = task.steps.map(step => [step.id, step.status] as const);
  const savedStatuses = new Map(savedEntries);
  const groups = task.groups.map(({ id, name, loopCount }) => ({ key: id, name, loopCount }));
  return { ...withStepStatuses(draft, savedStatuses), groups, status, due, repeat };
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

function isSameValue(first: unknown, second: unknown): boolean {
  return JSON.stringify(first) === JSON.stringify(second);
}
