import type { StepProgress } from '../task/step-loops.domain';

export interface StepDraft extends StepProgress {
  key: string;
  title: string;
  estimateSeconds: number;
  loopCount: number;
  waitForDone: boolean;
  groupId: string | null;
}

export interface StepGroupDraft {
  key: string;
  name: string;
  loopCount: number;
  position: number;
}

export type StepItem =
  { type: 'step'; step: StepDraft } | { type: 'group'; group: StepGroupDraft; steps: StepDraft[] };

export interface StepPlace {
  groupKey: string | null;
  index: number;
}

export interface StepMove {
  key: string;
  openGroupKeys: string[];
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
  copiedItems: StepItem[];
  toKey: () => string;
}

export interface StepMovePlaces {
  up: StepPlace | null;
  down: StepPlace | null;
}
