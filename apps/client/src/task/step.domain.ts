import type {
  StepDraft,
  StepGroupDraft,
  StepMode,
  StepPastePosition,
  StepSegment,
} from '@run-my-day/core/task-editor';
import type { ReactNode } from 'react';

import type { UndoControls } from '../form/editor.domain';

export interface CopiedStepsInterface {
  getSteps(): StepDraft[];
  subscribe(listener: () => void): () => void;
  copy(steps: StepDraft[]): void;
}

export interface StepSelectionBarProps {
  undoControls: UndoControls;
  selectedSteps: StepDraft[];
  selectedGroupCount: number;
  stepCount: number;
  copiedStepCount: number;
  canEdit: boolean;
  onSelectAll: () => void;
  onSelectNone: () => void;
  onCopy: () => void;
  onDelete: () => void;
  onPaste: (position: StepPastePosition) => void;
  onGroup: () => void;
  onUngroup: () => void;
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

export interface StepGroupButtonProps {
  canEdit: boolean;
  selectedGroupCount: number;
  selectedStepCount: number;
  onGroup: () => void;
  onUngroup: () => void;
}

interface StepActions {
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
