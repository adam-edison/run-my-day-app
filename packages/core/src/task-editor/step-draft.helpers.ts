import { defaultStepLoopCount, defaultStepWaitForDone } from '../task/step-limits.domain';
import type { StepEdit } from '../task/task-edit.domain';
import { defaultStepEstimateSeconds, type Step } from '../task/task.domain';
import type {
  StepDeletion,
  StepDraft,
  StepPasteInput,
  StepPastePosition,
} from './step-draft.domain';

export function toStepDrafts(steps: Step[]): StepDraft[] {
  return steps.map(({ id, title, estimateSeconds, loopCount, waitForDone, status, groupId }) => ({
    key: id,
    title,
    estimateSeconds,
    loopCount,
    waitForDone,
    status,
    groupId,
  }));
}

export function addStepDraft(steps: StepDraft[], key: string): StepDraft[] {
  return insertStepDraft(steps, key, steps.length);
}

export function insertStepDraft(steps: StepDraft[], key: string, index: number): StepDraft[] {
  const step = {
    key,
    title: `Step ${index + 1}`,
    estimateSeconds: defaultStepEstimateSeconds,
    loopCount: defaultStepLoopCount,
    waitForDone: defaultStepWaitForDone,
    status: 'ready' as const,
    ...toInsertedGroup(steps, index),
  };
  return [...steps.slice(0, index), step, ...steps.slice(index)];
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

export function changeStepWaitForDoneDraft(
  steps: StepDraft[],
  key: string,
  waitForDone: boolean
): StepDraft[] {
  return steps.map(step => (step.key === key ? { ...step, waitForDone } : step));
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
    const { key: _key, ...fields } = copied;
    const group = toInsertedGroup(steps, insertIndex);
    return { ...fields, key: toKey(index), status: 'ready' as const, ...group };
  });
  return [...steps.slice(0, insertIndex), ...pasted, ...steps.slice(insertIndex)];
}

export function toStepRequests(steps: StepDraft[]): StepEdit[] {
  return steps.map(({ key, title, estimateSeconds, loopCount, waitForDone, groupId }) => ({
    id: key,
    title,
    estimateSeconds,
    loopCount,
    waitForDone,
    groupId,
  }));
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

function toInsertedGroup(steps: StepDraft[], index: number): Pick<StepDraft, 'groupId'> {
  const before = steps[index - 1]?.groupId ?? null;
  const after = steps[index]?.groupId ?? null;
  return { groupId: before === after ? before : null };
}
