import type { AfterAdd } from '@run-my-day/core/name-capture';
import type { StepPlace } from '@run-my-day/core/task-editor';

import type { AddedName } from '../form/quick-add.domain';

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
  saveError: string | null;
  onAdd: (step: NewStep, afterAdd: AfterAdd) => string | null;
  onClose: () => void;
}

export type StepAddResult = { type: 'added'; key: string } | { type: 'refused'; message: string };

export interface StepAdderInput {
  isActive: boolean;
  saveError: string | null;
  isGroupAllowedAt: (place: StepPlace) => boolean;
  toPlaceBelow: (key: string) => StepPlace;
  onAdd: (step: NewStep, place: StepPlace | null, afterAdd: AfterAdd) => StepAddResult;
}

export interface NewStepInput {
  isOpen: boolean;
  added: AddedName;
  stepAdder: StepAdder | null;
  onAdded: () => void;
  onClose: () => void;
}

export interface StepAddFormProps {
  kind: StepKind;
  isShown: boolean;
  draft: NewStepDraft;
  addError: string | null;
  addedName: string | null;
  onChange: (changes: Partial<NewStepDraft>) => void;
  onClose: () => void;
  onAdd: (afterAdd: AfterAdd) => void;
}
