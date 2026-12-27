import { isSameValue } from '../change/item-changes.helpers';
import type { Completion, CompletionUndoResult, StepsProgress } from './completion-undo.domain';
import { keepCompletions } from './repeat-completions.helpers';
import { toStepProgress } from './step-loops.helpers';
import { applyStepProgress, isEveryStepDone } from './task-progress.helpers';
import type { Task } from './task.domain';

export function toCompletionUndo(task: Task, completion: Completion): CompletionUndoResult {
  if (task.status === 'archived' || task.status === 'canceled') {
    return { type: 'refused', refusal: 'taskLocked' };
  }

  const changedStepIds = toChangedStepIds(completion);

  if (isOutdated(task, completion, changedStepIds)) {
    return { type: 'refused', refusal: 'undoOutdated' };
  }

  const changedSteps = completion.before.steps.filter(step => changedStepIds.includes(step.id));
  const steps = applyStepProgress(task.steps, changedSteps);

  if (!isTaskChange(completion) && task.status !== 'done' && isEveryStepDone(steps)) {
    return { type: 'refused', refusal: 'undoOutdated' };
  }

  const isReopened = task.status === 'done' && isStepOpened(completion, changedStepIds);
  const progress = toUndoneProgress(task, completion, isReopened);
  return { type: 'undone', task: { ...task, ...progress, steps }, isReopened, changedStepIds };
}

export function isTaskChange({ before, after }: Completion): boolean {
  return before.completionCount !== after.completionCount || before.status !== after.status;
}

function isStepOpened(completion: Completion, changedStepIds: string[]): boolean {
  const { before, after } = completion;
  const wasOpen = before.status !== 'done';
  const undone = after.steps.filter(step => changedStepIds.includes(step.id));
  return wasOpen && !isTaskChange(completion) && undone.some(step => step.status === 'done');
}

function toUndoneProgress(task: Task, { before, after }: Completion, isReopened: boolean) {
  if (!isTaskChange({ before, after }) && !isReopened) {
    return {};
  }

  const undoneCount = isReopened ? 1 : toAddedCount({ before, after });
  const record = {
    status: before.status,
    lastCompletedAt: before.lastCompletedAt,
    completionCount: Math.max(0, task.completionCount - undoneCount),
    statusBeforeDone: before.statusBeforeDone,
  };

  if (isReopened) {
    const endedRepeat = task.due === null ? null : before.repeat;
    return { ...record, repeat: task.repeat ?? endedRepeat };
  }

  const due = isSameValue(task.due, after.due) ? before.due : task.due;
  const repeat = isSameValue(task.repeat, after.repeat)
    ? before.repeat
    : keepCompletions(before.repeat, task.repeat);
  return { ...record, due, repeat: due === null ? null : repeat };
}

function toAddedCount({ before, after }: Completion): number {
  return (after.completionCount ?? 0) - (before.completionCount ?? 0);
}

function toChangedStepIds({ before, after }: Completion): string[] {
  const changed = after.steps.filter(step => {
    const stepBefore = findProgress(before.steps, step.id);
    return stepBefore !== undefined && !isSameProgress(step, stepBefore);
  });
  return changed.map(step => step.id);
}

function isOutdated(task: Task, completion: Completion, changedStepIds: string[]): boolean {
  const { after } = completion;
  const isWholeTask = isTaskChange(completion);
  const checkedSteps = task.steps.filter(step => isWholeTask || changedStepIds.includes(step.id));
  const isStepChanged = checkedSteps.some(step => {
    const stepAfter = findProgress(after.steps, step.id);
    return stepAfter !== undefined && !isSameProgress(step, stepAfter);
  });
  const isCompletedAgain = isWholeTask && task.completionCount !== after.completionCount;
  const isStatusChanged = isWholeTask && task.status !== after.status;
  return checkedSteps.length === 0 || isStepChanged || isCompletedAgain || isStatusChanged;
}

function findProgress(steps: StepsProgress, id: string) {
  return steps.find(step => step.id === id);
}

function isSameProgress(first: StepsProgress[number], second: StepsProgress[number]): boolean {
  const firstProgress = toStepProgress(first);
  const secondProgress = toStepProgress(second);
  return isSameValue(firstProgress, secondProgress);
}
