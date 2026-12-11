import {
  defaultStepEstimateSeconds,
  defaultStepLoopCount,
  type Step,
  type StepRequest,
} from '../task/task.domain';
import type { StepDeletion, StepDraft, StepPasteInput } from './task-editor.domain';

export function toStepDrafts(steps: Step[]): StepDraft[] {
  return steps.map(({ timeSpentSeconds: _timeSpentSeconds, ...step }) => ({
    key: step.id,
    ...step,
  }));
}

export function addStepDraft(steps: StepDraft[], key: string): StepDraft[] {
  const title = `Step ${steps.length + 1}`;
  const step = {
    key,
    title,
    estimateSeconds: defaultStepEstimateSeconds,
    loopCount: defaultStepLoopCount,
    status: 'ready' as const,
  };
  return [...steps, step];
}

export function renameStepDraft(steps: StepDraft[], key: string, title: string): StepDraft[] {
  const singleLineTitle = title.replace(/\s*[\r\n]+\s*/g, ' ');
  return steps.map(step => (step.key === key ? { ...step, title: singleLineTitle } : step));
}

export function changeStepEstimateDraft(
  steps: StepDraft[],
  key: string,
  estimateSeconds: number
): StepDraft[] {
  return steps.map(step => (step.key === key ? { ...step, estimateSeconds } : step));
}

export function changeStepLoopCountDraft(
  steps: StepDraft[],
  key: string,
  loopCount: number
): StepDraft[] {
  return steps.map(step => (step.key === key ? { ...step, loopCount } : step));
}

export function moveStepDraft(steps: StepDraft[], key: string, toIndex: number): StepDraft[] {
  const step = steps.find(candidate => candidate.key === key);
  const isInRange = toIndex >= 0 && toIndex < steps.length;

  if (step === undefined || !isInRange) {
    return steps;
  }

  const remaining = steps.filter(candidate => candidate.key !== key);
  return [...remaining.slice(0, toIndex), step, ...remaining.slice(toIndex)];
}

export function deleteStepDraft(steps: StepDraft[], key: string): StepDeletion {
  if (steps.length <= 1) {
    return { type: 'refused' };
  }

  const remaining = steps.filter(step => step.key !== key);
  return { type: 'deleted', steps: remaining };
}

export function toSelectedStepDrafts(steps: StepDraft[], selectedKeys: string[]): StepDraft[] {
  return steps.filter(step => selectedKeys.includes(step.key));
}

export function pasteStepDrafts(
  steps: StepDraft[],
  { afterKey, copiedSteps, toKey }: StepPasteInput
): StepDraft[] {
  const afterIndex = steps.findIndex(step => step.key === afterKey);

  if (afterIndex === -1) {
    return steps;
  }

  const pasted = copiedSteps.map((copied, index) => {
    const { key: _key, id: _id, status: _status, ...fields } = copied;
    return { ...fields, key: toKey(index), status: 'ready' as const };
  });
  return [...steps.slice(0, afterIndex + 1), ...pasted, ...steps.slice(afterIndex + 1)];
}

export function applyStepStatuses(drafts: StepDraft[], steps: Step[]): StepDraft[] {
  return drafts.map(draft => {
    const saved = steps.find(step => step.id === draft.id);
    return saved === undefined ? draft : { ...draft, status: saved.status };
  });
}

export function toStepRequests(steps: StepDraft[]): StepRequest[] {
  return steps.map(({ id, title, estimateSeconds, loopCount }) =>
    id === undefined
      ? { title, estimateSeconds, loopCount }
      : { id, title, estimateSeconds, loopCount }
  );
}
