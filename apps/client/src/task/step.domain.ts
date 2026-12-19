import type { StepDraft, StepMode, StepPastePosition } from '@run-my-day/core/task-editor';
import type { ReactNode, RefObject } from 'react';
import type { TextInputInstance } from 'react-native';

import type { UndoControls } from '../form/editor.domain';

export interface StepActions {
  copiedStepCount: number;
  addStep: () => void;
  insertStep: (index: number) => void;
  renameStep: (key: string, title: string) => void;
  changeStepEstimate: (key: string, estimateSeconds: number) => void;
  changeStepLoopCount: (key: string, loopCount: number) => void;
  changeStepWaitForDone: (key: string, waitForDone: boolean) => void;
  moveStep: (key: string, toIndex: number) => void;
  startDrag: () => void;
  endDrag: (key: string, toIndex: number) => void;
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
  markStepDone: (key: string, timeSpentSeconds: number | null) => void;
}

export interface CopiedStepsInterface {
  getSteps(): StepDraft[];
  subscribe(listener: () => void): () => void;
  copy(steps: StepDraft[]): void;
}

export interface StepSelectionBarProps {
  undoControls: UndoControls;
  selectedSteps: StepDraft[];
  stepCount: number;
  copiedStepCount: number;
  canEdit: boolean;
  onSelectAll: () => void;
  onSelectNone: () => void;
  onCopy: () => void;
  onDelete: () => void;
  onPaste: (position: StepPastePosition) => void;
  onDone: () => void;
}

export interface PasteMenuProps {
  isOpen: boolean;
  firstStep: StepDraft | undefined;
  lastStep: StepDraft | undefined;
  onPaste: (position: StepPastePosition) => void;
  onClose: () => void;
}

export interface TaskEditorBarProps {
  undoControls: UndoControls;
  canEdit: boolean;
  onAddStep: () => void;
  onInsert: () => void;
  onSelect: () => void;
}

export interface StepListProps {
  steps: StepDraft[];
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
  onMoveStep: (key: string, toIndex: number) => void;
  onOpenEstimate: (key: string) => void;
  onOpenLoopCount: (key: string) => void;
  onOpenSettings: (key: string) => void;
  onOpenTimeSpent: (key: string) => void;
  onToggleSelected: ((key: string) => void) | null;
  isSelected: boolean;
  step: StepDraft;
  index: number;
  stepCount: number;
  canEdit: boolean;
  canMarkDone: boolean;
  isSortable?: boolean;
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

export interface StepTimeSpentDialogProps {
  stepTitle: string;
  estimateSeconds: number;
  onChoose: (timeSpentSeconds: number | null) => void;
  onClose: () => void;
}

export interface DigitKeypadProps {
  label: string;
  display: string;
  placeholder?: string;
  deleteLabel?: string;
  hasDigits: boolean;
  onTypeDigit: (digit: string) => void;
  onDeleteDigit: () => void;
  onChoose: () => void;
  inputRef: RefObject<TextInputInstance | null>;
}

export interface StepEstimateDialogProps {
  onChoose: (estimateSeconds: number) => void;
  onClose: () => void;
}

export interface StepLoopCountDialogProps {
  onChoose: (loopCount: number) => void;
  onClose: () => void;
}

export interface StepLoopButtonProps {
  name: string;
  loopCount: number;
  canEdit: boolean;
  onPress: () => void;
}

export interface DigitEntry {
  display: string;
  hasDigits: boolean;
  error: string | null;
  typeDigit: (digit: string) => void;
  deleteDigit: () => void;
  choose: () => void;
}

export interface DigitEntryRules {
  appendDigit: (digits: string, digit: string) => string;
  toDisplay: (digits: string) => string;
  toValue: (digits: string) => number;
  schema: { safeParse: (value: number) => DigitEntryParse };
}

type DigitEntryParse =
  { success: true; data: number } | { success: false; error: { issues: { message: string }[] } };

export interface DigitEntryDialogProps {
  title: string;
  label: string;
  placeholder?: string;
  entry: DigitEntry;
  onClose: () => void;
}

export interface StepSettingsButtonProps {
  name: string;
  waitForDone: boolean;
  canEdit: boolean;
  onPress: () => void;
}

export interface StepSettingsDialogProps {
  name: string;
  waitForDone: boolean;
  onChangeWaitForDone: (waitForDone: boolean) => void;
  onClose: () => void;
}

export interface StepActionButtonProps {
  label: string;
  canEdit: boolean;
  onPress: () => void;
  children: ReactNode;
}
