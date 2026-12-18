import type {
  StepDraft,
  StepGroupDraft,
  StepPastePosition,
  StepSegment,
} from '@run-my-day/core/task-editor';
import type { ReactNode, RefObject } from 'react';
import type { TextInputInstance } from 'react-native';

import type { StepListProps, StepRowProps } from './task.domain';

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
  title?: string;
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

export interface StepGroupRowProps {
  group: StepGroupDraft;
  estimateSeconds: number;
  canEdit: boolean;
  isSelected: boolean;
  onToggleSelected: ((key: string) => void) | null;
  onRename: (key: string, name: string) => void;
  onOpenLoops: (key: string) => void;
}

interface StepRowHandlers {
  onRenameStep: StepRowProps['onRenameStep'];
  onOpenEstimate: StepRowProps['onOpenEstimate'];
  onOpenLoopCount: StepRowProps['onOpenLoopCount'];
  onOpenSettings: StepRowProps['onOpenSettings'];
  onOpenTimeSpent: StepRowProps['onOpenTimeSpent'];
  onMoveStep: StepRowProps['onMoveStep'];
}

interface StepRowsContext {
  canEditSteps: boolean;
  canMarkDone: boolean;
  isSelecting: boolean;
  selectedKeys: string[];
  rowProps: StepRowHandlers;
  stepActions: StepListProps['stepActions'];
}

export interface StepRowsProps {
  steps: StepDraft[];
  groups: StepGroupDraft[];
  list: StepRowsContext;
  onOpenGroupLoops: (key: string) => void;
}

export interface StepSegmentRowsProps {
  segment: StepSegment;
  stepCount: number;
  list: StepRowsContext;
}

export interface StepInsertRowsProps {
  steps: StepDraft[];
  rowProps: StepRowHandlers;
  onInsert: (index: number) => void;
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

export interface GroupDeleteConfirmationProps {
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export interface StepGroupButtonProps {
  canEdit: boolean;
  selectedGroupCount: number;
  selectedStepCount: number;
  onGroup: () => void;
  onUngroup: () => void;
}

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
  addGroup: () => void;
  renameGroup: (key: string, name: string) => void;
  changeGroupLoopCount: (key: string, loopCount: number) => void;
  groupSelectedSteps: () => void;
  ungroupSelectedGroups: () => void;
  markStepDone: (key: string, timeSpentSeconds: number | null) => void;
}
