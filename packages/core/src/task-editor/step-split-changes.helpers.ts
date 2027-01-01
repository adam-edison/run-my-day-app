import { isSameValue, toIds } from '../change/item-changes.helpers';
import type { StepChanges } from '../task/step-changes.domain';
import { toStepProgress } from '../task/step-loops.helpers';
import type { Task } from '../task/task.domain';
import type {
  SavedStepSplit,
  StepSplit,
  LatestStepSplit,
  StepSplitUndo,
} from './step-split.domain';
import { splitStepDraft } from './step-split.helpers';
import { toDraftChange, toTaskDraft } from './task-draft-changes.helpers';

export function toLatestStepSplit(shown: Task, latest: Task, split: StepSplit): LatestStepSplit {
  const shownStep = shown.steps.find(({ id }) => id === split.key);
  const step = latest.steps.find(({ id }) => id === split.key);

  if (step === undefined) {
    return { type: 'refused', refusal: 'notFound' };
  }

  const isSameStep =
    step.title === shownStep?.title && step.estimateSeconds === shownStep.estimateSeconds;

  if (!isSameStep || step.status === 'done') {
    return { type: 'refused', refusal: 'stepChanged' };
  }

  return { type: 'split', stepChanges: toStepSplitChanges(latest, split) };
}

export function toStepSplitUndo(
  latest: Task,
  { stepId, before, after }: SavedStepSplit
): StepSplitUndo {
  const oldStep = before.steps.find(step => step.id === stepId);
  const beforeIds = toIds(before.steps);
  const addedIds = toIds(after.steps).filter(id => !beforeIds.includes(id));

  if (oldStep === undefined || isAnyStepChanged(after, latest, [stepId, ...addedIds])) {
    return { type: 'refused', refusal: 'undoOutdated' };
  }

  const { title, estimateSeconds } = oldStep;
  const draft = toTaskDraft(latest);
  const kept = draft.steps.filter(step => !addedIds.includes(step.key));
  const steps = kept.map(step =>
    step.key === stepId ? { ...step, title, estimateSeconds } : step
  );
  const { stepChanges } = toDraftChange(draft, { ...draft, steps });
  return { type: 'undone', stepChanges };
}

function toStepSplitChanges(task: Task, split: StepSplit): StepChanges {
  const draft = toTaskDraft(task);
  const splitDraft = splitStepDraft(draft, split);
  return toDraftChange(draft, splitDraft).stepChanges;
}

function isAnyStepChanged(before: Task, latest: Task, stepIds: string[]): boolean {
  const draftBefore = toTaskDraft(before);
  const latestDraft = toTaskDraft(latest);
  const { changed, deletedIds } = toDraftChange(draftBefore, latestDraft).stepChanges.steps;
  const changedIds = [...toIds(changed), ...deletedIds];
  return stepIds.some(id => {
    const progressBefore = toProgressOf(before, id);
    const latestProgress = toProgressOf(latest, id);
    return changedIds.includes(id) || !isSameValue(progressBefore, latestProgress);
  });
}

function toProgressOf({ steps }: Task, stepId: string) {
  return steps.filter(step => step.id === stepId).map(toStepProgress);
}
