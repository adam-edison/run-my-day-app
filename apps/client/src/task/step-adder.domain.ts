import type { AfterAdd } from '@run-my-day/core/name-capture';
import type { StepPlace } from '@run-my-day/core/task-editor';

export type StepKind = 'step' | 'group';

export interface NewStepDraft {
  title: string;
  estimateSeconds: number;
  loopCount: number;
}

export interface NewStep extends NewStepDraft {
  kind: StepKind;
}

export interface StepAdder {
  place: StepPlace | null;
  canAddGroup: boolean;
  onAdd: (step: NewStep, afterAdd: AfterAdd) => void;
  onClose: () => void;
}

export interface StepAdderInput {
  isActive: boolean;
  isGroupAllowedAt: (place: StepPlace) => boolean;
  onAdd: (step: NewStep, place: StepPlace | null, afterAdd: AfterAdd) => void;
}

export interface StepAddFormProps {
  kind: StepKind;
  isShown: boolean;
  draft: NewStepDraft;
  addedName: string | null;
  onChange: (changes: Partial<NewStepDraft>) => void;
  onClear: () => void;
  onAdd: (afterAdd: AfterAdd) => void;
}
