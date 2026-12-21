import type {
  StepDraft,
  StepGroupDraft,
  StepItem,
  StepMode,
  StepPastePosition,
  StepPlace,
} from '@run-my-day/core/task-editor';
import type { ReactNode } from 'react';

import type { UndoControls } from '../form/editor.domain';

export interface CopiedStepsInterface {
  getItems(): StepItem[];
  subscribe(listener: () => void): () => void;
  copy(items: StepItem[]): void;
}

export interface TaskEditorBarProps {
  undoControls: UndoControls;
  canEdit: boolean;
  onAddStep: () => void;
  onAddGroup: () => void;
  onInsert: () => void;
  onSelect: () => void;
}

export interface StepListProps {
  steps: StepDraft[];
  groups: StepGroupDraft[];
  stepsError: string | null;
  canEdit: boolean;
  stepMode: StepMode | null;
  canMarkStepDone: boolean;
  selectedKeys: string[];
  stepActions: StepActions;
  undoControls: UndoControls;
  toast: ReactNode;
}

export interface StepRowProps {
  onRenameStep: (key: string, title: string) => void;
  onMoveUp: (() => void) | null;
  onMoveDown: (() => void) | null;
  onOpenEstimate: (key: string) => void;
  onOpenLoopCount: (key: string) => void;
  onOpenSettings: (key: string) => void;
  onOpenTimeSpent: (key: string) => void;
  onToggleSelected: ((key: string) => void) | null;
  isSelected: boolean;
  step: StepDraft;
  index: number;
  progressText: string;
  canEdit: boolean;
  canMarkDone: boolean;
  isSortable?: boolean;
}

export interface StepRowActionsProps extends Pick<
  StepRowProps,
  | 'step'
  | 'progressText'
  | 'canEdit'
  | 'onOpenLoopCount'
  | 'onOpenSettings'
  | 'onMoveUp'
  | 'onMoveDown'
> {
  name: string;
}

export interface StepInsertBarProps {
  onCancel: () => void;
}

export interface StepRowLeadProps extends Pick<
  StepRowProps,
  'step' | 'canMarkDone' | 'isSelected' | 'onToggleSelected' | 'onOpenTimeSpent'
> {
  name: string;
  height: number;
  isSortable: boolean;
}

export interface StepDoneCheckboxProps {
  name: string;
  isDone: boolean;
  canMarkDone: boolean;
  height: number;
  onPress: () => void;
}

export interface StepLoopButtonProps {
  name: string;
  loopCount: number;
  canEdit: boolean;
  onPress: () => void;
}

export interface StepSettingsButtonProps {
  name: string;
  waitForDone: boolean;
  canEdit: boolean;
  onPress: () => void;
}

export interface StepActionButtonProps {
  label: string;
  canEdit: boolean;
  onPress: () => void;
  children: ReactNode;
}

export interface StepListDialogsProps {
  steps: StepDraft[];
  stepActions: StepListProps['stepActions'];
  estimateStepKey: string | null;
  loopStepKey: string | null;
  loopGroupKey: string | null;
  settingsStepKey: string | null;
  doneStepKey: string | null;
  onClose: () => void;
}

interface StepActions {
  copiedItems: StepItem[];
  addStep: () => void;
  insertStep: (place: StepPlace) => void;
  renameStep: (key: string, title: string) => void;
  changeStepEstimate: (key: string, estimateSeconds: number) => void;
  changeStepLoopCount: (key: string, loopCount: number) => void;
  changeStepWaitForDone: (key: string, waitForDone: boolean) => void;
  moveItem: (key: string, place: StepPlace) => void;
  startDrag: () => void;
  endDrag: (key: string, rowKeys: string[]) => void;
  startSelecting: () => void;
  stopSelecting: () => void;
  startInserting: () => void;
  stopInserting: () => void;
  toggleStep: (key: string) => void;
  selectAll: () => void;
  selectNone: () => void;
  copySteps: () => void;
  pasteSteps: (position: StepPastePosition) => void;
  deleteSelectedSteps: () => void;
  addGroup: () => void;
  renameGroup: (key: string, name: string) => void;
  changeGroupLoopCount: (key: string, loopCount: number) => void;
  groupSelectedSteps: () => void;
  ungroupSelectedGroups: () => void;
  markStepDone: (key: string, timeSpentSeconds: number | null) => void;
}

export const rowTitleLineHeight = 22;
export const rowTitlePadding = 6;
export const rowFirstLineHeight = rowTitleLineHeight + rowTitlePadding * 2;

export interface RowTitleFieldProps {
  label: string;
  placeholder: string;
  value: string;
  canEdit: boolean;
  isReadOnly?: boolean;
  onChange: (value: string) => void;
}
