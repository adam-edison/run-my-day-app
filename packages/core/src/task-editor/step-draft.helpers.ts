import { defaultStepEstimateSeconds, type Step, type StepRequest } from '../task/task.domain';
import type {
  StepDeletion,
  StepDraft,
  StepPasteInput,
  StepPastePosition,
} from './task-editor.domain';

export function toStepDrafts(steps: Step[]): StepDraft[] {
  return steps.map(step => ({ key: step.id, ...step }));
}

export function addStepDraft(steps: StepDraft[], key: string): StepDraft[] {
  const title = `Step ${steps.length + 1}`;
  const step = { key, title, estimateSeconds: defaultStepEstimateSeconds };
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

export function moveStepDraft(steps: StepDraft[], key: string, toIndex: number): StepDraft[] {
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

export function toSelectedStepDrafts(steps: StepDraft[], selectedKeys: string[]): StepDraft[] {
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
    const { key: _key, id: _id, ...fields } = copied;
    return { ...fields, key: toKey(index) };
  });
  return [...steps.slice(0, insertIndex), ...pasted, ...steps.slice(insertIndex)];
}

export function toStepRequests(steps: StepDraft[]): StepRequest[] {
  return steps.map(({ id, title, estimateSeconds }) =>
    id === undefined ? { title, estimateSeconds } : { id, title, estimateSeconds }
  );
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
