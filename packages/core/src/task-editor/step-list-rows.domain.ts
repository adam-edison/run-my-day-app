import type { StepDraft, StepGroupDraft, StepPlace } from './step-draft.domain';
import type { TaskDraft } from './task-editor.domain';

export type StepListDraft = Pick<TaskDraft, 'groups' | 'steps'>;

export interface StepListStepRow {
  type: 'step';
  key: string;
  step: StepDraft;
  index: number;
  groupKey: string | null;
  progressText: string;
}

export interface StepListGroupRow {
  type: 'group';
  key: string;
  group: StepGroupDraft;
  isOpen: boolean;
}

interface StepListGroupEndRow {
  type: 'groupEnd';
  key: string;
  groupKey: string;
}

export interface StepListGapRow {
  type: 'gap';
  key: string;
  place: StepPlace;
  label: string;
}

export type StepListRow = StepListStepRow | StepListGroupRow | StepListGroupEndRow;

export type StepInsertRow = StepListRow | StepListGapRow;
