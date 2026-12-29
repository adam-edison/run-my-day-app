import type { StepProgress } from '../task/step-loops.domain';

export interface StepDraft extends StepProgress {
  key: string;
  title: string;
  estimateSeconds: number;
  loopCount: number;
  waitForDone: boolean;
  announcesStart?: boolean | undefined;
  runsInBackground?: boolean;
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

export type NewStepItem =
  | { type: 'step'; key: string; title: string; estimateSeconds: number; loopCount: number }
  | { type: 'group'; key: string; name: string; loopCount: number };

export interface StepPlace {
  groupKey: string | null;
  index: number;
}

export interface StepGroupDrop {
  groupKey: string;
  isOpen: boolean;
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
