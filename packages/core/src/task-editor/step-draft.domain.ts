import type { StepStatus } from '../task/task.domain';

export interface StepDraft {
  key: string;
  title: string;
  estimateSeconds: number;
  loopCount: number;
  waitForDone: boolean;
  status: StepStatus;
}

export interface DurationParts {
  hours: number;
  minutes: number;
  seconds: number;
}

export type StepPastePosition =
  { type: 'before'; key: string } | { type: 'after'; key: string } | { type: 'end' };

export interface StepPasteInput {
  position: StepPastePosition;
  copiedSteps: StepDraft[];
  toKey: (index: number) => string;
}

export type StepDeletion = { type: 'deleted'; steps: StepDraft[] } | { type: 'refused' };
