import type { StepChanges } from '../task/step-changes.domain';
import type { Task } from '../task/task.domain';

export const fewestStepParts = 2;

export interface StepPart {
  title: string;
  estimateSeconds: number;
}

export interface StepSplit {
  key: string;
  parts: StepPart[];
  toKey: () => string;
}

export interface StepSplitError {
  partIndex: number | null;
  message: string;
}

export type StepSplitUndo =
  { type: 'undone'; stepChanges: StepChanges } | { type: 'refused'; refusal: 'undoOutdated' };

export interface SavedStepSplit {
  stepId: string;
  before: Task;
  after: Task;
}
