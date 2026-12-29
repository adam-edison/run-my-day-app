import type { StepDraft, StepGroupDraft, StepPlace } from './step-draft.domain';
import type { TaskDraft } from './task-editor.domain';

export type StepListDraft = Pick<TaskDraft, 'groups' | 'steps'>;

export interface StepListRowsInput {
  draft: StepListDraft;
  openGroupKeys: string[];
  outerGroupKeys: string[];
}

interface StepListRowBase {
  key: string;
  isStriped: boolean;
  outerGroupKeys: string[];
}

export interface StepListStepRow extends StepListRowBase {
  type: 'step';
  step: StepDraft;
  index: number;
  loopsText: string;
  isWaiting: boolean;
}

export interface StepListGroupRow extends StepListRowBase {
  type: 'group';
  group: StepGroupDraft;
  isOpen: boolean;
}

export interface StepListGroupEndRow extends StepListRowBase {
  type: 'groupEnd';
  groupKey: string;
  isGroupEmpty: boolean;
}

export interface StepListGapRow {
  type: 'gap';
  key: string;
  place: StepPlace;
  label: string;
}

export type StepListRow = StepListStepRow | StepListGroupRow | StepListGroupEndRow;

export type StepInsertRow = StepListRow | StepListGapRow;
