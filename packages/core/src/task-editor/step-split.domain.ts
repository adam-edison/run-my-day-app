import type { StepChanges } from '../task/step-changes.domain';
import type { Task } from '../task/task.domain';

export const fewestStepParts = 2;

export interface StepPart {
  title: string;
  estimateSeconds: number;
}

export interface StepSplitPart extends StepPart {
  key?: string;
}

export interface StepSplit {
  key: string;
  parts: StepSplitPart[];
  toKey: () => string;
}

export type StepSplitUndo =
  { type: 'undone'; stepChanges: StepChanges } | { type: 'refused'; refusal: 'undoOutdated' };

export type LatestStepSplit =
  | { type: 'split'; stepChanges: StepChanges }
  | { type: 'refused'; refusal: 'doneStepLocked' | 'stepChanged' };

export interface SavedStepSplit {
  stepId: string;
  before: Task;
  after: Task;
}
