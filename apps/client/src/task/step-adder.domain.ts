import type { StepPlace } from '@run-my-day/core/task-editor';

export type AddKind = 'step' | 'group' | 'task';

type StepKind = Exclude<AddKind, 'task'>;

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
  onAdd: (step: NewStep, isEditorWanted: boolean) => void;
  onClose: () => void;
}

export interface StepAdderInput {
  isActive: boolean;
  onAdd: (step: NewStep, place: StepPlace | null, isEditorWanted: boolean) => void;
}

export interface AddKindTabsProps {
  kinds: AddKind[];
  kind: AddKind;
  onChooseKind: (kind: AddKind) => void;
}

export interface StepAddFormProps {
  kind: StepKind;
  isShown: boolean;
  draft: NewStepDraft;
  onChange: (changes: Partial<NewStepDraft>) => void;
  onClear: () => void;
  onAdd: (isEditorWanted: boolean) => void;
}
