import { defaultStepEstimateSeconds, type Step, type StepRequest } from '../task/task.domain';
import type {
  KeyedDraft,
  StepDeletion,
  StepPasteInput,
  StepPastePosition,
} from './step-draft.domain';
import type { StepDraft } from './task-editor.domain';

export function toStepDrafts(steps: Step[]): StepDraft[] {
  return steps.map(({ id, title, estimateSeconds, status }) => ({
    key: id,
    title,
    estimateSeconds,
    status,
  }));
}

export function addStepDraft(steps: StepDraft[], key: string): StepDraft[] {
  const title = `Step ${steps.length + 1}`;
  const step = {
    key,
    title,
    estimateSeconds: defaultStepEstimateSeconds,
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

export function moveStepDraft<Draft extends KeyedDraft>(
  steps: Draft[],
  key: string,
  toIndex: number
): Draft[] {
  const step = steps.find(candidate => candidate.key === key);
  const isInRange = toIndex >= 0 && toIndex < steps.length;

  if (step === undefined || !isInRange) {
    return steps;
  }

  const remaining = steps.filter(candidate => candidate.key !== key);
  return [...remaining.slice(0, toIndex), step, ...remaining.slice(toIndex)];
}

export function deleteStepDrafts(steps: StepDraft[], keys: string[]): StepDeletion {
  const remaining = steps.filter(step => !keys.includes(step.key));

  if (remaining.length === 0) {
    return { type: 'refused' };
  }

  return { type: 'deleted', steps: remaining };
}

export function toSelectedStepDrafts<Draft extends KeyedDraft>(
  steps: Draft[],
  selectedKeys: string[]
): Draft[] {
  return steps.filter(step => selectedKeys.includes(step.key));
}

export function pasteStepDrafts(
  steps: StepDraft[],
  { position, copiedSteps, toKey }: StepPasteInput
): StepDraft[] {
  const insertIndex = toPasteIndex(steps, position);

  if (insertIndex === -1) {
    return steps;
  }

  const pasted = copiedSteps.map((copied, index) => {
    const { key: _key, ...fields } = copied;
    return { ...fields, key: toKey(index), status: 'ready' as const };
  });
  return [...steps.slice(0, insertIndex), ...pasted, ...steps.slice(insertIndex)];
}

export function toStepRequests(steps: StepDraft[]): StepRequest[] {
  return steps.map(({ key, title, estimateSeconds }) => ({ id: key, title, estimateSeconds }));
}

function toPasteIndex(steps: StepDraft[], position: StepPastePosition): number {
  if (position.type === 'end') {
    return steps.length;
  }

  const index = steps.findIndex(step => step.key === position.key);

  if (index === -1 || position.type === 'before') {
    return index;
  }

  return index + 1;
}
