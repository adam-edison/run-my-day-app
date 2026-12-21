import { keepCompletions } from '../task/repeat-completions.helpers';
import { toStepProgress } from '../task/step-loops.helpers';
import type { Task } from '../task/task.domain';
import type { StepDraft } from './step-draft.domain';
import { toStepDrafts } from './step-draft.helpers';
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
  const savedSteps = toStepDrafts(task.steps);
  return { ...withStepProgress(draft, savedSteps), status, due, repeat };
}

export function keepCurrentProgress(restored: TaskDraft, current: TaskDraft): TaskDraft {
  const status = current.status === 'done' ? current.status : restored.status;
  return { ...withStepProgress(restored, current.steps), status };
}

function withStepProgress(draft: TaskDraft, latest: StepDraft[]): TaskDraft {
  const steps = draft.steps.map(step => {
    const latestStep = latest.find(candidate => candidate.key === step.key);

    if (latestStep === undefined) {
      return step;
    }

    const isLoopKept = latestStep.groupId === step.groupId || latestStep.status === 'done';
    const progress = isLoopKept ? toStepProgress(latestStep) : { status: latestStep.status };
    return { ...step, ...progress };
  });
  return { ...draft, steps };
}

function isSameValue(first: unknown, second: unknown): boolean {
  return JSON.stringify(first) === JSON.stringify(second);
}
