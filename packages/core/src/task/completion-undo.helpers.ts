import { isSameValue } from '../change/item-changes.helpers';
import type { Completion, CompletionUndoResult, StepsProgress } from './completion-undo.domain';
import { keepCompletions } from './repeat-completions.helpers';
import { toStepProgress } from './step-loops.helpers';
import { applyStepProgress, isEveryStepDone } from './task-progress.helpers';
import type { Task } from './task.domain';

export function toCompletionUndo(task: Task, completion: Completion): CompletionUndoResult {
  if (isArchiving(completion)) {
    return toArchiveUndo(task, completion);
  }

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

export function isTaskChange(completion: Completion): boolean {
  return isProgressChange(completion) || isScheduleMove(completion) || isArchiving(completion);
}

function isProgressChange(completion: Completion): boolean {
  const { before, after } = completion;
  const isStatusChange = before.status !== after.status && !isScheduleMove(completion);
  return isTaskCompletion(completion) || isStatusChange;
}

function isScheduleMove(completion: Completion): boolean {
  const { before, after } = completion;
  const isSameDue = isSameValue(before.due, after.due);
  const isSameSchedule = isSameDue && isSameValue(before.repeat, after.repeat);
  return !isTaskCompletion(completion) && !isSameSchedule;
}

function isTaskCompletion({ before, after }: Completion): boolean {
  return before.completionCount !== after.completionCount;
}

function isArchiving({ before, after }: Completion): boolean {
  return before.status !== 'archived' && after.status === 'archived';
}

function toArchiveUndo(task: Task, { before }: Completion): CompletionUndoResult {
  if (task.status !== 'archived') {
    return { type: 'refused', refusal: 'undoOutdated' };
  }

  const restored = { ...task, status: before.status };
  return { type: 'undone', task: restored, isReopened: false, changedStepIds: [] };
}

function isStepOpened(completion: Completion, changedStepIds: string[]): boolean {
  const { before, after } = completion;
  const wasOpen = before.status !== 'done';
  const undone = after.steps.filter(step => changedStepIds.includes(step.id));
  return wasOpen && !isTaskChange(completion) && undone.some(step => step.status === 'done');
}

function toUndoneProgress(task: Task, completion: Completion, isReopened: boolean) {
  if (isReopened) {
    return toReopenedProgress(task, completion);
  }

  return isTaskChange(completion) ? toUndoneTaskProgress(task, completion) : {};
}

function toReopenedProgress(task: Task, { before }: Completion) {
  const { status, lastCompletedAt, postponeCount, statusBeforeDone } = before;
  const completionCount = Math.max(0, task.completionCount - 1);
  const endedRepeat = task.due === null ? null : before.repeat;
  const repeat = task.repeat ?? endedRepeat;
  return { status, lastCompletedAt, completionCount, postponeCount, statusBeforeDone, repeat };
}

function toUndoneTaskProgress(task: Task, completion: Completion) {
  const { before, after } = completion;
  const { lastCompletedAt, statusBeforeDone } = before;
  const completionCount = Math.max(0, task.completionCount - toAddedCount(completion));
  const postponeCount = toUndonePostponeCount(task, completion);
  const counts = { completionCount, postponeCount };
  const status = before.status === after.status ? task.status : before.status;
  const due = isSameValue(task.due, after.due) ? before.due : task.due;
  const repeat = isSameValue(task.repeat, after.repeat)
    ? before.repeat
    : keepCompletions(before.repeat, task.repeat);
  const schedule = { due, repeat: due === null ? null : repeat };
  return { status, lastCompletedAt, statusBeforeDone, ...counts, ...schedule };
}

function toUndonePostponeCount(task: Task, { before, after }: Completion): number {
  const undoneChange = (before.postponeCount ?? 0) - (after.postponeCount ?? 0);
  return Math.max(0, (task.postponeCount ?? 0) + undoneChange);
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
  const { before, after } = completion;
  const isProgress = isProgressChange(completion);
  const isWholeTask = isTaskChange(completion);
  const checkedSteps = task.steps.filter(step => isProgress || changedStepIds.includes(step.id));
  const isStepChanged = checkedSteps.some(step => {
    const stepAfter = findProgress(after.steps, step.id);
    return stepAfter !== undefined && !isSameProgress(step, stepAfter);
  });
  const isCompletedAgain = isWholeTask && task.completionCount !== after.completionCount;
  const isStatusChecked = isProgress || (isWholeTask && before.status !== after.status);
  const isStatusChanged = isStatusChecked && task.status !== after.status;
  const hasNoStepLeft = checkedSteps.length === 0 && !isScheduleMove(completion);
  return hasNoStepLeft || isStepChanged || isCompletedAgain || isStatusChanged;
}

function findProgress(steps: StepsProgress, id: string) {
  return steps.find(step => step.id === id);
}

function isSameProgress(first: StepsProgress[number], second: StepsProgress[number]): boolean {
  const firstProgress = toStepProgress(first);
  const secondProgress = toStepProgress(second);
  return isSameValue(firstProgress, secondProgress);
}
